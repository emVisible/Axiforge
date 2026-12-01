import type { WorldDocument, WorldPage, WorldPlace } from "./world";

export type MapAction = "open" | "close" | "goto" | "unlock";

export interface MapInstruction {
  op: "map";
  action: MapAction;
  /** page/place id，或作者写的显示名；运行时按 id 优先、名字兜底解析 */
  target?: string | null;
}

export interface MapRuntimeState {
  currentPlaceId: string | null;
  /** 地图覆盖层当前页；只有编辑器/阅读器视图使用 */
  pageId: string | null;
  unlockedPlaceIds: string[];
  knownRouteIds: string[];
}

export function initialMapState(world: WorldDocument | null | undefined): MapRuntimeState {
  return {
    currentPlaceId: null,
    pageId: world?.pages[0]?.id ?? null,
    unlockedPlaceIds: [],
    knownRouteIds: world?.routes.map((route) => route.id) ?? [],
  };
}

export function cloneMapState(state: MapRuntimeState): MapRuntimeState {
  return {
    ...state,
    unlockedPlaceIds: [...state.unlockedPlaceIds],
    knownRouteIds: [...state.knownRouteIds],
  };
}

export function normalizeMapState(
  raw: unknown,
  world: WorldDocument | null | undefined,
): MapRuntimeState {
  const fallback = initialMapState(world);
  if (!raw || typeof raw !== "object") return fallback;
  const state = raw as Partial<MapRuntimeState>;
  return {
    currentPlaceId: typeof state.currentPlaceId === "string" ? state.currentPlaceId : null,
    pageId: typeof state.pageId === "string" ? state.pageId : fallback.pageId,
    unlockedPlaceIds: Array.isArray(state.unlockedPlaceIds)
      ? state.unlockedPlaceIds.filter((id): id is string => typeof id === "string")
      : [],
    knownRouteIds: Array.isArray(state.knownRouteIds)
      ? state.knownRouteIds.filter((id): id is string => typeof id === "string")
      : fallback.knownRouteIds,
  };
}

export function findMapPage(
  world: WorldDocument | null | undefined,
  ref: string | null | undefined,
): WorldPage | null {
  if (!world || !ref) return null;
  return world.pages.find((page) => page.id === ref || page.name === ref) ?? null;
}

export function findMapPlace(
  world: WorldDocument | null | undefined,
  ref: string | null | undefined,
): WorldPlace | null {
  if (!world || !ref) return null;
  return world.places.find((place) => place.id === ref || place.name === ref) ?? null;
}

export function applyMapInstruction(
  state: MapRuntimeState,
  world: WorldDocument | null | undefined,
  action: MapAction,
  target: string | null | undefined,
): MapRuntimeState {
  if (!world) return state;
  const next = cloneMapState(state);
  if (action === "open") {
    const page = findMapPage(world, target) ??
      world.pages.find((item) => item.id === state.pageId) ??
      world.pages[0];
    if (page) next.pageId = page.id;
    return next;
  }
  if (action === "close") return next;
  if (action === "unlock") {
    const place = findMapPlace(world, target);
    if (place && !next.unlockedPlaceIds.includes(place.id)) {
      next.unlockedPlaceIds.push(place.id);
    }
    return next;
  }
  const place = findMapPlace(world, target);
  if (!place) return next;
  next.currentPlaceId = place.id;
  next.pageId = place.pageId;
  if (!next.unlockedPlaceIds.includes(place.id)) next.unlockedPlaceIds.push(place.id);
  return next;
}
