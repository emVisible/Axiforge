import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { manuscriptWordCount, type ManuscriptChapter } from "@axiforge/core";

interface ManuscriptOutlineProps {
  items: readonly { chapter: ManuscriptChapter; depth: number }[];
  selectedId: string | null;
  query: string;
  onQueryChange: (query: string) => void;
  onSelect: (chapterId: string) => void;
  onAdd: () => void;
  onAddChild: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
}

export default function ManuscriptOutline({
  items,
  selectedId,
  query,
  onQueryChange,
  onSelect,
  onAdd,
  onAddChild,
  onMoveUp,
  onMoveDown,
  onDelete,
}: ManuscriptOutlineProps) {
  const selected = items.find((item) => item.chapter.id === selectedId)?.chapter;
  return (
    <aside className="flex w-56 shrink-0 flex-col border-r border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <span className="text-2xs font-medium text-ink">
          章节{query.trim() ? ` · ${items.length}` : ""}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onAdd}
            aria-label="添加章节"
            title="添加章节"
            className="rounded-md p-1 text-ink-muted hover:bg-panel hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onAddChild}
            disabled={!selected}
            aria-label="添加子章"
            title="在当前章下添加子章"
            className="rounded-md p-1 text-ink-muted hover:bg-panel hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40"
          >
            <Plus className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={onMoveUp}
            disabled={!selected}
            aria-label="上移章节"
            title="上移章节"
            className="rounded-md p-1 text-ink-muted hover:bg-panel hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={!selected}
            aria-label="下移章节"
            title="下移章节"
            className="rounded-md p-1 text-ink-muted hover:bg-panel hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={!selected}
            aria-label="删除章节"
            title="删除当前章及其子章"
            className="rounded-md p-1 text-ink-muted hover:bg-panel hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div className="border-b border-border p-2">
        <input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="搜索标题或正文…"
          aria-label="搜索稿本"
          className="w-full rounded-md border border-border bg-canvas px-2 py-1 text-3xs text-ink outline-none focus:border-border-strong"
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {items.length === 0 ? (
          <p className="px-2 py-6 text-2xs text-ink-muted">
            {query.trim() ? "没有匹配章节。" : "还没有章节。"}
          </p>
        ) : (
          <div className="space-y-0.5">
            {items.map(({ chapter, depth }) => (
              <button
                key={chapter.id}
                type="button"
                onClick={() => onSelect(chapter.id)}
                style={{ paddingLeft: 8 + depth * 14 }}
                className={`flex w-full items-center justify-between gap-2 rounded-md py-1.5 pr-2 text-left text-xs ${
                  chapter.id === selectedId
                    ? "bg-brand/10 text-brand"
                    : "text-ink-muted hover:bg-panel hover:text-ink"
                }`}
              >
                <span className="truncate">{chapter.title || "未命名章节"}</span>
                <span className="shrink-0 text-3xs text-ink-faint">
                  {manuscriptWordCount(chapter.body)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
