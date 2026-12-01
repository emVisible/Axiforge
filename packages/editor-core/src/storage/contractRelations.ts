import { describe, expect, it } from "vitest";
import { emptyRelationsMeta, type RelationsMeta } from "@axiforge/core";
import type { StorageProvider } from "./types";

/**
 * 关系注册表与叙事保存的失败语义（V15 起单独成套）。
 *
 * 从 `contract.ts` 外提的直接原因是 G1 行数棘轮——契约本体已经顶到 400 行；
 * 另一半理由与 `contractPools` / `contractAuthoring` 相同：关系文档是工程的一等文档，
 * 它的往返与 `not_found` 语义需要在每个后端上被同一份判据验收。
 */
export function runStorageRelationsContractSuite(
  name: string,
  makeProvider: () => StorageProvider | Promise<StorageProvider>,
): void {
  describe(`存储契约 · ${name} · 关系与叙事失败`, () => {
    it("关系注册表：新建为空 → 覆写 → 清空 → 不存在报 not_found", async () => {
      const p = await makeProvider();
      const created = await p.createProject({ title: "契约-关系" });
      if (!created.ok) throw new Error("create failed");
      const id = created.data.id;

      const fresh = await p.loadProject(id);
      expect(fresh.ok && fresh.data.relations).toBeNull();

      const relations: RelationsMeta = {
        ...emptyRelationsMeta(),
        pairs: [
          {
            id: "char-a.player",
            from: "char-a",
            to: "player",
            initial: { closeness: 2, trust: 1 },
            notes: "初见",
          },
        ],
      };
      expect((await p.saveRelations(id, relations)).ok).toBe(true);
      const loaded = await p.loadProject(id);
      expect(loaded.ok && loaded.data.relations).toEqual(relations);

      expect((await p.saveRelations(id, null)).ok).toBe(true);
      const cleared = await p.loadProject(id);
      expect(cleared.ok && cleared.data.relations).toBeNull();

      const ghost = await p.saveRelations("ghost", relations);
      expect(ghost.ok).toBe(false);
      if (!ghost.ok) expect(ghost.error.code).toBe("not_found");
    });

    it("saveNarrative 不存在 → not_found", async () => {
      const p = await makeProvider();
      const r = await p.saveNarrative("ghost", { axsSource: null, nodes: [], edges: [] });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.code).toBe("not_found");
    });
  });
}
