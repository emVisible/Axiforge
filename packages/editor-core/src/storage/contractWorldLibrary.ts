import { describe, expect, it } from "vitest";
import {
  defaultWorldLens,
  emptyWorldReaderState,
  emptyWorldV2,
  normalizeWorldV2,
  withKnownPins,
  type WorldDocumentV2,
  type WorldReaderState,
} from "@axiforge/core";
import type { StorageProvider } from "./types";

function sampleWorld(): WorldDocumentV2 {
  return {
    ...emptyWorldV2("交汇港"),
    id: "world:test",
    logline: "一座会移动的港。",
    entities: [
      { id: "place:shop", kind: "place", name: "回声修复店", summary: "", tags: [] },
    ],
    maps: [
      {
        id: "map:city",
        title: "交汇港",
        scale: "city",
        parentMapId: null,
        variantOf: null,
        image: null,
        source: "blank",
        defaultZoom: 1,
        lenses: [defaultWorldLens()],
        activeLensId: "lens:physical",
        pins: [
          {
            id: "pin:shop",
            entityId: "place:shop",
            x: 0.4,
            y: 0.6,
            lensId: "lens:physical",
            layerId: "layer:base",
            visibility: "reader",
          },
        ],
        routes: [],
      },
    ],
    stories: [{ projectId: "proj-1", title: "雨夜来信" }],
  };
}

