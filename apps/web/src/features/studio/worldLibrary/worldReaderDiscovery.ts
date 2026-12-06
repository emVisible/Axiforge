import type { WorldMapV2, WorldPinV2, WorldRouteV2 } from "@axiforge/core";

import { pinsInActiveLens } from "./worldMapDraft";

/**
 * 读者侧的可见性与揭示规则（纯函数）。
 *
 * 读者看到的永远只是「当前透镜可见图层里 visibility=reader 的 pin」和「visibility=reader 的路线」：
 * 作者与秘密两档既不画、也不参与揭示——否则点一下公开地点就把暗线上的秘密地点暴露出来。
 */

/** 读者能看到的 pin。 */
export function readerPinsOf(map: WorldMapV2): WorldPinV2[] {
  return pinsInActiveLens(map).filter((pin) => pin.visibility === "reader");
}

/** 读者能走的路线；未标 visibility 的按归一化口径算公开。 */
export function readerRoutesOf(map: WorldMapV2): WorldRouteV2[] {
  return map.routes.filter((route) => route.visibility === undefined || route.visibility === "reader");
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
