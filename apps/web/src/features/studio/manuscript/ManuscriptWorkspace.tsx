import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { BookOpen, Download, Save, Upload } from "lucide-react";
import {
  validateManuscript,
  type ManuscriptChapter,
  type ManuscriptDocument,
  type ManuscriptRef,
  type RelationsMeta,
  type WorldDocument,
} from "@axiforge/core";
import type { StorageProvider } from "@axiforge/editor-core";
import { getStorageProvider } from "@/shared/storage";
import type { ProjectResponse } from "@/shared/types/project";
import { Button } from "@/shared/components/ui";
import type { ProjectRoleOption } from "../flow/types";
import {
  addChapter,
  addNote,
  addRef,
  chapterOf,
  createManuscript,
  deleteChapter,
  flattenChapters,
  manuscriptTotalWordCount,
  moveChapter,
  removeNote,
  removeRef,
  restoreChapterVersion,
  snapshotChapter,
  toggleNote,
  updateChapter,
} from "./manuscriptDraft";
import { manuscriptFileName, manuscriptToMarkdown, parseManuscriptText } from "./manuscriptText";
import {
  buildManuscriptRefOptions,
  manuscriptRefSets,
} from "./manuscriptRefs";
import ManuscriptEditor from "./ManuscriptEditor";
import ManuscriptInspector from "./ManuscriptInspector";
import ManuscriptOutline from "./ManuscriptOutline";
import { useManuscriptAutosave } from "./useManuscriptAutosave";

interface ManuscriptWorkspaceProps {
  projectId: string;
  project: ProjectResponse;
  projectRoles: readonly ProjectRoleOption[];
  showToast: (message: string, type?: "success" | "error") => void;
  onOpenBeat: (beatId: string) => void;
}

