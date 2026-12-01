import { describe, expect, it } from "vitest";
import { emptyWorld, type WorldDocument } from "@axiforge/core";
import type { StorageProvider } from "./types";

/** 世界志文档的存储契约：三端同一份往返语义。 */
export function runStorageWorldContractSuite(
  name: string,
  makeProvider: () => StorageProvider | Promise<StorageProvider>,
): void {
  describe(`存储契约 · ${name} · 世界志`, () => {
    it("新建为空 → 覆写世界志 → 清空 → 不存在报 not_found", async () => {
      const p = await makeProvider();
      const created = await p.createProject({ title: "契约-世界志" });
      if (!created.ok) throw new Error("create failed");
      const id = created.data.id;

      const fresh = await p.loadProject(id);
      expect(fresh.ok && fresh.data.world).toBeNull();

      const world: WorldDocument = {
        ...emptyWorld(),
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
            summary: "门边挂着黄铜铃。",
            sceneRefs: [],
            characterRefs: [],
            ambience: null,
            bgm: null,
            unlockCondition: null,
            icon: null,
          },
        ],
      };
      expect((await p.saveWorld(id, world)).ok).toBe(true);
      const loaded = await p.loadProject(id);
      expect(loaded.ok && loaded.data.world).toEqual(world);

      expect((await p.saveWorld(id, null)).ok).toBe(true);
      const cleared = await p.loadProject(id);
      expect(cleared.ok && cleared.data.world).toBeNull();

      const ghost = await p.saveWorld("ghost", world);
      expect(ghost.ok).toBe(false);
      if (!ghost.ok) expect(ghost.error.code).toBe("not_found");
    });
  });
}
