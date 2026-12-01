import { useEffect, useState } from "react";

import type { AxsBeat } from "@axiforge/axs";

/** 当前拍的章节归属；空值表示未分章 */
export default function WriterChapterField({
  beat,
  onChange,
}: {
  beat: AxsBeat;
  onChange: (chapter: string | null) => void;
}) {
  const [value, setValue] = useState(beat.chapter ?? "");

  useEffect(() => {
    setValue(beat.chapter ?? "");
  }, [beat.id, beat.chapter]);

  const apply = () => {
    const next = value.trim();
    if ((beat.chapter ?? "") === next) return;
    onChange(next || null);
  };

  return (
    <section className="rounded-xl border border-border bg-surface p-3 shadow-sm">
      <h3 className="mb-1.5 text-xs font-medium text-ink-muted">章节</h3>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={apply}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            apply();
          }
        }}
        placeholder="未分章（可填第一幕）"
        aria-label="拍章节"
        className="w-full rounded-md border border-border bg-canvas px-2 py-1 text-xs text-ink outline-none placeholder:text-ink-faint"
      />
      <p className="mt-1.5 text-2xs leading-relaxed text-ink-faint">
        章节只用于大纲分组，不进入运行。
      </p>
    </section>
  );
}
