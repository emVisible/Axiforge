import { useEffect } from "react";

import type { WorldMapV2 } from "@axiforge/core";

import { focusPoint, type MapViewport } from "./worldMapViewport";

/** 定位到地点时的最小缩放：太近会失去上下文，太远看不出是哪。 */
const FOCUS_ZOOM = 1.5;

/**
 * 把某个地点挪到视口中心（搜索命中、`?pin=` 分享链接）。
 * 千点地图上「选中但看不见」等于没选，所以定位要真的动视口。
 */
export function useFocusPin({
  map,
  focusPinId,
  baseWidth,
  baseHeight,
  setViewport,
}: {
  map: WorldMapV2;
  focusPinId: string | null;
  baseWidth: number;
  baseHeight: number;
  setViewport: (updater: (current: MapViewport) => MapViewport) => void;
}) {
  useEffect(() => {
    if (!focusPinId) return;
    const pin = map.pins.find((item) => item.id === focusPinId);
    if (!pin || baseWidth <= 0 || baseHeight <= 0) return;
    setViewport((current) =>
      focusPoint(
        { x: pin.x, y: pin.y },
        Math.max(current.zoom, FOCUS_ZOOM),
        baseWidth,
        baseHeight,
      ),
    );
  }, [focusPinId, map, baseWidth, baseHeight, setViewport]);
}
