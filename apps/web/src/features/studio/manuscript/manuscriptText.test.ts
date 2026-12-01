import { describe, expect, it } from "vitest";
import { createManuscript, flattenChapters, moveChapter } from "./manuscriptDraft";
import {
  manuscriptFileName,
  manuscriptToMarkdown,
  parseManuscriptText,
} from "./manuscriptText";

describe("稿本导入导出与排序", () => {
  it("Markdown 标题导入为章节树", () => {
    const doc = parseManuscriptText(
      "长篇",
      [
        "# 第一卷",
        "卷首。",
        "## 第一章 雨停",
        "雨停以后。",
        "## 第二章 回声",
        "门边的铃响了。",
        "### 一 · 柜台",
        "她抬头。",
      ].join("\n"),
    );
    expect(doc.chapters.map((chapter) => [chapter.title, chapter.parentId === null])).toEqual([
      ["第一卷", true],
      ["第一章 雨停", false],
      ["第二章 回声", false],
      ["一 · 柜台", false],
    ]);
    expect(flattenChapters(doc).map((item) => item.depth)).toEqual([0, 1, 1, 2]);
    expect(flattenChapters(doc)[3]?.chapter.parentId).toBe(doc.chapters[2]?.id);
  });

  it("中文「第X章」按平章导入；无标题作为单章；空文本无章", () => {
    const cn = parseManuscriptText("中文", "第一章 雨停\n雨停以后。\n第二章 回声\n铃响。");
    expect(cn.chapters.map((chapter) => chapter.title)).toEqual(["第一章 雨停", "第二章 回声"]);
    expect(cn.chapters[1]?.body).toBe("铃响。");

    const plain = parseManuscriptText("散文", "只有一段正文。");
    expect(plain.chapters).toHaveLength(1);
    expect(plain.chapters[0]?.title).toBe("导入稿");
    expect(parseManuscriptText("空", "  \n").chapters).toEqual([]);
  });

  it("Markdown 导出后再导入，标题/正文/层级保持", () => {
    const doc = parseManuscriptText(
      "长篇",
      "# 第一卷\n卷首。\n## 第一章\n雨停以后。\n### 场景\n她推门。\n## 第二章\n铃响。",
    );
    const markdown = manuscriptToMarkdown(doc);
    expect(markdown).toContain("# 第一卷");
    expect(markdown).toContain("## 第一章");
    expect(markdown).toContain("### 场景");
    const back = parseManuscriptText("长篇", markdown);
    expect(
      flattenChapters(back).map(({ chapter, depth }) => [chapter.title, depth, chapter.body]),
    ).toEqual(
      flattenChapters(doc).map(({ chapter, depth }) => [chapter.title, depth, chapter.body]),
    );
  });

  it("同级上移/下移交换，边界不动；文件名清理非法字符", () => {
    const doc = parseManuscriptText("排序", "# 一\n甲\n# 二\n乙\n# 三\n丙");
    const second = doc.chapters[1]!.id;
    const moved = moveChapter(doc, second, -1);
    expect(moved.chapters.map((chapter) => chapter.title)).toEqual(["二", "一", "三"]);
    expect(moveChapter(moved, second, -1)).toBe(moved);
    expect(moveChapter(moved, second, 1).chapters.map((chapter) => chapter.title)).toEqual([
      "一",
      "二",
      "三",
    ]);
    expect(moveChapter(createManuscript("x"), "missing", 1).chapters).toHaveLength(1);
    expect(manuscriptFileName('长篇:草稿?"')).toBe("长篇-草稿--.md");
  });
});
