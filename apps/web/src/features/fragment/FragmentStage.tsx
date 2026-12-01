import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import type { FragmentEvent } from "@axiforge/core";

type LineEvent = Extract<FragmentEvent, { type: "line" }>;
type ChoiceEvent = Extract<FragmentEvent, { type: "choice" }>;

interface FragmentStageProps {
  mode: "stage" | "overlay";
  line: LineEvent | null;
  choice: ChoiceEvent | null;
  background?: string | null;
  portrait?: string | null;
  onAdvance?: () => void;
  onChoose?: (index: number) => void;
  footer?: ReactNode;
  className?: string;
  minHeightClass?: string;
}

export default function FragmentStage({
  mode,
  line,
  choice,
  background,
  portrait,
  onAdvance,
  onChoose,
  footer,
  className = "",
  minHeightClass = "min-h-[420px]",
}: FragmentStageProps) {
  const [backgroundFailed, setBackgroundFailed] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);

  useEffect(() => setBackgroundFailed(false), [background]);
  useEffect(() => setPortraitFailed(false), [portrait]);

  return (
    <section
      className={`relative overflow-hidden rounded-2xl border border-border ${
        mode === "stage" ? "bg-black" : "bg-black/20"
      } ${minHeightClass} ${className}`}
    >
      {mode === "stage" && background && !backgroundFailed && (
        <img
          src={background}
          alt=""
          onError={() => setBackgroundFailed(true)}
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
      )}
      {mode === "stage" && backgroundFailed && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="rounded-lg border border-border bg-panel/95 px-4 py-3 text-center">
            <p className="text-xs text-ink">背景缺失</p>
            <p className="mt-1 max-w-xs truncate text-3xs text-ink-muted">{background}</p>
          </div>
        </div>
      )}
      {mode === "stage" && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
      )}
      {mode === "stage" && portrait && !portraitFailed && (
        <img
          src={portrait}
          alt=""
          onError={() => setPortraitFailed(true)}
          className="pointer-events-none absolute bottom-20 right-8 hidden max-h-[320px] max-w-[45%] object-contain object-bottom opacity-90 sm:block"
        />
      )}
      <div className={`relative flex ${minHeightClass} flex-col justify-end p-5`}>
        <div className="max-w-2xl rounded-xl border border-white/10 bg-black/70 p-4 backdrop-blur-sm">
          {line && (
            <>
              <p className="text-3xs text-white/50">{line.speaker ?? "旁白"}</p>
              <p className="mt-1 text-sm leading-relaxed text-white/85">{line.text}</p>
            </>
          )}
          {choice && (
            <div className="mt-3 flex flex-wrap gap-2">
              {choice.options.map((option) =>
                onChoose ? (
                  <button
                    key={option.index}
                    type="button"
                    disabled={option.disabled}
                    onClick={() => onChoose(option.index)}
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/75 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40"
                  >
                    {option.label}
                  </button>
                ) : (
                  <span
                    key={option.index}
                    className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-white/60"
                  >
                    {option.label}
                  </span>
                ),
              )}
            </div>
          )}
          {line && !choice && onAdvance && (
            <button
              type="button"
              onClick={onAdvance}
              className="mt-3 flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/70 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              继续 <ArrowRight className="h-3 w-3" />
            </button>
          )}
          {line && !choice && !onAdvance && (
            <p className="mt-3 text-3xs text-white/40">等待宿主推进</p>
          )}
          {footer}
        </div>
      </div>
    </section>
  );
}
