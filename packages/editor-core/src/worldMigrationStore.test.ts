import { describe, expect, it } from "vitest";
import { emptyWorld, normalizeWorldV2, type WorldDocument, type WorldDocumentV2, type WorldReaderState } from "@axiforge/core";
import { MemoryStorageProvider } from "./storage/memory";
import type { StorageError, StorageResult } from "./storage/types";
import type { ProjectBundle } from "./storage/records";
import { emptyProjectMetadata, err, ok } from "./storage/types";
import {
  worldSummaryOf,
  type WorldBinding,
  type WorldLibrary,
  type WorldSummary,
} from "./storage/worldLibrary";
import { saveMigratedProjectWorld } from "./worldMigrationStore";

const PROJECT_ID = "proj-echo";

function projectWith(
  world: WorldDocument | null,
  id = PROJECT_ID,
  title = "交汇港",
): ProjectBundle {
  return {
    meta: {
      id,
      title,
      updatedAt: "2026-11-28T00:00:00.000Z",
      isPublic: false,
      ...emptyProjectMetadata(),
    },
    axsSource: null,
    nodes: [],
    edges: [],
    scenes: [],
    roles: [],
    assetRefs: [],
    world,
  };
}

function legacyWorld(): WorldDocument {
  const base = emptyWorld();
  return {
    ...base,
    pages: [
      {
        id: "page:city",
        name: "交汇港",
        parentPageId: null,
        image: null,
        kind: "region",
        defaultZoom: 1,
      },
    ],
    places: [
      {
        id: "place:shop",
        pageId: "page:city",
        name: "回声修复店",
        kind: "shop",
        x: 0.4,
        y: 0.6,
        regionIds: [],
        summary: "",
        sceneRefs: [],
        characterRefs: [],
        ambience: null,
        bgm: null,
        unlockCondition: null,
        icon: null,
      },
    ],
  };
}

class FakeWorldLibrary implements WorldLibrary {
  readonly rows = new Map<string, WorldDocumentV2>();
  readonly saves: WorldDocumentV2[] = [];
  failSaves = 0;
  saveError: StorageError = { code: "io", detail: "写入失败" };
  dropWrites = false;
  failRemove = false;
  driftFromLoad = Number.POSITIVE_INFINITY;
  private loads = 0;
  loadError: StorageError | null = null;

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
      return err(this.saveError);
    }
    const doc = normalizeWorldV2(world).world ?? world;
    if (!this.dropWrites) this.rows.set(doc.id, doc);
    this.saves.push(doc);
    return ok(worldSummaryOf(doc, "2026-11-28T00:00:01.000Z"));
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

function migrated(): WorldDocumentV2 {
  return {
    version: 2,
    id: `world:${PROJECT_ID}`,
    title: "交汇港",
    logline: "",
    access: "private",
    canon: { status: "draft", era: null },
    entities: [],
    maps: [],
    stories: [],
  };
}

