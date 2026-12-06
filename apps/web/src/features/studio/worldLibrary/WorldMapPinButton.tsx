import type { PointerEvent } from "react";
import type { WorldPinV2 } from "@axiforge/core";

/** 画布上的一个 pin：圆点 + 可选标签。标签在超出预算时由调用方关掉。 */
export default function WorldMapPinButton({
  pin,
  name,
  selected,
  connecting,
  starting,
  showLabel,
  readOnly,
  zoom,
  onActivate,
  onGrab,
}: {
  pin: WorldPinV2;
  name: string;
  selected: boolean;
  connecting: boolean;
  starting: boolean;
  showLabel: boolean;
  readOnly: boolean;
  zoom: number;
  onActivate: () => void;
  onGrab: (event: PointerEvent<HTMLButtonElement>) => void;
}) {
  const secret = pin.visibility === "secret";
  return (
    <button
      type="button"
      aria-label={`地点 ${name}`}
      title={readOnly && pin.opensMapId ? "打开子地图" : undefined}
      // 反向缩放：底图跟着视口放大，pin 与标签保持屏幕上的固定大小。
      style={{
        left: `${pin.x * 100}%`,
        top: `${pin.y * 100}%`,
        transform: `translate(-50%, -50%) scale(${1 / zoom})`,
      }}
      className="absolute rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      onClick={(event) => {
        event.stopPropagation();
        onActivate();
      }}
      onPointerDown={(event) => {
        if (readOnly) return;
        event.stopPropagation();
        onGrab(event);
      }}
    >
      {starting && (
        <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-brand px-1.5 py-0.5 text-3xs text-on-brand">
          从这里开始
        </span>
      )}
      <span
        className={[
          "grid h-3.5 w-3.5 place-items-center rounded-full border-2 text-3xs shadow-sm",
          secret
            ? "border-dashed border-ink-muted bg-transparent"
            : selected ? "border-surface bg-brand" : "border-surface bg-ink",
          selected ? "ring-4 ring-brand/20" : "",
          connecting ? "ring-4 ring-brand/30" : "",
        ].join(" ")}
      />
      {showLabel && (
        <span
          className={[
            "absolute left-1/2 top-4 -translate-x-1/2 whitespace-nowrap rounded border px-1.5 py-0.5 text-2xs",
            secret
              ? "border-dashed border-border bg-surface/90 text-ink-muted"
              : "border-border bg-surface/90 text-ink",
          ].join(" ")}
        >
          {name}
        </span>
      )}
    </button>
  );
}
