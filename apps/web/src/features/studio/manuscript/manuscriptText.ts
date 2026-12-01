import type { ManuscriptChapter, ManuscriptDocument } from "@axiforge/core";
import { flattenChapters, newManuscriptId } from "./manuscriptDraft";

const MD_HEADING = /^(#{1,3})\s+(.+?)\s*$/;
const CN_HEADING = /^第[零一二三四五六七八九十百千万0-9]+[章节回卷]\s*.{0,40}$/;

interface DraftChapter {
  readonly title: string;
  readonly level: number;
  readonly lines: string[];
}

/** 把 Markdown 标题或「第X章」文本导入为章节树；两者都没有就作为单章。 */
export function parseManuscriptText(
  title: string,
  text: string,
): ManuscriptDocument {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const drafts: DraftChapter[] = [];
  let current: DraftChapter | null = null;
  let hasMarkdownHeading = false;

  for (const line of lines) {
    const match = MD_HEADING.exec(line.trim());
    if (match) {
      hasMarkdownHeading = true;
      if (current) drafts.push(current);
      current = {
        title: match[2]!.trim() || "未命名章节",
        level: match[1]!.length,
        lines: [],
      };
      continue;
    }
    if (current) current.lines.push(line);
  }
  if (current) drafts.push(current);

  if (!hasMarkdownHeading) {
    const cn = lines.reduce<DraftChapter[]>((out, line) => {
      if (CN_HEADING.test(line.trim())) {
        out.push({ title: line.trim(), level: 1, lines: [] });
      } else if (out.length > 0) {
        out[out.length - 1]!.lines.push(line);
      }
      return out;
    }, []);
    drafts.splice(0, drafts.length, ...cn);
  }

  const chapters: ManuscriptChapter[] = [];
  const stack: { level: number; id: string }[] = [];
  for (const draft of drafts) {
    const parent = [...stack].reverse().find((item) => item.level < draft.level);
    const chapter: ManuscriptChapter = {
      id: newManuscriptId("ch"),
      title: draft.title,
      body: draft.lines.join("\n").trim(),
      parentId: parent?.id ?? null,
    };
    chapters.push(chapter);
    while (stack.length > 0 && stack[stack.length - 1]!.level >= draft.level) {
      stack.pop();
    }
    stack.push({ level: draft.level, id: chapter.id });
  }

  if (chapters.length === 0 && text.trim()) {
    chapters.push({
      id: newManuscriptId("ch"),
      title: "导入稿",
      body: text.trim(),
      parentId: null,
    });
  }
  return { version: 1, title, chapters };
}

export function manuscriptToMarkdown(doc: ManuscriptDocument): string {
  return flattenChapters(doc)
    .map(({ chapter, depth }) => {
      const heading = "#".repeat(Math.min(depth + 1, 3));
      return `${heading} ${chapter.title}\n\n${chapter.body.trim()}\n`;
    })
    .join("\n");
}

export function manuscriptFileName(title: string): string {
  return `${title.replace(/[\\/:*?"<>|]/g, "-").trim() || "manuscript"}.md`;
}