describe("迁移落库", () => {
  it("迁移成功时写入世界库，并把当前项目登记为故事", async () => {
    const provider = new MemoryStorageProvider();
    const library = provider.worldLibrary;
    if (!library) throw new Error("Memory 应提供世界库");

    const result = await saveMigratedProjectWorld(library, projectWith(legacyWorld()));
    expect(result.saved).toBe(true);
    expect(result.issues).toEqual([]);
    expect(result.world?.id).toBe(`world:${PROJECT_ID}`);

    const load = await library.load(`world:${PROJECT_ID}`);
    expect(load.ok).toBe(true);
    if (load.ok) {
      expect(load.data.stories[0]).toMatchObject({
        projectId: PROJECT_ID,
        title: "交汇港",
      });
      expect(load.data.maps.map((map) => map.id)).toEqual(["page:city"]);
    }
    const list = await library.list();
    expect(list.ok && list.data.length).toBe(1);
  });

  it("迁移时可选建立项目绑定；绑定失败回滚世界", async () => {
    const provider = new MemoryStorageProvider();
    const library = provider.worldLibrary;
    if (!library) throw new Error("Memory 应提供世界库");
    const created = await provider.createProject({ title: "交汇港" });
    if (!created.ok) throw new Error("create failed");

    const bound = await saveMigratedProjectWorld(
      library,
      projectWith(legacyWorld(), created.data.id),
      { bindProject: true },
    );
    expect(bound.saved).toBe(true);
    const binding = await library.bindingForProject(created.data.id);
    expect(binding.ok && binding.data.worldId).toBe(`world:${created.data.id}`);

    const old = { ...migrated(), title: "旧世界" };
    const failing = new FakeWorldLibrary(old);
    const failed = await saveMigratedProjectWorld(
      failing,
      projectWith(legacyWorld()),
      { bindProject: true },
    );
    expect(failed.saved).toBe(false);
    expect(failed.issues.some((issue) => issue.includes("绑定项目失败"))).toBe(true);
    expect(failing.rows.get(old.id)?.title).toBe("旧世界");
  });

  it("再次迁移同一项目是覆盖而不是新增", async () => {
    const provider = new MemoryStorageProvider();
    const library = provider.worldLibrary;
    if (!library) throw new Error("Memory 应提供世界库");
    expect((await saveMigratedProjectWorld(library, projectWith(legacyWorld()))).saved).toBe(true);
    expect((await saveMigratedProjectWorld(library, projectWith(legacyWorld()))).saved).toBe(true);
    const list = await library.list();
    expect(list.ok && list.data.length).toBe(1);
  });

  it("项目没有 world 或迁移有问题时不写库", async () => {
    const provider = new MemoryStorageProvider();
    const library = provider.worldLibrary;
    if (!library) throw new Error("Memory 应提供世界库");

    const absent = await saveMigratedProjectWorld(library, projectWith(null));
    expect(absent.saved).toBe(false);
    expect(absent.issues).toEqual([]);

    const broken = legacyWorld();
    const bad: WorldDocument = {
      ...broken,
      pages: [broken.pages[0]!, broken.pages[0]!],
    };
    const failed = await saveMigratedProjectWorld(library, projectWith(bad));
    expect(failed.saved).toBe(false);
    expect(failed.issues.length).toBeGreaterThan(0);
    const list = await library.list();
    expect(list.ok && list.data).toEqual([]);
  });

  it("读回不一致时恢复旧世界", async () => {
    const old = { ...migrated(), title: "旧世界" };
    const library = new FakeWorldLibrary(old);
    library.driftFromLoad = 1;

    const result = await saveMigratedProjectWorld(library, projectWith(legacyWorld()));
    expect(result.saved).toBe(false);
    expect(result.issues.some((issue) => issue.includes("读回不一致"))).toBe(true);
    expect(result.issues.some((issue) => issue.includes("已回滚"))).toBe(true);
    expect(library.rows.get(old.id)?.title).toBe("旧世界");
    expect(library.saves.map((world) => world.title)).toEqual(["交汇港", "旧世界"]);
  });

  it("写入失败时恢复旧世界", async () => {
    const old = { ...migrated(), title: "旧世界" };
    const library = new FakeWorldLibrary(old);
    library.failSaves = 1;

    const result = await saveMigratedProjectWorld(library, projectWith(legacyWorld()));
    expect(result.saved).toBe(false);
    expect(result.issues.some((issue) => issue.includes("写入世界失败"))).toBe(true);
    expect(library.rows.get(old.id)?.title).toBe("旧世界");
  });

  it("旧世界读不出来时不动存储，回滚失败时如实报告", async () => {
    const readFail = new FakeWorldLibrary({ ...migrated(), title: "旧世界" });
    readFail.loadError = { code: "io", detail: "磁盘不可读" };
    const unreadable = await saveMigratedProjectWorld(readFail, projectWith(legacyWorld()));
    expect(unreadable.saved).toBe(false);
    expect(unreadable.issues.some((issue) => issue.includes("读取旧世界失败"))).toBe(true);
    expect(readFail.saves).toEqual([]);

    const fresh = new FakeWorldLibrary();
    fresh.driftFromLoad = 0;
    fresh.failRemove = true;
    const rollbackFail = await saveMigratedProjectWorld(fresh, projectWith(legacyWorld()));
    expect(rollbackFail.saved).toBe(false);
    expect(rollbackFail.issues.some((issue) => issue.includes("回滚失败"))).toBe(true);
  });

  it("旧世界损坏、写入 not_found、备份恢复失败都按失败处理", async () => {
    const corrupted = new FakeWorldLibrary();
    corrupted.loadError = { code: "corrupted", entity: "world", detail: "行损坏" };
    const badPrior = await saveMigratedProjectWorld(corrupted, projectWith(legacyWorld()));
    expect(badPrior.saved).toBe(false);
    expect(badPrior.issues.some((issue) => issue.includes("数据损坏"))).toBe(true);

    const old = { ...migrated(), title: "旧世界" };
    const missing = new FakeWorldLibrary(old);
    missing.failSaves = 1;
    missing.saveError = { code: "not_found", entity: "world", id: old.id };
    const notFound = await saveMigratedProjectWorld(missing, projectWith(legacyWorld()));
    expect(notFound.saved).toBe(false);
    expect(notFound.issues.some((issue) => issue.includes("未找到"))).toBe(true);

    const unrecoverable = new FakeWorldLibrary(old);
    unrecoverable.failSaves = 2;
    const restoreFail = await saveMigratedProjectWorld(unrecoverable, projectWith(legacyWorld()));
    expect(restoreFail.saved).toBe(false);
    expect(restoreFail.issues.some((issue) => issue.includes("回滚失败"))).toBe(true);

    const dropped = new FakeWorldLibrary();
    dropped.dropWrites = true;
    dropped.driftFromLoad = 0;
    const noRow = await saveMigratedProjectWorld(dropped, projectWith(legacyWorld()));
    expect(noRow.saved).toBe(false);
    expect(noRow.issues.some((issue) => issue.includes("已回滚"))).toBe(true);
  });
});
