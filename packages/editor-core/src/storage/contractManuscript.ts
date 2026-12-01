import { describe, expect, it } from "vitest";
import type { ManuscriptDocument } from "@axiforge/core";
import type { StorageProvider } from "./types";

/** 稿本文档的存储契约：三端同一份往返语义。 */
export function runStorageManuscriptContractSuite(
  name: string,
  makeProvider: () => StorageProvider | Promise<StorageProvider>,
): void {
  describe(`存储契约 · ${name} · 稿本`, () => {
    it("新建为空 → 覆写稿本 → 清空 → 不存在报 not_found", async () => {
      const p = await makeProvider();
      const created = await p.createProject({ title: "契约-稿本" });
      if (!created.ok) throw new Error("create failed");
      const id = created.data.id;

      const fresh = await p.loadProject(id);
      expect(fresh.ok && fresh.data.manuscript).toBeNull();

      const manuscript: ManuscriptDocument = {
        version: 1,
        title: "回声稿本",
        chapters: [
          {
            id: "ch1",
            title: "第一章 · 雨停",
            body: "雨停以后，她推门进来。",
            parentId: null,
            beatId: "beat:open",
            refs: [{ kind: "character", id: "yansha", label: "晏纱" }],
            notes: [
              {
                id: "n1",
                text: "这里可以再慢一点。",
                createdAt: "2026-11-27T00:00:00.000Z",
              },
            ],
            versions: [
              {
                id: "v1",
                createdAt: "2026-11-27T00:00:00.000Z",
                label: "初稿",
                body: "雨停以后。",
              },
            ],
          },
        ],
      };
      expect((await p.saveManuscript(id, manuscript)).ok).toBe(true);
      const loaded = await p.loadProject(id);
      expect(loaded.ok && loaded.data.manuscript).toEqual(manuscript);

      expect((await p.saveManuscript(id, null)).ok).toBe(true);
      const cleared = await p.loadProject(id);
      expect(cleared.ok && cleared.data.manuscript).toBeNull();

      const ghost = await p.saveManuscript("ghost", manuscript);
      expect(ghost.ok).toBe(false);
      if (!ghost.ok) expect(ghost.error.code).toBe("not_found");
    });
  });
}
