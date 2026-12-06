import { Maximize2, ZoomIn, ZoomOut } from "lucide-react";

/** 画布右下角的缩放控件：滚轮与键盘之外的可发现入口。 */
export default function WorldMapZoomControls({
  zoom,
  onZoomIn,
  onZoomOut,
  onFit,
}: {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
}) {
  const button = "grid h-7 w-7 place-items-center rounded text-ink-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40";
  return (
    <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-lg border border-border bg-surface/90 p-1 shadow-sm">
      <button type="button" aria-label="缩小" className={button} onClick={onZoomOut}>
        <ZoomOut className="h-3.5 w-3.5" strokeWidth={1.75} />
      </button>
      <span className="min-w-[3rem] text-center text-2xs text-ink-muted">{Math.round(zoom * 100)}%</span>
      <button type="button" aria-label="放大" className={button} onClick={onZoomIn}>
        <ZoomIn className="h-3.5 w-3.5" strokeWidth={1.75} />
      </button>
      <button type="button" aria-label="适配画布" className={button} onClick={onFit}>
        <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.75} />
      </button>
    </div>
  );
}
