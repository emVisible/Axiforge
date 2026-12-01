import {
  MANUSCRIPT_VERSION_LIMIT,
  manuscriptWordCount,
  type ManuscriptChapter,
  type ManuscriptDocument,
  type ManuscriptNote,
  type ManuscriptRef,
  type ManuscriptVersion,
} from "@axiforge/core";

export function newManuscriptId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function createManuscript(title: string): ManuscriptDocument {
  return {
    version: 1,
    title,
    chapters: [
      { id: newManuscriptId("ch"), title: "第一章", body: "", parentId: null },
    ],
  };
}

export function chapterOf(
  doc: ManuscriptDocument,
  chapterId: string | null,
): ManuscriptChapter | null {
  return doc.chapters.find((chapter) => chapter.id === chapterId) ?? null;
}

function chapterTitle(doc: ManuscriptDocument): string {
  return `第 ${doc.chapters.length + 1} 章`;
}

export function addChapter(
  doc: ManuscriptDocument,
  parentId: string | null = null,
): ManuscriptDocument {
  const parentExists = parentId
    ? doc.chapters.some((chapter) => chapter.id === parentId)
    : false;
  const chapter: ManuscriptChapter = {
    id: newManuscriptId("ch"),
    title: parentExists ? "新子章" : chapterTitle(doc),
    body: "",
    parentId: parentExists ? parentId : null,
  };
  return { ...doc, chapters: [...doc.chapters, chapter] };
}

function descendantIds(doc: ManuscriptDocument, rootId: string): Set<string> {
  const out = new Set<string>([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const chapter of doc.chapters) {
      if (chapter.parentId && out.has(chapter.parentId) && !out.has(chapter.id)) {
        out.add(chapter.id);
        changed = true;
      }
    }
  }
  return out;
}

export function deleteChapter(
  doc: ManuscriptDocument,
  chapterId: string,
): ManuscriptDocument {
  const removed = descendantIds(doc, chapterId);
  return {
    ...doc,
    chapters: doc.chapters.filter((chapter) => !removed.has(chapter.id)),
  };
}

export function moveChapter(
  doc: ManuscriptDocument,
  chapterId: string,
  delta: -1 | 1,
): ManuscriptDocument {
  const chapter = chapterOf(doc, chapterId);
  if (!chapter) return doc;
  const siblings = doc.chapters.filter(
    (item) => (item.parentId ?? null) === (chapter.parentId ?? null),
  );
  const index = siblings.findIndex((item) => item.id === chapterId);
  const target = siblings[index + delta];
  if (!target) return doc;
  const chapters = [...doc.chapters];
  const from = chapters.findIndex((item) => item.id === chapterId);
  const to = chapters.findIndex((item) => item.id === target.id);
  [chapters[from], chapters[to]] = [chapters[to]!, chapters[from]!];
  return { ...doc, chapters };
}

export function updateChapter(
  doc: ManuscriptDocument,
  chapterId: string,
  patch: Partial<Omit<ManuscriptChapter, "id">>,
): ManuscriptDocument {
  return {
    ...doc,
    chapters: doc.chapters.map((chapter) =>
      chapter.id === chapterId ? { ...chapter, ...patch } : chapter,
    ),
  };
}

export function flattenChapters(
  doc: ManuscriptDocument,
): { chapter: ManuscriptChapter; depth: number }[] {
  const byParent = new Map<string | null, ManuscriptChapter[]>();
  for (const chapter of doc.chapters) {
    const key = chapter.parentId ?? null;
    byParent.set(key, [...(byParent.get(key) ?? []), chapter]);
  }
  const out: { chapter: ManuscriptChapter; depth: number }[] = [];
  const seen = new Set<string>();
  const walk = (parentId: string | null, depth: number) => {
    for (const chapter of byParent.get(parentId) ?? []) {
      if (seen.has(chapter.id)) continue;
      seen.add(chapter.id);
      out.push({ chapter, depth });
      walk(chapter.id, depth + 1);
    }
  };
  walk(null, 0);
  for (const chapter of doc.chapters) {
    if (!seen.has(chapter.id)) out.push({ chapter, depth: 0 });
  }
  return out;
}

export function addRef(
  doc: ManuscriptDocument,
  chapterId: string,
  ref: ManuscriptRef,
): ManuscriptDocument {
  const chapter = chapterOf(doc, chapterId);
  if (!chapter) return doc;
  if ((chapter.refs ?? []).some((item) => item.kind === ref.kind && item.id === ref.id)) {
    return doc;
  }
  return updateChapter(doc, chapterId, { refs: [...(chapter.refs ?? []), ref] });
}

export function removeRef(
  doc: ManuscriptDocument,
  chapterId: string,
  ref: ManuscriptRef,
): ManuscriptDocument {
  const chapter = chapterOf(doc, chapterId);
  if (!chapter) return doc;
  return updateChapter(doc, chapterId, {
    refs: (chapter.refs ?? []).filter(
      (item) => !(item.kind === ref.kind && item.id === ref.id),
    ),
  });
}

export function addNote(
  doc: ManuscriptDocument,
  chapterId: string,
  text: string,
): ManuscriptDocument {
  const chapter = chapterOf(doc, chapterId);
  if (!chapter || !text.trim()) return doc;
  const note: ManuscriptNote = {
    id: newManuscriptId("note"),
    text: text.trim(),
    createdAt: new Date().toISOString(),
  };
  return updateChapter(doc, chapterId, { notes: [...(chapter.notes ?? []), note] });
}

export function toggleNote(
  doc: ManuscriptDocument,
  chapterId: string,
  noteId: string,
): ManuscriptDocument {
  const chapter = chapterOf(doc, chapterId);
  if (!chapter) return doc;
  return updateChapter(doc, chapterId, {
    notes: (chapter.notes ?? []).map((note) =>
      note.id === noteId ? { ...note, resolved: !note.resolved } : note,
    ),
  });
}

export function removeNote(
  doc: ManuscriptDocument,
  chapterId: string,
  noteId: string,
): ManuscriptDocument {
  const chapter = chapterOf(doc, chapterId);
  if (!chapter) return doc;
  return updateChapter(doc, chapterId, {
    notes: (chapter.notes ?? []).filter((note) => note.id !== noteId),
  });
}

export function snapshotChapter(
  doc: ManuscriptDocument,
  chapterId: string,
  label?: string,
): ManuscriptDocument {
  const chapter = chapterOf(doc, chapterId);
  if (!chapter) return doc;
  const version: ManuscriptVersion = {
    id: newManuscriptId("ver"),
    createdAt: new Date().toISOString(),
    ...(label?.trim() ? { label: label.trim() } : {}),
    body: chapter.body,
  };
  const versions = [...(chapter.versions ?? []), version].slice(-MANUSCRIPT_VERSION_LIMIT);
  return updateChapter(doc, chapterId, { versions });
}

export function restoreChapterVersion(
  doc: ManuscriptDocument,
  chapterId: string,
  versionId: string,
): ManuscriptDocument {
  const chapter = chapterOf(doc, chapterId);
  const version = chapter?.versions?.find((item) => item.id === versionId);
  if (!chapter || !version) return doc;
  const withSnapshot = snapshotChapter(doc, chapterId, "恢复前");
  return updateChapter(withSnapshot, chapterId, { body: version.body });
}

export function manuscriptTotalWordCount(doc: ManuscriptDocument): number {
  return doc.chapters.reduce(
    (total, chapter) => total + manuscriptWordCount(chapter.body),
    0,
  );
}
