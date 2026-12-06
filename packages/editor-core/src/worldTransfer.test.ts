import { describe, expect, it } from "vitest";
import {
  createWorldArtifact,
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
import { exportWorldArtifact, importWorldArtifact } from "./worldTransfer";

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
    const imported = await importWorldArtifact(target, serializeWorldArtifact(exported.data));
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
