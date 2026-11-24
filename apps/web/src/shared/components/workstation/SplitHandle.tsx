import { useCallback, useRef } from "react";
import { cn } from "@/shared/components/ui";

interface SplitHandleProps {
  axis: "x" | "y";
  onDrag: (delta: number) => void;
  onReset?: () => void;
  className?: string;
}

/** Thin drag rail between panels; double-click resets. */
export default function SplitHandle({
  axis,
  onDrag,
  onReset,
  className,
}: SplitHandleProps) {
  const last = useRef(0);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      const target = e.currentTarget;
      target.setPointerCapture(e.pointerId);
      last.current = axis === "x" ? e.clientX : e.clientY;

      const onMove = (ev: PointerEvent) => {
        const pos = axis === "x" ? ev.clientX : ev.clientY;
        const delta = pos - last.current;
        last.current = pos;
        if (delta !== 0) onDrag(delta);
      };
      const onUp = () => {
        target.releasePointerCapture(e.pointerId);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [axis, onDrag],
  );

  return (
    <div
      role="separator"
      aria-orientation={axis === "x" ? "vertical" : "horizontal"}
      onPointerDown={onPointerDown}
      onDoubleClick={() => onReset?.()}
      className={cn(
        /*
         * 原来只有 4px 纯色条，实机使用中根本看不出它能拖——「没有任何地方可以调整大小」
         * 就是它的症状。加宽 + 常驻把手 + hover 变色：可拖的东西必须看起来可拖。
         */
        "group relative flex shrink-0 items-center justify-center bg-border transition-colors hover:bg-accent-soft/60 active:bg-accent-soft",
        axis === "x"
          ? "w-1.5 cursor-col-resize self-stretch"
          : "h-1.5 w-full cursor-row-resize",
        className,
      )}
      title="拖动调整 · 双击复位"
    >
      <span
        aria-hidden
        className={cn(
          "rounded-full bg-ink-faint/50 transition-colors group-hover:bg-ink-muted",
          axis === "x" ? "h-6 w-0.5" : "h-0.5 w-6",
        )}
      />
    </div>
  );
}
