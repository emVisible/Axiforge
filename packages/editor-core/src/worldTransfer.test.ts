import { describe, expect, it } from "vitest";
import {
  createWorldArtifact,
  defaultWorldLens,
  emptyWorldV2,
  normalizeWorldV2,
  serializeWorldArtifact,
  type WorldDocumentV2,
  type WorldReaderState,
} from "@axiforge/core";
import { MemoryStorageProvider } from "./storage/memory";
import type { StorageError, StorageResult } from "./storage/types";
import { err, ok } from "./storage/types";
import {
  worldSummaryOf,
  type WorldBinding,
  type WorldLibrary,
  type WorldSummary,
} from "./storage/worldLibrary";
import { packAxworld } from "./worldArchive";
import { exportWorldArtifact, importWorldArchive, importWorldArtifact } from "./worldTransfer";

function sample(title = "交汇港"): WorldDocumentV2 {
  return {
    ...emptyWorldV2(title),
    id: "world:transfer",
    logline: "一座会移动的港。",
    stories: [{ projectId: "proj-1", title }],
  };
}

class FakeWorldLibrary implements WorldLibrary {
  readonly rows = new Map<string, WorldDocumentV2>();
  failSaves = 0;
  failRemove = false;
  driftFromLoad = Number.POSITIVE_INFINITY;
  loadError: StorageError | null = null;
  private loads = 0;

  constructor(seed?: WorldDocumentV2) {
    if (seed) this.rows.set(seed.id, seed);
  }

  async list(): Promise<StorageResult<WorldSummary[]>> {
    return ok([...this.rows.values()].map((world) => worldSummaryOf(world, "2026-11-28T00:00:00.000Z")));
  }

  async load(id: string): Promise<StorageResult<WorldDocumentV2>> {
    if (this.loadError) return err(this.loadError);
    const world = this.rows.get(id);
    if (!world) return err({ code: "not_found", entity: "world", id });
    const index = this.loads;
    this.loads += 1;
    return ok(index >= this.driftFromLoad ? { ...world, title: "读回漂移" } : world);
  }

  async save(world: WorldDocumentV2): Promise<StorageResult<WorldSummary>> {
    if (this.failSaves > 0) {
      this.failSaves -= 1;
      return err({ code: "io", detail: "写入失败" });
    }
    this.rows.set(world.id, world);
    return ok(worldSummaryOf(world, "2026-11-28T00:00:01.000Z"));
  }

  async remove(id: string): Promise<StorageResult<void>> {
    if (this.failRemove) return err({ code: "io", detail: "删除失败" });
    return this.rows.delete(id)
      ? ok(undefined)
      : err({ code: "not_found", entity: "world", id });
  }

  async listBindings(): Promise<StorageResult<WorldBinding[]>> {
    return ok([]);
  }

  async bindingForProject(projectId: string): Promise<StorageResult<WorldBinding>> {
    return err({ code: "not_found", entity: "world-binding", id: projectId });
  }

  async bindProject(): Promise<StorageResult<WorldBinding>> {
    return err({ code: "io", detail: "fake 不支持绑定" });
  }

  async unbindProject(projectId: string): Promise<StorageResult<void>> {
    return err({ code: "not_found", entity: "world-binding", id: projectId });
  }

  async loadReaderState(worldId: string): Promise<StorageResult<WorldReaderState>> {
    return err({ code: "not_found", entity: "world-reader-state", id: worldId });
  }

  async saveReaderState(): Promise<StorageResult<WorldReaderState>> {
    return err({ code: "io", detail: "fake 不支持读者状态" });
  }

  async clearReaderState(worldId: string): Promise<StorageResult<void>> {
    return err({ code: "not_found", entity: "world-reader-state", id: worldId });
  }
}

