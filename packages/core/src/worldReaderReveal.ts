/**
 * 读者视角的「可见」与「揭示」规则（纯函数）。
 *
 * 这一族原本长在 `features/studio/worldLibrary/worldReaderDiscovery.ts`，只有读者预览在用；
 * 2026-12-12 起播放器也要用（故事里走到哪，世界地图上就点亮哪），而播放器不能反向依赖
 * studio 的 UI 模块——所以规则下沉到 core，studio 那边只留一层重导出。
 *
 * 读者看到的永远只是「当前透镜可见图层里 visibility=reader 的 pin」与「visibility=reader 的路线」：
 * 作者与秘密两档既不画、也不参与揭示——否则点一下公开地点就把暗线上的秘密地点暴露出来。
 */
import type { WorldDocumentV2, WorldMapV2, WorldPinV2, WorldRouteV2 } from "./worldV2";
import type { WorldReaderState } from "./worldReaderState";
import { withKnownPins } from "./worldReaderState";

/** 当前激活透镜里、落在可见图层上的 pin。 */
export function pinsInActiveLens(map: WorldMapV2): WorldPinV2[] {
  const lens = map.lenses.find((item) => item.id === map.activeLensId) ?? map.lenses[0];
  if (!lens) return [...map.pins];
  const visibleLayers = new Set(
    lens.layers.filter((layer) => layer.visible).map((layer) => layer.id),
  );
  return map.pins.filter((pin) => {
    if (pin.lensId && pin.lensId !== lens.id) return false;
    if (pin.layerId && !visibleLayers.has(pin.layerId)) return false;
    return true;
  });
}

/** 读者能看到的 pin。 */
export function readerPinsOf(map: WorldMapV2): WorldPinV2[] {
  return pinsInActiveLens(map).filter((pin) => pin.visibility === "reader");
}

/** 读者能走的路线；未标 visibility 的按归一化口径算公开。 */
export function readerRoutesOf(map: WorldMapV2): WorldRouteV2[] {
  return map.routes.filter(
    (route) => route.visibility === undefined || route.visibility === "reader",
  );
}

/** 发现模式的起点：当前透镜下第一个公开 pin。 */
export function startPinOf(map: WorldMapV2): WorldPinV2 | null {
  return readerPinsOf(map)[0] ?? null;
}

/** 到达 pinId 后应当被揭示的 pin：它自己，加上两端都在读者视野内的路线的对端。 */
export function revealedBy(map: WorldMapV2, pinId: string): string[] {
  const readerIds = new Set(readerPinsOf(map).map((pin) => pin.id));
  const revealed = new Set<string>();
  if (readerIds.has(pinId)) revealed.add(pinId);
  for (const route of readerRoutesOf(map)) {
    if (!readerIds.has(route.fromPinId) || !readerIds.has(route.toPinId)) continue;
    if (route.fromPinId === pinId) revealed.add(route.toPinId);
    if (route.toPinId === pinId) revealed.add(route.fromPinId);
  }
  return [...revealed];
}

/** 在已知集合上叠加一次揭示；入参不被改写，便于比较「有没有新发现」。 */
export function revealPin(
  map: WorldMapV2,
  known: ReadonlySet<string>,
  pinId: string,
): Set<string> {
  const next = new Set(known);
  for (const id of revealedBy(map, pinId)) next.add(id);
  return next;
}

/** 一个 pin 是否就是 `target`：pin id、pin 标签、或它指向的实体 id / 名字。 */
export function pinMatchesTarget(
  world: WorldDocumentV2,
  pin: WorldPinV2,
  target: string,
): boolean {
  const value = target.trim();
  if (!value) return false;
  if (pin.id === value) return true;
  if (pin.label && pin.label === value) return true;
  const entity = world.entities.find((item) => item.id === pin.entityId);
  return entity ? entity.id === value || entity.name === value : false;
}

/**
 * `@map goto/unlock <目标>` 的揭示结果。
 *
 * 不指定地图：目标匹配到哪张图的哪个 pin，就揭示那张图。这与 AXS 的写法一致
 * （`@map goto 旧码头` 里没有地图参数），也避免让作者维护「地图 id」这种内部标识。
 *
 * 没有命中返回原状态（引用相等），调用方据此判断「这条指令在这个世界里没有对应地点」，
 * 不必自己比对深层结构。同一目标命中多个 pin（同名地点）时全部揭示——宁可多亮一个，
 * 也不要在作者以为标了的地方留个黑点。
 */
export function revealByTarget(
  world: WorldDocumentV2,
  state: WorldReaderState,
  target: string,
): { state: WorldReaderState; hits: { mapId: string; pinIds: string[] }[] } {
  let next = state;
  const hits: { mapId: string; pinIds: string[] }[] = [];

  for (const map of world.maps) {
    const matched = readerPinsOf(map).filter((pin) => pinMatchesTarget(world, pin, target));
    if (matched.length === 0) continue;

    const current = new Set(next.known[map.id] ?? []);
    for (const pin of matched) {
      for (const id of revealedBy(map, pin.id)) current.add(id);
    }
    next = withKnownPins(next, map.id, current);
    hits.push({
      mapId: map.id,
      pinIds: [...new Set(matched.flatMap((pin) => revealedBy(map, pin.id)))],
    });
  }

  return hits.length ? { state: next, hits } : { state, hits };
}
