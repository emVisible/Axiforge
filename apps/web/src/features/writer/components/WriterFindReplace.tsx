import { useMemo, useState } from "react";

import { findMatches, replaceAll } from "../lib/findReplace";

/** 当前工程内查找替换：不改变 AXS 语义，只做文本替换 */
export default function WriterFindReplace({
  source,
  onChange,
  onJump,
  onClose,
}: {
  source: string;
  onChange: (next: string) => void;
  onJump: (line: number) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [replacement, setReplacement] = useState("");
  const [cursor, setCursor] = useState(0);
  const matches = useMemo(() => findMatches(source, query), [source, query]);

  const next = () => {
    if (!matches.length) return;
    const match = matches[cursor % matches.length]!;
    onJump(match.line);
    setCursor((value) => (value + 1) % matches.length);
  };

  const replaceCurrent = () => {
    const match = matches[cursor % matches.length];
    if (!match) return;
    onChange(
      source.slice(0, match.index) +
        replacement +
        source.slice(match.index + query.length),
    );
  };

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 shadow-sm">
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setCursor(0);
        }}
        placeholder="查找…"
        aria-label="查找内容"
        className="w-40 rounded-lg border border-border bg-canvas px-2 py-1 text-xs text-ink outline-none placeholder:text-ink-faint"
      />
      <span className="min-w-10 text-2xs text-ink-faint">
        {query ? `${matches.length} 处` : "输入关键词"}
      </span>
      <input
        value={replacement}
        onChange={(e) => setReplacement(e.target.value)}
        placeholder="替换为…"
        aria-label="替换内容"
        className="w-40 rounded-lg border border-border bg-canvas px-2 py-1 text-xs text-ink outline-none placeholder:text-ink-faint"
      />
      <button
        type="button"
        onClick={next}
        disabled={!matches.length}
        className="rounded-lg border border-border px-2 py-1 text-2xs text-ink-muted hover:border-brand/40 hover:text-brand disabled:opacity-50"
      >
        下一个
      </button>
      <button
        type="button"
        onClick={replaceCurrent}
        disabled={!matches.length || !query}
        className="rounded-lg border border-border px-2 py-1 text-2xs text-ink-muted hover:border-brand/40 hover:text-brand disabled:opacity-50"
      >
        替换
      </button>
      <button
        type="button"
        onClick={() => onChange(replaceAll(source, query, replacement))}
        disabled={!matches.length || !query}
        className="rounded-lg border border-border px-2 py-1 text-2xs text-ink-muted hover:border-brand/40 hover:text-brand disabled:opacity-50"
      >
        全部替换
      </button>
      <button
        type="button"
        onClick={onClose}
        className="ml-auto rounded-lg px-2 py-1 text-2xs text-ink-faint hover:text-ink"
      >
        关闭
      </button>
    </div>
  );
}
