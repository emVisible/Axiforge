import { useCallback, useEffect, useState } from "react";

import type { WorldMapV2, WorldSearchHit } from "@axiforge/core";

import { routes } from "@/shared/lib/routes";

/**
 * 地图的「定位到某个地点」：搜索命中与 `?pin=` 分享链接都走这一条路。
 *
 * 命中当前图 → 选中并把视口挪过去（只选中不动视口，在千点地图上等于没选）；
 * 命中别的图 → 带 `?pin=` 跳过去，那边再选中并定位。
 */
export function usePinFocus({
  map,
  mapId,
  worldId,
  searchParams,
  navigate,
  onSelect,
}: {
  map: WorldMapV2 | undefined;
  mapId: string;
  worldId: string;
  searchParams: URLSearchParams;
  navigate: (to: string) => void;
  onSelect: (pinId: string) => void;
}) {
  const [focusPinId, setFocusPinId] = useState<string | null>(null);

  useEffect(() => {
    const pinId = searchParams.get("pin");
    if (!pinId || !map) return;
    if (!map.pins.some((pin) => pin.id === pinId)) return;
    onSelect(pinId);
    setFocusPinId(pinId);
  }, [searchParams, map, onSelect]);

  const pick = useCallback(
    (hit: WorldSearchHit) => {
      if (hit.kind === "map" && hit.mapId) {
        navigate(routes.worldMap(worldId, hit.mapId));
        return;
      }
      if (hit.kind !== "pin" || !hit.mapId || !hit.pinId) return;
      if (hit.mapId === mapId) {
        onSelect(hit.pinId);
        setFocusPinId(hit.pinId);
        return;
      }
      navigate(`${routes.worldMap(worldId, hit.mapId)}?pin=${encodeURIComponent(hit.pinId)}`);
    },
    [mapId, worldId, navigate, onSelect],
  );

  return { focusPinId, pick };
}
