import { Map, Plus, Trash2 } from "lucide-react";
import type { WorldDocument } from "@axiforge/core";
import { PAGE_KIND_LABEL, pageTree } from "./worldDraft";

interface WorldOutlineProps {
  doc: WorldDocument;
  activePageId: string | null;
  onSelect: (pageId: string) => void;
  onCreateRoot: () => void;
  onCreateChild: (pageId: string) => void;
  onDelete: (pageId: string) => void;
}

export default function WorldOutline({
  doc,
  activePageId,
  onSelect,
  onCreateRoot,
  onCreateChild,
  onDelete,
}: WorldOutlineProps) {
  const tree = pageTree(doc);
  return (
    <aside className="flex w-48 shrink-0 flex-col rounded-xl border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border/60 px-3 py-2">
        <h2 className="flex items-center gap-1.5 text-2xs font-medium text-ink">
          <Map className="h-3.5 w-3.5" />
          地图页
        </h2>
        <button
          type="button"
          aria-label="新建地图页"
          title="新建地图页"
          onClick={onCreateRoot}
          className="text-ink-muted hover:text-accent"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {tree.length === 0 ? (
          <p className="px-2 py-6 text-center text-3xs leading-relaxed text-ink-muted">
            还没有地图页。
            <br />
            点上方 + 创建第一张。
          </p>
        ) : (
          tree.map(({ page, depth }) => {
            const active = page.id === activePageId;
            return (
              <div
                key={page.id}
                className={`group flex items-center gap-1 rounded-lg pr-1 ${
                  active ? "bg-accent/10" : "hover:bg-ink/[0.03]"
                }`}
                style={{ paddingLeft: 6 + depth * 12 }}
              >
                <button
                  type="button"
                  onClick={() => onSelect(page.id)}
                  className={`min-w-0 flex-1 truncate py-1.5 text-left text-xs ${
                    active ? "text-accent" : "text-ink"
                  }`}
                  title={`${PAGE_KIND_LABEL[page.kind]} · ${page.name}`}
                >
                  {page.name}
                </button>
                <button
                  type="button"
                  aria-label={`在 ${page.name} 下新建页`}
                  title="新建子页"
                  onClick={() => onCreateChild(page.id)}
                  className="text-ink-muted/40 opacity-0 hover:text-accent group-hover:opacity-100"
                >
                  <Plus className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label={`删除地图页 ${page.name}`}
                  title="删除页"
                  onClick={() => onDelete(page.id)}
                  className="text-ink-muted/40 opacity-0 hover:text-rose-300 group-hover:opacity-100"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            );
          })
        )}
      </div>
      <div className="border-t border-border/60 px-3 py-2 text-3xs text-ink-muted">
        {doc.pages.length} 页 · {doc.places.length} 地点
      </div>
    </aside>
  );
}
