import { describe, expect, it } from "vitest";
import { MANUSCRIPT_VERSION_LIMIT, manuscriptWordCount } from "@axiforge/core";
import {
  addChapter,
  addNote,
  addRef,
  createManuscript,
  deleteChapter,
  flattenChapters,
  manuscriptTotalWordCount,
  removeNote,
  removeRef,
  restoreChapterVersion,
  snapshotChapter,
  toggleNote,
  updateChapter,
} from "./manuscriptDraft";

describe("稿本编辑草稿", () => {
  it("建章/子章/扁平树；删父级级联子级", () => {
    let doc = createManuscript("稿本");
    const rootId = doc.chapters[0]!.id;
    doc = addChapter(doc, rootId);
    const childId = doc.chapters[1]!.id;
    doc = addChapter(doc, childId);
    expect(doc.chapters).toHaveLength(3);
    expect(flattenChapters(doc).map((item) => item.depth)).toEqual([0, 1, 2]);

    doc = deleteChapter(doc, rootId);
    expect(doc.chapters).toHaveLength(0);
  });

  it("引用去重、可移除；批注可解决/移除", () => {
    let doc = createManuscript("稿本");
    const chapterId = doc.chapters[0]!.id;
    const ref = { kind: "character" as const, id: "yansha", label: "晏纱" };
    doc = addRef(doc, chapterId, ref);
    doc = addRef(doc, chapterId, ref);
    expect(doc.chapters[0]?.refs).toHaveLength(1);
    doc = removeRef(doc, chapterId, ref);
    expect(doc.chapters[0]?.refs).toHaveLength(0);

    doc = addNote(doc, chapterId, "  这里要更慢  ");
    const noteId = doc.chapters[0]!.notes![0]!.id;
    expect(doc.chapters[0]?.notes?.[0]?.text).toBe("这里要更慢");
    doc = toggleNote(doc, chapterId, noteId);
    expect(doc.chapters[0]?.notes?.[0]?.resolved).toBe(true);
    doc = removeNote(doc, chapterId, noteId);
    expect(doc.chapters[0]?.notes).toEqual([]);
  });

  it("版本快照有上限；恢复时先存一份恢复前快照", () => {
    let doc = createManuscript("稿本");
    const chapterId = doc.chapters[0]!.id;
    doc = updateChapter(doc, chapterId, { body: "第一版" });
    doc = snapshotChapter(doc, chapterId, "初稿");
    const versionId = doc.chapters[0]!.versions![0]!.id;
    doc = updateChapter(doc, chapterId, { body: "第二版" });
    doc = restoreChapterVersion(doc, chapterId, versionId);
    expect(doc.chapters[0]?.body).toBe("第一版");
    expect(doc.chapters[0]?.versions?.[0]?.label).toBe("初稿");
    expect(doc.chapters[0]?.versions?.at(-1)?.label).toBe("恢复前");

    for (let i = 0; i < MANUSCRIPT_VERSION_LIMIT + 3; i += 1) {
      doc = snapshotChapter(doc, chapterId, `v${i}`);
    }
    expect(doc.chapters[0]?.versions?.length).toBe(MANUSCRIPT_VERSION_LIMIT);
  });

  it("字数统计按非空白字符累计", () => {
    let doc = createManuscript("稿本");
    const chapterId = doc.chapters[0]!.id;
    doc = updateChapter(doc, chapterId, { body: "雨停以后。\n她推门。" });
    expect(manuscriptTotalWordCount(doc)).toBe(9);
    expect(manuscriptWordCount("a b")).toBe(2);
  });
});