export default function ManuscriptWorkspace({
  projectId,
  project,
  projectRoles,
  showToast,
  onOpenBeat,
}: ManuscriptWorkspaceProps) {
  const providerRef = useRef<StorageProvider | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const [doc, setDoc] = useState<ManuscriptDocument | null>(null);
  const [world, setWorld] = useState<WorldDocument | null>(null);
  const [relations, setRelations] = useState<RelationsMeta | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const provider = await getStorageProvider();
      if (cancelled) return;
      providerRef.current = provider;
      const res = await provider.loadProject(projectId);
      if (cancelled) return;
      setLoading(false);
      if (!res.ok) {
        showToast(`稿本载入失败：${res.error.code}`, "error");
        return;
      }
      setWorld(res.data.world ?? null);
      setRelations(res.data.relations ?? null);
      const manuscript = res.data.manuscript ?? null;
      setDoc(manuscript);
      setActiveId(manuscript?.chapters[0]?.id ?? null);
      setDirty(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  const allItems = useMemo(() => (doc ? flattenChapters(doc) : []), [doc]);
  const deferredQuery = useDeferredValue(query);
  const items = useMemo(() => {
    const needle = deferredQuery.trim().toLowerCase();
    if (!needle) return allItems;
    return allItems.filter(
      ({ chapter }) =>
        chapter.title.toLowerCase().includes(needle) ||
        chapter.body.toLowerCase().includes(needle),
    );
  }, [allItems, deferredQuery]);
  const chapter = doc ? chapterOf(doc, activeId) : null;
  const beatOptions = useMemo(
    () =>
      [...(project.nodes ?? [])].map((node) => ({
        id: String(node.id),
        title:
          (node.narrative_data?.title as string | undefined) ??
          (node.editor_data?.title as string | undefined) ??
          `Beat ${String(node.id).slice(0, 8)}`,
      })),
    [project.nodes],
  );
  const refOptions = useMemo(
    () => buildManuscriptRefOptions(project, projectRoles, world, relations),
    [project, projectRoles, world, relations],
  );
  const issues = useMemo(() => {
    if (!doc) return [];
    const sets = manuscriptRefSets(project, projectRoles, world, relations);
    return validateManuscript(doc, sets);
  }, [doc, project, projectRoles, world, relations]);

  const { saving, saveFailed, save } = useManuscriptAutosave({
    providerRef,
    projectId,
    doc,
    dirty,
    onSaved: (notify) => {
      setDirty(false);
      if (notify) showToast("稿本已保存");
    },
    onError: (message) => showToast(message, "error"),
  });

  const apply = (next: ManuscriptDocument) => {
    setDoc(next);
    setDirty(true);
  };

  const create = () => {
    const next = createManuscript(project.title || "未命名稿本");
    setDoc(next);
    setActiveId(next.chapters[0]?.id ?? null);
    setDirty(true);
  };

  const addRoot = () => {
    if (!doc) return;
    const next = addChapter(doc, null);
    apply(next);
    setActiveId(next.chapters.at(-1)?.id ?? activeId);
  };
  const addChild = () => {
    if (!doc || !activeId) return;
    const next = addChapter(doc, activeId);
    apply(next);
    setActiveId(next.chapters.at(-1)?.id ?? activeId);
  };
  const remove = () => {
    if (!doc || !activeId) return;
    if (!window.confirm("删除当前章及其子章？")) return;
    const next = deleteChapter(doc, activeId);
    apply(next);
    setActiveId(next.chapters[0]?.id ?? null);
  };
  const patch = (value: Partial<Omit<ManuscriptChapter, "id">>) => {
    if (!doc || !activeId) return;
    apply(updateChapter(doc, activeId, value));
  };
  const onAddRef = (ref: ManuscriptRef) => {
    if (!doc || !activeId) return;
    apply(addRef(doc, activeId, ref));
  };
  const onRemoveRef = (ref: ManuscriptRef) => {
    if (!doc || !activeId) return;
    apply(removeRef(doc, activeId, ref));
  };
  const onSnapshot = () => {
    if (!doc || !activeId) return;
    apply(snapshotChapter(doc, activeId));
    showToast("已存快照");
  };
  const onRestore = (versionId: string) => {
    if (!doc || !activeId) return;
    apply(restoreChapterVersion(doc, activeId, versionId));
    showToast("已恢复到该快照，恢复前内容已留存");
  };
  const move = (delta: -1 | 1) => {
    if (!doc || !activeId) return;
    apply(moveChapter(doc, activeId, delta));
  };
  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !doc) return;
    const text = await file.text();
    const next = parseManuscriptText(doc.title, text);
    if (next.chapters.length === 0) {
      showToast("导入文件里没有可识别的章节或正文", "error");
      return;
    }
    if (doc.chapters.length > 0 && !window.confirm("导入会替换当前稿本，先导出 Markdown 备份？")) {
      return;
    }
    apply(next);
    setActiveId(next.chapters[0]?.id ?? null);
    setQuery("");
    showToast(`已导入 ${next.chapters.length} 章`);
  };
  const exportMarkdown = () => {
    if (!doc) return;
    const blob = new Blob([manuscriptToMarkdown(doc)], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = manuscriptFileName(doc.title);
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    showToast("已导出 Markdown");
  };

  if (loading) {
    return <p className="py-20 text-center text-sm text-ink-muted">稿本载入中...</p>;
  }

  if (!doc) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-border bg-surface p-6 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-ink-muted" strokeWidth={1.5} />
          <h2 className="mt-3 text-sm font-medium text-ink">为《{project.title}》建立稿本</h2>
          <p className="mt-2 text-xs leading-relaxed text-ink-muted">
            稿本保存章节、正文、批注与版本快照；可以手动映射到 Beat，
            但不会自动生成剧本。
          </p>
          <Button className="mt-4" onClick={create}>
            建立稿本
          </Button>
        </div>
      </div>
    );
  }

  const totalWords = manuscriptTotalWordCount(doc);
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface px-4 py-2">
        <span className="text-2xs text-ink-muted">稿本</span>
        <input
          value={doc.title}
          onChange={(event) => apply({ ...doc, title: event.target.value })}
          aria-label="稿本标题"
          className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1 py-1 text-sm font-medium text-ink outline-none hover:border-border focus:border-border"
        />
        <span className="text-3xs text-ink-muted">
          {doc.chapters.length} 章 · {totalWords} 字
        </span>
        <span
          role="status"
          aria-label="保存状态"
          aria-live="polite"
          className={`text-3xs ${saveFailed ? "text-amber-600" : "text-ink-muted"}`}
        >
          {saveFailed ? "保存失败" : saving ? "自动保存中..." : dirty ? "等待自动保存" : "已保存"}
        </span>
        <button
          type="button"
          onClick={() => importRef.current?.click()}
          aria-label="导入稿本"
          title="导入 Markdown / TXT"
          className="rounded-md p-1.5 text-ink-muted hover:bg-panel hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Upload className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={exportMarkdown}
          aria-label="导出 Markdown"
          title="导出 Markdown"
          className="rounded-md p-1.5 text-ink-muted hover:bg-panel hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Download className="h-3.5 w-3.5" />
        </button>
        <input
          ref={importRef}
          type="file"
          accept=".md,.markdown,.txt,text/markdown,text/plain"
          aria-label="导入稿本文件"
          className="sr-only"
          onChange={handleImport}
        />
        <Button
          size="toolbar"
          icon={<Save className="h-3.5 w-3.5" />}
          onClick={save}
          loading={saving}
          disabled={saving || !dirty}
        >
          {saving ? "保存中..." : "保存"}
        </Button>
      </div>
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <ManuscriptOutline
          items={items}
          selectedId={activeId}
          query={query}
          onQueryChange={setQuery}
          onSelect={setActiveId}
          onAdd={addRoot}
          onAddChild={addChild}
          onMoveUp={() => move(-1)}
          onMoveDown={() => move(1)}
          onDelete={remove}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <ManuscriptEditor
            chapter={chapter}
            totalWords={totalWords}
            dirty={dirty}
            onChangeTitle={(title) => patch({ title })}
            onChangeBody={(body) => patch({ body })}
            onSnapshot={onSnapshot}
            onOpenBeat={() => {
              if (chapter?.beatId) onOpenBeat(chapter.beatId);
            }}
          />
          {issues.length > 0 && (
            <div className="border-t border-border bg-amber-500/[0.06] px-4 py-1.5 text-3xs text-amber-700">
              稿本体检：{issues.slice(0, 3).join("；")}
              {issues.length > 3 ? `；等 ${issues.length} 项` : ""}
            </div>
          )}
        </div>
        <ManuscriptInspector
          chapter={chapter}
          beatOptions={beatOptions}
          refOptions={refOptions}
          onPatch={patch}
          onAddRef={onAddRef}
          onRemoveRef={onRemoveRef}
          onAddNote={(text) => {
            if (!doc || !activeId) return;
            apply(addNote(doc, activeId, text));
          }}
          onToggleNote={(noteId) => {
            if (!doc || !activeId) return;
            apply(toggleNote(doc, activeId, noteId));
          }}
          onRemoveNote={(noteId) => {
            if (!doc || !activeId) return;
            apply(removeNote(doc, activeId, noteId));
          }}
          onSnapshot={onSnapshot}
          onRestoreVersion={onRestore}
          onOpenBeat={() => {
            if (chapter?.beatId) onOpenBeat(chapter.beatId);
          }}
        />
      </div>
    </div>
  );
}
