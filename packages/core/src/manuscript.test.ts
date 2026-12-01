import { describe, expect, it } from "vitest";
import {
  MANUSCRIPT_VERSION_LIMIT,
  emptyManuscript,
  manuscriptWordCount,
  normalizeManuscript,
  validateManuscript,
  type ManuscriptChapter,
  type ManuscriptDocument,
} from "./manuscript";

const chapter = (id: string, patch: Partial<ManuscriptChapter> = {}): ManuscriptChapter => ({
  id,
  title: id,
  body: "",
  ...patch,
});

describe("稿本数据", () => {
  it("归一保留正文/引用/批注/版本，并截断过旧快照", () => {
    const versions = Array.from({ length: MANUSCRIPT_VERSION_LIMIT + 3 }, (_, i) => ({
      id: `v${i}`,
      createdAt: "2026-11-27T00:00:00.000Z",
      body: `版本 ${i}`,
    }));
    const result = normalizeManuscript({
      version: 1,
      title: "回声稿本",
      chapters: [
        {
          id: "ch1",
          title: "第一章",
          body: "雨停以后。",
          parentId: null,
          beatId: "beat:open",
          refs: [{ kind: "character", id: "yansha", label: "晏纱" }],
          notes: [{ id: "n1", text: "这里要更慢", createdAt: "now" }],
          versions,
        },
      ],
    });
    expect(result.document?.title).toBe("回声稿本");
    expect(result.document?.chapters[0]?.refs?.[0]?.label).toBe("晏纱");
    expect(result.document?.chapters[0]?.notes?.[0]?.text).toBe("这里要更慢");
    expect(result.document?.chapters[0]?.versions).toHaveLength(MANUSCRIPT_VERSION_LIMIT);
  });

  it("坏结构整篇拒绝；局部坏项丢弃但保留章节", () => {
    expect(normalizeManuscript(null).document).toBeNull();
    expect(normalizeManuscript({ version: 2 }).document).toBeNull();
    expect(normalizeManuscript({ version: 1 }).document).toBeNull();
    const result = normalizeManuscript({
      version: 1,
      chapters: [
        { id: "ch1", title: "第一章", body: "", refs: [{ kind: "ghost", id: "x" }] },
        { id: "ch1", title: "重复", body: "" },
        { title: "缺 id", body: "" },
      ],
    });
    expect(result.document?.chapters).toHaveLength(1);
    expect(result.issues.join()).toContain("无效引用");
    expect(result.issues.join()).toContain("重复");
    expect(result.issues.join()).toContain("缺 id");
  });

  it("校验父级缺失/自环/成环、Beat 与引用不存在", () => {
    const doc: ManuscriptDocument = {
      version: 1,
      title: "稿本",
      chapters: [
        chapter("a", { parentId: "b" }),
        chapter("b", { parentId: "a" }),
        chapter("c", { parentId: "ghost" }),
        chapter("d", { parentId: "d" }),
        chapter("e", {
          beatId: "beat:missing",
          refs: [{ kind: "character", id: "nobody" }],
        }),
        chapter("f", { parentId: null }),
      ],
    };
    const issues = validateManuscript(doc, {
      beatIds: new Set(["beat:open"]),
      characterIds: new Set(["yansha"]),
    });
    expect(issues.join()).toContain("父级成环");
    expect(issues.join()).toContain("父级不存在");
    expect(issues.join()).toContain("自己为父级");
    expect(issues.join()).toContain("Beat 不存在");
    expect(issues.join()).toContain("引用不存在");
    expect(validateManuscript({ ...doc, chapters: [] })).toEqual([]);
  });

  it("字数按非空白字符计；空稿本可创建", () => {
    expect(manuscriptWordCount("雨停以后。\n 她推门。")).toBe(9);
    expect(manuscriptWordCount("one two")).toBe(6);
    expect(emptyManuscript("稿本").chapters).toEqual([]);
  });
});
