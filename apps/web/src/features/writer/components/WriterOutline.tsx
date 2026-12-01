import { useMemo } from "react";
import { ArrowDown, ArrowUp, Search } from "lucide-react";

import type { AxsBeat } from "@axiforge/axs";
import { Button } from "@/shared/components/ui";

import { beatMatchesQuery, groupBeatsByChapter } from "../lib/outline";

/** 桥段大纲：搜索、章节分组、跳转、整拍上下移动 */
export default function WriterOutline({
  beats,
  activeBeat,
  query,
  onQueryChange,
  onJump,
  onMove,
  onOpenInFlow,
}: {
  beats: AxsBeat[];
  activeBeat: AxsBeat | undefined;
  query: string;
  onQueryChange: (value: string) => void;
  onJump: (beat: AxsBeat) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onOpenInFlow?: (id: string) => void;
}) {
  const visible = useMemo(
    () => beats.filter((beat) => beatMatchesQuery(beat, query)),
    [beats, query],
  );
  const groups = useMemo(() => groupBeatsByChapter(visible), [visible]);
  const hasChapters = useMemo(() => beats.some((beat) => Boolean(beat.chapter)), [beats]);

  return (
    <section className="rounded-xl border border-border bg-surface p-3 shadow-sm">
      <h3 className="mb-2 text-xs font-medium text-ink-muted">桥段</h3>
      <label className="mb-2 flex items-center gap-1.5 rounded-lg border border-border bg-canvas px-2 py-1">
        <Search className="h-3 w-3 shrink-0 text-ink-faint" />
        <input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="搜索拍…"
          aria-label="搜索拍"
          className="w-full bg-transparent text-2xs text-ink outline-none placeholder:text-ink-faint"
        />
      </label>

      {groups.map((group) => (
        <div key={group.chapter ?? "__unchaptered"}>
          {hasChapters && (
            <p className="px-1 pt-1 pb-0.5 text-3xs font-medium uppercase tracking-wider text-ink-faint">
              {group.chapter ?? "未分章"}
            </p>
          )}
          <ul className="space-y-1">
            {group.beats.map((beat) => {
              const index = beats.findIndex((item) => item.id === beat.id);
              return (
                <li key={beat.id} className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onJump(beat)}
                    className={`min-w-0 flex-1 truncate rounded px-1.5 py-0.5 text-left text-xs ${
                      activeBeat?.id === beat.id
                        ? "bg-brand/10 font-medium text-brand"
                        : "text-ink-muted hover:bg-canvas"
                    }`}
                    title={`L${beat.line} ${beat.title}`}
                  >
                    L{beat.line} {beat.title}
                  </button>
                  <button
                    type="button"
                    disabled={index <= 0}
                    onClick={() => onMove(index, -1)}
                    aria-label={`上移 ${beat.title}`}
                    className="flex h-5 w-5 items-center justify-center rounded text-ink-faint hover:bg-canvas hover:text-ink disabled:opacity-30"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={index < 0 || index >= beats.length - 1}
                    onClick={() => onMove(index, 1)}
                    aria-label={`下移 ${beat.title}`}
                    className="flex h-5 w-5 items-center justify-center rounded text-ink-faint hover:bg-canvas hover:text-ink disabled:opacity-30"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      {visible.length === 0 && (
        <p className="px-1 py-2 text-2xs text-ink-faint">没有匹配的拍</p>
      )}
      {onOpenInFlow && activeBeat && (
        <Button
          size="sm"
          variant="ghost"
          className="mt-2 w-full text-xs"
          onClick={() => onOpenInFlow(activeBeat.id)}
        >
          在画布中定位
        </Button>
      )}
    </section>
  );
}