describe("世界包导出/导入", () => {
  it("导出后导入到空库，世界保持不变", async () => {
    const source = new MemoryStorageProvider().worldLibrary;
    if (!source) throw new Error("Memory 应提供世界库");
    const world = sample();
    expect((await source.save(world)).ok).toBe(true);

    const exported = await exportWorldArtifact(source, world.id);
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;

    const target = new MemoryStorageProvider().worldLibrary;
    if (!target) throw new Error("Memory 应提供世界库");
    const imported = await importWorldArtifact(target, serializeWorldArtifact(exported.data.artifact));
    expect(imported.ok).toBe(true);
    if (imported.ok) expect(imported.data.warnings).toEqual([]);

    const loaded = await target.load(world.id);
    expect(loaded.ok && loaded.data).toEqual(normalizeWorldV2(world).world);
  });

  it("默认拒绝覆盖已有世界；显式 overwrite 才替换", async () => {
    const library = new MemoryStorageProvider().worldLibrary;
    if (!library) throw new Error("Memory 应提供世界库");
    expect((await library.save({ ...sample("旧正典"), id: "world:transfer" })).ok).toBe(true);

    const text = serializeWorldArtifact(createWorldArtifact(sample("新正典")));

    const blocked = await importWorldArtifact(library, text);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok && blocked.error.code === "io") {
      expect(blocked.error.detail).toContain("已存在");
    }
    const before = await library.load("world:transfer");
    expect(before.ok && before.data.title).toBe("旧正典");

    const replaced = await importWorldArtifact(library, text, { overwrite: true });
    expect(replaced.ok).toBe(true);
    const after = await library.load("world:transfer");
    expect(after.ok && after.data.title).toBe("新正典");
  });

  it("坏包与不存在的导出都显式失败", async () => {
    const library = new MemoryStorageProvider().worldLibrary;
    if (!library) throw new Error("Memory 应提供世界库");

    const bad = await importWorldArtifact(library, "{not-json");
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.error.code).toBe("corrupted");

    const missing = await exportWorldArtifact(library, "world:ghost");
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.error.code).toBe("not_found");

    const unreadable = new FakeWorldLibrary();
    unreadable.loadError = { code: "corrupted", entity: "world", detail: "行损坏" };
    const prior = await importWorldArtifact(
      unreadable,
      serializeWorldArtifact(createWorldArtifact(sample())),
    );
    expect(prior.ok).toBe(false);
    if (!prior.ok) expect(prior.error.code).toBe("corrupted");
  });

  it("写入失败、读回漂移和回滚失败都恢复旧世界或如实报告", async () => {
    const old = sample("旧世界");
    const failing = new FakeWorldLibrary(old);
    failing.failSaves = 1;
    const writeFail = await importWorldArtifact(
      failing,
      serializeWorldArtifact(createWorldArtifact(sample("新世界"))),
      { overwrite: true },
    );
    expect(writeFail.ok).toBe(false);
    if (!writeFail.ok && writeFail.error.code === "io") {
      expect(writeFail.error.detail).toContain("已回滚");
    }
    expect(failing.rows.get(old.id)?.title).toBe("旧世界");

    const drifting = new FakeWorldLibrary(old);
    drifting.driftFromLoad = 1;
    const drift = await importWorldArtifact(
      drifting,
      serializeWorldArtifact(createWorldArtifact(sample("新世界"))),
      { overwrite: true },
    );
    expect(drift.ok).toBe(false);
    if (!drift.ok && drift.error.code === "io") {
      expect(drift.error.detail).toContain("读回不一致");
    }
    expect(drifting.rows.get(old.id)?.title).toBe("旧世界");

    const unrecoverable = new FakeWorldLibrary(old);
    unrecoverable.failSaves = 2;
    const rollbackFail = await importWorldArtifact(
      unrecoverable,
      serializeWorldArtifact(createWorldArtifact(sample("新世界"))),
      { overwrite: true },
    );
    expect(rollbackFail.ok).toBe(false);
    if (!rollbackFail.ok && rollbackFail.error.code === "io") {
      expect(rollbackFail.error.detail).toContain("回滚失败");
    }

    const noRow = new FakeWorldLibrary();
    noRow.driftFromLoad = 0;
    noRow.failRemove = true;
    const removeFail = await importWorldArtifact(
      noRow,
      serializeWorldArtifact(createWorldArtifact(sample("新世界"))),
    );
    expect(removeFail.ok).toBe(false);
    if (!removeFail.ok && removeFail.error.code === "io") {
      expect(removeFail.error.detail).toContain("回滚失败");
    }
  });
});

describe("公开导出（V23 地基）", () => {
  function withSecrets(): WorldDocumentV2 {
    const lens = { id: "lens:physical", name: "地理", kind: "physical" as const, layers: [{ id: "layer:base", name: "底图", visible: true, image: null, opacity: 1 }], legend: null };
    return {
      ...sample("雾港"),
      entities: [
        { id: "ent:a", kind: "place", name: "灯塔", summary: "" },
        { id: "ent:secret", kind: "region", name: "暗区", summary: "" },
      ],
      maps: [{
        id: "map:world", title: "总图", scale: "world", parentMapId: null, variantOf: null,
        image: null, source: "blank", defaultZoom: 1, lenses: [lens], activeLensId: lens.id,
        pins: [
          { id: "pin:a", entityId: "ent:a", x: 0.2, y: 0.2, visibility: "reader" },
          { id: "pin:s", entityId: "ent:secret", x: 0.5, y: 0.5, visibility: "secret" },
        ],
        routes: [],
      }],
    };
  }

  it("publicOnly：秘密 pin 与只挂它的实体不进包，access 记为 public；完整导出不受影响", async () => {
    const library = new FakeWorldLibrary(withSecrets());
    const publicExport = await exportWorldArtifact(library, "world:transfer", { publicOnly: true });
    if (!publicExport.ok) throw new Error("公开导出失败");
    expect(publicExport.data.artifact.world.access).toBe("public");
    expect(publicExport.data.artifact.world.maps[0]!.pins.map((p) => p.id)).toEqual(["pin:a"]);
    expect(publicExport.data.artifact.world.entities.map((e) => e.id)).toEqual(["ent:a"]);
    expect(publicExport.data.stripped).toEqual({ pins: 1, routes: 0, entities: 1 });

    const full = await exportWorldArtifact(library, "world:transfer");
    if (!full.ok) throw new Error("完整导出失败");
    expect(full.data.artifact.world.access).toBe("private");
    expect(full.data.artifact.world.maps[0]!.pins).toHaveLength(2);
    expect(full.data.artifact.world.entities).toHaveLength(2);
    expect(full.data.stripped).toBeUndefined();
  });
});

