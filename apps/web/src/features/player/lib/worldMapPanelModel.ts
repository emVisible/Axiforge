import type {
  WorldDocumentV2,
  WorldMapV2,
  WorldPinV2,
  WorldReaderState,
  WorldRouteV2,
} from "@axiforge/core";
import { readerPinsOf, readerRoutesOf } from "@axiforge/core";

/**
 * 阅读器地图面板的取数（纯函数，组件只负责画）。
 *
 * 三件事各有一个坑：
 * - 选哪张图：`@map open <目标>` 可能给的是地图 id、也可能是作者写的标题；
 *   都没命中时落在「已经有点亮的那张」，而不是永远第一张——读者刚走过的地方才该是默认视野。
 * - 哪些点能看：**只返回已发现的**；未发现的既不画也不给名字。
 * - 哪些线能画：两端都已知才画，否则一条线会把没去过的地点标出来。
 */
export function pickReaderMap(
  world: WorldDocumentV2,
  readerState: WorldReaderState,
  focusMapId: string | null | undefined,
): WorldMapV2 | null {
  if (focusMapId) {
    const hit = world.maps.find(
      (map) => map.id === focusMapId || map.title === focusMapId,
    );
    if (hit) return hit;
  }
  return (
    world.maps.find((map) => (readerState.known[map.id]?.length ?? 0) > 0) ??
    world.maps[0] ??
    null
  );
}

export function knownPinsOf(
  map: WorldMapV2,
  readerState: WorldReaderState,
): WorldPinV2[] {
  const known = new Set(readerState.known[map.id] ?? []);
  return readerPinsOf(map).filter((pin) => known.has(pin.id));
}

export function knownRoutesOf(
  map: WorldMapV2,
  pins: readonly WorldPinV2[],
): WorldRouteV2[] {
  const visible = new Set(pins.map((pin) => pin.id));
  return readerRoutesOf(map).filter(
    (route) => visible.has(route.fromPinId) && visible.has(route.toPinId),
  );
}
