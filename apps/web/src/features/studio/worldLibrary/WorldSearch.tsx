import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Search } from "lucide-react";

import {
  searchWorld,
  type WorldDocumentV2,
  type WorldSearchHit,
} from "@axiforge/core";

import { Button, Input } from "@/shared/components/ui";

const KIND_LABELS: Record<WorldSearchHit["kind"], string> = {
  entity: "词条",
  pin: "地点",
  map: "地图",
  lens: "透镜",
};

/**
 * 世界内搜索（⌘K / Ctrl+K）：地点、词条、地图、透镜一处找完。
 *
 * 命中直接给界面可执行的动作——地点带 `mapId`/`pinId`，界面据此跳到那张图并选中它
 * （跨图跳转走 `?pin=` 链接，顺带可分享）。
 */
export default function WorldSearch({
  world,
  onPick,
}: {
  world: WorldDocumentV2;
  onPick: (hit: WorldSearchHit) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const hits = useMemo(
    () => (open ? searchWorld(world, query, { limit: 20 }) : []),
    [open, world, query],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
        return;
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  return (
    <>
      <Button
        size="toolbar"
        variant="ghost"
        icon={<Search className="h-3.5 w-3.5" strokeWidth={1.75} />}
        onClick={() => setOpen(true)}
        title="搜索（⌘K）"
      >
        搜索
      </Button>
      {open && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-[12vh]"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="世界搜索"
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-surface shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="border-b border-border p-3">
              <Input
                label="搜索"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜地点、词条、地图、透镜…"
                autoFocus
              />
            </div>
            <ul className="max-h-80 overflow-y-auto">
              {hits.length === 0 ? (
                <li className="px-4 py-6 text-center text-sm text-ink-muted">
                  {query.trim() ? "没有找到匹配的内容" : "输入关键词：地点、词条、地图、透镜"}
                </li>
              ) : (
                hits.map((hit) => (
                  <li key={`${hit.kind}:${hit.id}`}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-panel"
                      onClick={() => {
                        onPick(hit);
                        setOpen(false);
                      }}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="shrink-0 rounded border border-border px-1.5 py-0.5 text-2xs text-ink-faint">
                          {KIND_LABELS[hit.kind]}
                        </span>
                        <span className="truncate text-sm text-ink">{hit.title}</span>
                      </span>
                      <span className="shrink-0 truncate text-2xs text-ink-faint">
                        {hit.subtitle}
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
