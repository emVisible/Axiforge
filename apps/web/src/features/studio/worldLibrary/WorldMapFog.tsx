import { useId } from "react";

import type { WorldPinV2, WorldRouteV2 } from "@axiforge/core";

/**
 * 迷雾层：整张图盖住，只在已发现地点周围与已知路线走廊上开洞。
 *
 * 未发现的地点**不画任何标记**——画一个「?」在真实坐标上等于把暗处泄露给读者；
 * 迷雾负责「这里还不知道有什么」，洞负责「这里已经走过」。
 */
export default function WorldMapFog({
  width,
  height,
  pins,
  routes,
  pinById,
}: {
  width: number;
  height: number;
  pins: readonly WorldPinV2[];
  routes: readonly WorldRouteV2[];
  /** 路线端点要按 id 查；裁剪后 pins 里可能没有视口外的那些。 */
  pinById?: ReadonlyMap<string, WorldPinV2>;
}) {
  const maskId = `world-map-fog-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  if (width <= 0 || height <= 0) return null;
  const radius = Math.round(Math.min(120, Math.max(44, Math.min(width, height) * 0.16)));
  const byId = pinById ?? new Map(pins.map((pin) => [pin.id, pin]));
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <pattern id={`${maskId}-dots`} width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="var(--ax-ink-faint)" opacity="0.35" />
        </pattern>
        <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={width} height={height}>
          <rect width={width} height={height} fill="white" />
          {pins.map((pin) => (
            <circle key={pin.id} cx={pin.x * width} cy={pin.y * height} r={radius} fill="black" />
          ))}
          {routes.map((route) => {
            const from = byId.get(route.fromPinId);
            const to = byId.get(route.toPinId);
            if (!from || !to) return null;
            return (
              <line
                key={route.id}
                x1={from.x * width}
                y1={from.y * height}
                x2={to.x * width}
                y2={to.y * height}
                stroke="black"
                strokeWidth={radius}
                strokeLinecap="round"
              />
            );
          })}
        </mask>
      </defs>
      <rect width={width} height={height} fill="var(--ax-panel)" mask={`url(#${maskId})`} />
      <rect width={width} height={height} fill={`url(#${maskId}-dots)`} mask={`url(#${maskId})`} />
    </svg>
  );
}