/** 顶层世界库的存储契约：Memory 与 SQLite 同一份往返/拒绝语义。 */
export function runStorageWorldLibraryContractSuite(
  name: string,
  makeProvider: () => StorageProvider | Promise<StorageProvider>,
): void {
  describe(`存储契约 · ${name} · 世界库`, () => {
    it("空库 → 保存 → 列表/读取 → 覆盖 → 删除", async () => {
      const p = await makeProvider();
      const library = p.worldLibrary;
      if (!library) throw new Error("该 Provider 未提供世界库");

      const initial = await library.list();
      expect(initial.ok ? initial.data : null).toEqual([]);

      const world = sampleWorld();
      const saved = await library.save(world);
      expect(saved.ok).toBe(true);
      if (saved.ok) {
        expect(saved.data).toMatchObject({
          id: "world:test",
          title: "交汇港",
          entityCount: 1,
          mapCount: 1,
          storyCount: 1,
          canonStatus: "draft",
        });
      }

      const loaded = await library.load("world:test");
      expect(loaded.ok && loaded.data).toEqual(normalizeWorldV2(world).world);
      const listed = await library.list();
      expect(listed.ok && listed.data.map((item) => item.id)).toEqual(["world:test"]);

      const replaced: WorldDocumentV2 = {
        ...emptyWorldV2("交汇港 · 修订"),
        id: "world:test",
        logline: "去掉地点后的草稿。",
      };
      expect((await library.save(replaced)).ok).toBe(true);
      const reloaded = await library.load("world:test");
      expect(reloaded.ok && reloaded.data.title).toBe("交汇港 · 修订");
      const after = await library.list();
      expect(after.ok && after.data[0]).toMatchObject({
        title: "交汇港 · 修订",
        entityCount: 0,
        mapCount: 0,
        storyCount: 0,
      });

      expect((await library.remove("world:test")).ok).toBe(true);
      expect((await library.load("world:test")).ok).toBe(false);
      expect((await library.remove("world:test")).ok).toBe(false);
      const emptied = await library.list();
      expect(emptied.ok ? emptied.data : null).toEqual([]);
    });

    it("官方世界只读：普通保存/删除被拒，只有 allowOfficial seed 可写入", async () => {
      const p = await makeProvider();
      const library = p.worldLibrary;
      if (!library) throw new Error("该 Provider 未提供世界库");
      const official = { ...sampleWorld(), id: "world:official/test", title: "官方示例" };

      const denied = await library.save(official);
      expect(denied.ok).toBe(false);
      const seeded = await library.save(official, { allowOfficial: true });
      expect(seeded.ok).toBe(true);

      const edit = await library.save({ ...official, title: "被改" });
      expect(edit.ok).toBe(false);
      const removed = await library.remove(official.id);
      expect(removed.ok).toBe(false);
      const loaded = await library.load(official.id);
      expect(loaded.ok && loaded.data.title).toBe("官方示例");
    });

    it("项目与世界绑定：一个项目一条、世界可多项目，删项目/世界会清理", async () => {
      const p = await makeProvider();
      const library = p.worldLibrary;
      if (!library) throw new Error("该 Provider 未提供世界库");

      const world1 = sampleWorld();
      const world2 = { ...sampleWorld(), id: "world:two", title: "第二世界" };
      expect((await library.save(world1)).ok).toBe(true);
      expect((await library.save(world2)).ok).toBe(true);
      const a = await p.createProject({ title: "项目甲" });
      const b = await p.createProject({ title: "项目乙" });
      const c = await p.createProject({ title: "项目丙" });
      if (!a.ok || !b.ok || !c.ok) throw new Error("create failed");

      const first = await library.bindProject(world1.id, a.data.id);
      expect(first.ok && first.data).toMatchObject({
        worldId: world1.id,
        projectId: a.data.id,
        mode: "live",
      });
      expect((await library.bindProject(world1.id, a.data.id)).ok).toBe(true);
      expect((await library.bindProject(world1.id, b.data.id)).ok).toBe(true);
      const list = await library.listBindings(world1.id);
      expect(list.ok && list.data.length).toBe(2);

      expect((await library.bindProject(world2.id, a.data.id)).ok).toBe(true);
      const afterRebind = await library.listBindings(world1.id);
      expect(afterRebind.ok && afterRebind.data.map((binding) => binding.projectId)).toEqual([b.data.id]);
      const rebound = await library.bindingForProject(a.data.id);
      expect(rebound.ok && rebound.data.worldId).toBe(world2.id);

      const ghostWorld = await library.bindProject("world:ghost", c.data.id);
      expect(ghostWorld.ok).toBe(false);
      if (!ghostWorld.ok) expect(ghostWorld.error.code).toBe("not_found");
      const ghostProject = await library.bindProject(world1.id, "proj-ghost");
      expect(ghostProject.ok).toBe(false);
      if (!ghostProject.ok) expect(ghostProject.error.code).toBe("not_found");

      expect((await library.unbindProject(a.data.id)).ok).toBe(true);
      expect((await library.unbindProject(a.data.id)).ok).toBe(false);

      expect((await p.deleteProject(b.data.id)).ok).toBe(true);
      const afterProjectDelete = await library.bindingForProject(b.data.id);
      expect(afterProjectDelete.ok).toBe(false);

      expect((await library.bindProject(world2.id, c.data.id)).ok).toBe(true);
      expect((await library.remove(world2.id)).ok).toBe(true);
      const afterWorldDelete = await library.bindingForProject(c.data.id);
      expect(afterWorldDelete.ok).toBe(false);
      const empty = await library.listBindings(world2.id);
      expect(empty.ok && empty.data).toEqual([]);
    });

    it("拒绝空 id / 坏版本 / 会丢条目的世界，且不写入", async () => {
      const p = await makeProvider();
      const library = p.worldLibrary;
      if (!library) throw new Error("该 Provider 未提供世界库");

      const notObject = await library.save(null as unknown as WorldDocumentV2);
      expect(notObject.ok).toBe(false);
      if (!notObject.ok) expect(notObject.error.code).toBe("corrupted");

      const emptyId = await library.save({ ...sampleWorld(), id: "  " });
      expect(emptyId.ok).toBe(false);
      if (!emptyId.ok) expect(emptyId.error.code).toBe("corrupted");

      const badVersion = await library.save({
        ...sampleWorld(),
        version: 1,
      } as unknown as WorldDocumentV2);
      expect(badVersion.ok).toBe(false);
      if (!badVersion.ok) expect(badVersion.error.code).toBe("corrupted");

      const duplicate = sampleWorld();
      const lossy = await library.save({
        ...duplicate,
        entities: [duplicate.entities[0]!, duplicate.entities[0]!],
      });
      expect(lossy.ok).toBe(false);
      if (!lossy.ok) expect(lossy.error.code).toBe("corrupted");

      const listed = await library.list();
      expect(listed.ok && listed.data).toEqual([]);
    });

    it("读者发现状态：独立于世界文档往返、可清空、官方世界也可写", async () => {
      const p = await makeProvider();
      const library = p.worldLibrary;
      if (!library) throw new Error("该 Provider 未提供世界库");
      const world = sampleWorld();

      const missing = await library.loadReaderState(world.id);
      expect(missing.ok).toBe(false);
      if (!missing.ok) expect(missing.error.code).toBe("not_found");
      expect((await library.clearReaderState(world.id)).ok).toBe(false);

      const orphan = await library.saveReaderState(
        withKnownPins(emptyWorldReaderState("world:ghost"), "map:city", ["pin:shop"]),
      );
      expect(orphan.ok).toBe(false);
      if (!orphan.ok) expect(orphan.error.code).toBe("not_found");

      expect((await library.save(world)).ok).toBe(true);
      const seeded = await library.saveReaderState(
        withKnownPins(emptyWorldReaderState(world.id), "map:city", ["pin:shop", "pin:shop"]),
      );
      expect(seeded.ok).toBe(true);
      const loaded = await library.loadReaderState(world.id);
      expect(loaded.ok && loaded.data).toEqual({
        version: 1,
        worldId: world.id,
        known: { "map:city": ["pin:shop"] },
      });

      // 读层不能污染作者数据：世界文档里不能长出读者进度
      const untouched = await library.load(world.id);
      expect(untouched.ok && untouched.data).toEqual(normalizeWorldV2(world).world);

      const foreign = await library.saveReaderState(null as unknown as WorldReaderState);
      expect(foreign.ok).toBe(false);
      if (!foreign.ok) expect(foreign.error.code).toBe("corrupted");

      const blank = await library.saveReaderState({
        ...emptyWorldReaderState(world.id),
        worldId: "  ",
      });
      expect(blank.ok).toBe(false);
      if (!blank.ok) expect(blank.error.code).toBe("corrupted");

      const official = { ...sampleWorld(), id: "world:official/test", title: "官方示例" };
      expect((await library.save(official, { allowOfficial: true })).ok).toBe(true);
      const onOfficial = await library.saveReaderState(
        withKnownPins(emptyWorldReaderState(official.id), "map:city", ["pin:shop"]),
      );
      expect(onOfficial.ok).toBe(true);

      expect((await library.clearReaderState(world.id)).ok).toBe(true);
      const cleared = await library.loadReaderState(world.id);
      expect(cleared.ok).toBe(false);
      if (!cleared.ok) expect(cleared.error.code).toBe("not_found");

      expect((await library.remove(world.id)).ok).toBe(true);
      expect((await library.save(world)).ok).toBe(true);
      const afterRecreate = await library.loadReaderState(world.id);
      expect(afterRecreate.ok).toBe(false);
    });
  });
}