describe("导入 .axworld（素材随包）", () => {
  function worldWithImage(): WorldDocumentV2 {
    const lens = defaultWorldLens();
    return {
      ...sample("带图世界"),
      maps: [
        {
          id: "map:world",
          title: "总图",
          scale: "world",
          parentMapId: null,
          variantOf: null,
          image: "assets/pic.png",
          source: "upload",
          defaultZoom: 1,
          lenses: [lens],
          activeLensId: lens.id,
          pins: [],
          routes: [],
        },
      ],
    };
  }

  it("包内素材先落库再改写引用；读回的图字节与包内一致", async () => {
    const provider = new MemoryStorageProvider();
    const library = provider.worldLibrary;
    if (!library) throw new Error("Memory 应提供世界库");
    const bytes = new Uint8Array([1, 2, 3, 4, 5]);
    const packed = packAxworld({
      artifact: createWorldArtifact(worldWithImage()),
      assets: { "assets/pic.png": bytes },
    });
    if (!packed.ok) throw new Error("打包失败");

    const imported = await importWorldArchive(library, packed.data, {
      saveAsset: (input) => provider.saveAsset(input),
    });
    if (!imported.ok) throw new Error(`导入失败：${imported.error.code}`);
    expect(imported.data.restoredAssets).toBe(1);
    expect(imported.data.missingAssets).toBe(0);

    const loaded = await library.load("world:transfer");
    if (!loaded.ok) throw new Error("世界没读回来");
    const imageRef = loaded.data.maps[0]!.image!;
    expect(imageRef).toMatch(/^assets\/.+\.png$/);
    const raw = await provider.readAsset(imageRef);
    expect(raw.ok && [...raw.data]).toEqual([...bytes]);
  });

  it("旧 JSON 文本可走 importWorldArchive：没有素材，缺图计数如实给出", async () => {
    const provider = new MemoryStorageProvider();
    const library = provider.worldLibrary;
    if (!library) throw new Error("Memory 应提供世界库");
    const text = serializeWorldArtifact(createWorldArtifact(worldWithImage()));

    const imported = await importWorldArchive(library, text);
    if (!imported.ok) throw new Error(`旧包导入失败：${imported.error.code}`);
    expect(imported.data.restoredAssets).toBe(0);
    expect(imported.data.missingAssets).toBe(1);
    const loaded = await library.load("world:transfer");
    expect(loaded.ok && loaded.data.maps[0]!.image).toBe("assets/pic.png");
  });

  it("带素材的包没有素材写入口时拒绝导入，世界不落库", async () => {
    const provider = new MemoryStorageProvider();
    const library = provider.worldLibrary;
    if (!library) throw new Error("Memory 应提供世界库");
    const packed = packAxworld({
      artifact: createWorldArtifact(worldWithImage()),
      assets: { "assets/pic.png": new Uint8Array([1]) },
    });
    if (!packed.ok) throw new Error("打包失败");

    const imported = await importWorldArchive(library, packed.data);
    expect(imported.ok).toBe(false);
    if (!imported.ok) expect(imported.error.code === "io" ? imported.error.detail : "").toContain("素材");
    const loaded = await library.load("world:transfer");
    expect(loaded.ok).toBe(false);
  });

  it("素材落库失败时如实报错，不写世界", async () => {
    const provider = new MemoryStorageProvider();
    const library = provider.worldLibrary;
    if (!library) throw new Error("Memory 应提供世界库");
    const packed = packAxworld({
      artifact: createWorldArtifact(worldWithImage()),
      assets: { "assets/pic.png": new Uint8Array([1, 2]) },
    });
    if (!packed.ok) throw new Error("打包失败");

    const imported = await importWorldArchive(library, packed.data, {
      saveAsset: async () => err({ code: "io", detail: "磁盘满了" }),
    });
    expect(imported.ok).toBe(false);
    if (!imported.ok) {
      expect(imported.error.code).toBe("io");
      expect(imported.error.code === "io" ? imported.error.detail : "").toContain("世界素材保存失败");
    }
    expect((await library.load("world:transfer")).ok).toBe(false);
  });
});
