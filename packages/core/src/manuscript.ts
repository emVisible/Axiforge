export type ManuscriptRefKind = "character" | "scene" | "item" | "place" | "relation";

export interface ManuscriptRef {
  readonly kind: ManuscriptRefKind;
  readonly id: string;
  readonly label?: string | null;
}

export interface ManuscriptNote {
  readonly id: string;
  readonly text: string;
  readonly createdAt: string;
  readonly resolved?: boolean;
}

export interface ManuscriptVersion {
  readonly id: string;
  readonly createdAt: string;
  readonly label?: string | null;
  readonly body: string;
}

export interface ManuscriptChapter {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly parentId?: string | null;
  readonly summary?: string | null;
  readonly beatId?: string | null;
  readonly refs?: readonly ManuscriptRef[];
  readonly notes?: readonly ManuscriptNote[];
  readonly versions?: readonly ManuscriptVersion[];
}

export interface ManuscriptDocument {
  readonly version: 1;
  readonly title: string;
  readonly chapters: readonly ManuscriptChapter[];
}

export const MANUSCRIPT_VERSION_LIMIT = 12;

const REF_KINDS = new Set<ManuscriptRefKind>([
  "character",
  "scene",
  "item",
  "place",
  "relation",
]);

export function emptyManuscript(title = "未命名稿本"): ManuscriptDocument {
  return { version: 1, title, chapters: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function text(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function nullableText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function refsOf(value: unknown, issues: string[], chapterId: string): ManuscriptRef[] {
  if (!Array.isArray(value)) return [];
  const out: ManuscriptRef[] = [];
  for (const item of value) {
    if (!isRecord(item)) {
      issues.push(`章节「${chapterId}」的引用不是对象`);
      continue;
    }
    const kind = item.kind;
    const id = text(item.id);
    if (typeof kind !== "string" || !REF_KINDS.has(kind as ManuscriptRefKind) || !id.trim()) {
      issues.push(`章节「${chapterId}」有无效引用`);
      continue;
    }
    const label = nullableText(item.label);
    out.push({
      kind: kind as ManuscriptRefKind,
      id,
      ...(label ? { label } : {}),
    });
  }
  return out;
}

function notesOf(value: unknown, issues: string[], chapterId: string): ManuscriptNote[] {
  if (!Array.isArray(value)) return [];
  const out: ManuscriptNote[] = [];
  for (const item of value) {
    if (!isRecord(item) || !text(item.id).trim() || !text(item.text).trim()) {
      issues.push(`章节「${chapterId}」有无效批注`);
      continue;
    }
    out.push({
      id: text(item.id),
      text: text(item.text),
      createdAt: text(item.createdAt, ""),
      ...(item.resolved === true ? { resolved: true } : {}),
    });
  }
  return out;
}

function versionsOf(
  value: unknown,
  issues: string[],
  chapterId: string,
): ManuscriptVersion[] {
  if (!Array.isArray(value)) return [];
  const out: ManuscriptVersion[] = [];
  for (const item of value.slice(-MANUSCRIPT_VERSION_LIMIT)) {
    if (!isRecord(item) || !text(item.id).trim() || typeof item.body !== "string") {
      issues.push(`章节「${chapterId}」有无效版本快照`);
      continue;
    }
    const label = nullableText(item.label);
    out.push({
      id: text(item.id),
      createdAt: text(item.createdAt, ""),
      ...(label ? { label } : {}),
      body: text(item.body),
    });
  }
  return out;
}

function chapterOf(value: unknown, issues: string[]): ManuscriptChapter | null {
  if (!isRecord(value) || !text(value.id).trim()) {
    issues.push("章节缺 id");
    return null;
  }
  const id = text(value.id);
  const summary = nullableText(value.summary);
  const beatId = nullableText(value.beatId);
  return {
    id,
    title: text(value.title, "未命名章节"),
    body: text(value.body),
    ...("parentId" in value ? { parentId: nullableText(value.parentId) } : {}),
    ...(summary ? { summary } : {}),
    ...(beatId ? { beatId } : {}),
    refs: refsOf(value.refs, issues, id),
    notes: notesOf(value.notes, issues, id),
    versions: versionsOf(value.versions, issues, id),
  };
}

/** 存储边界归一：结构坏返回 null；局部坏项丢弃并留 issue，不让整篇稿本消失。 */
export function normalizeManuscript(value: unknown): {
  document: ManuscriptDocument | null;
  issues: string[];
} {
  if (!isRecord(value) || value.version !== 1) {
    return { document: null, issues: ["稿本不是 version 1"] };
  }
  if (!Array.isArray(value.chapters)) {
    return { document: null, issues: ["稿本缺 chapters 数组"] };
  }
  const issues: string[] = [];
  const chapters: ManuscriptChapter[] = [];
  const seen = new Set<string>();
  for (const raw of value.chapters) {
    const chapter = chapterOf(raw, issues);
    if (!chapter) continue;
    if (seen.has(chapter.id)) {
      issues.push(`章节 id 重复：${chapter.id}`);
      continue;
    }
    seen.add(chapter.id);
    chapters.push(chapter);
  }
  return {
    document: {
      version: 1,
      title: text(value.title, "未命名稿本"),
      chapters,
    },
    issues,
  };
}

function hasParentCycle(chapters: readonly ManuscriptChapter[]): string[] {
  const byId = new Map(chapters.map((chapter) => [chapter.id, chapter]));
  const issues: string[] = [];
  for (const chapter of chapters) {
    const visited = new Set<string>([chapter.id]);
    let parentId = chapter.parentId ?? null;
    while (parentId) {
      if (visited.has(parentId)) {
        issues.push(`章节父级成环：${chapter.id}`);
        break;
      }
      visited.add(parentId);
      parentId = byId.get(parentId)?.parentId ?? null;
    }
  }
  return issues;
}

export interface ManuscriptValidationOptions {
  readonly beatIds?: ReadonlySet<string>;
  readonly characterIds?: ReadonlySet<string>;
  readonly sceneIds?: ReadonlySet<string>;
  readonly itemIds?: ReadonlySet<string>;
  readonly placeIds?: ReadonlySet<string>;
  readonly relationIds?: ReadonlySet<string>;
}

export function validateManuscript(
  doc: ManuscriptDocument,
  options: ManuscriptValidationOptions = {},
): string[] {
  const issues: string[] = [];
  const ids = new Set<string>();
  for (const chapter of doc.chapters) {
    if (ids.has(chapter.id)) issues.push(`章节 id 重复：${chapter.id}`);
    ids.add(chapter.id);
    if (!chapter.title.trim()) issues.push(`章节「${chapter.id}」标题为空`);
    if (
      chapter.parentId &&
      chapter.parentId === chapter.id
    ) {
      issues.push(`章节「${chapter.id}」不能以自己为父级`);
    }
  }
  for (const chapter of doc.chapters) {
    if (chapter.parentId && !ids.has(chapter.parentId)) {
      issues.push(`章节「${chapter.id}」的父级不存在：${chapter.parentId}`);
    }
  }
  issues.push(...hasParentCycle(doc.chapters));

  const known: Record<ManuscriptRefKind, ReadonlySet<string> | undefined> = {
    character: options.characterIds,
    scene: options.sceneIds,
    item: options.itemIds,
    place: options.placeIds,
    relation: options.relationIds,
  };
  for (const chapter of doc.chapters) {
    if (chapter.beatId && options.beatIds && !options.beatIds.has(chapter.beatId)) {
      issues.push(`章节「${chapter.title}」映射的 Beat 不存在：${chapter.beatId}`);
    }
    for (const ref of chapter.refs ?? []) {
      const set = known[ref.kind];
      if (set && !set.has(ref.id)) {
        issues.push(`章节「${chapter.title}」引用不存在：${ref.kind} ${ref.id}`);
      }
    }
  }
  return issues;
}

/** 非空白字符数；中文按字、英文按字符，作为稿本进度而不是精确出版字数。 */
export function manuscriptWordCount(body: string): number {
  return Array.from(body.replace(/\s+/g, "")).length;
}
