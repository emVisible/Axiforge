/**
 * 公开视图（V23 的地基，ADR-032 §4 第 4 条）：
 *
 * 公开世界页 / 公开导出**只发读者可见的内容**。秘密与作者视角的 pin、路线，
 * 以及只挂在秘密 pin 上的实体，在导出这一刻就被剥掉——不是发给读者再用 CSS 藏起来。
 *
 * 规则只有三条，但每一条都要在「不能留下悬空引用」的前提下做：
 * 1. pin：只留 `visibility === "reader"`；
 * 2. route：只留 reader 档（缺省也算 reader），且两端 pin 都还在（跨图路线还要看目标图）；
 * 3. entity：被删掉的 pin 引用、且没有任何 reader pin 引用的实体一并删；其余实体
 *    （纯词条、没上过图的）保留。删完把别的实体 `refs.regions` 里指向它的 id 摘掉，
 *    否则校验会给出一串「引用不存在的区域」warning。
 */
import type { WorldDocumentV2, WorldMapV2, WorldPinV2, WorldRouteV2 } from "./worldV2";

export interface WorldV2PublicResult {
  readonly world: WorldDocumentV2;
  readonly removedPins: number;
  readonly removedRoutes: number;
  readonly removedEntities: number;
}

function isReaderVisible(visibility: WorldPinV2["visibility"] | undefined): boolean {
  return visibility === undefined || visibility === "reader";
}

export function toPublicWorld(world: WorldDocumentV2): WorldV2PublicResult {
  const keptPins = new Map<string, Set<string>>();
  let removedPins = 0;
  for (const map of world.maps) {
    const keep = new Set<string>();
    for (const pin of map.pins) {
      if (pin.visibility === "reader") keep.add(pin.id);
      else removedPins += 1;
    }
    keptPins.set(map.id, keep);
  }

  let removedRoutes = 0;
  const maps: WorldMapV2[] = world.maps.map((map) => {
    const keep = keptPins.get(map.id)!;
    const pins = map.pins.filter((pin) => keep.has(pin.id));
    const routes = map.routes.filter((route: WorldRouteV2) => {
      if (!isReaderVisible(route.visibility)) return false;
      if (!keep.has(route.fromPinId)) return false;
      const target = keptPins.get(route.toMapId ?? map.id);
      return Boolean(target?.has(route.toPinId));
    });
    removedRoutes += map.routes.length - routes.length;
    return { ...map, pins, routes };
  });

  const readerEntityIds = new Set<string>();
  const hiddenPinEntityIds = new Set<string>();
  for (const map of world.maps) {
    const keep = keptPins.get(map.id)!;
    for (const pin of map.pins) {
      if (keep.has(pin.id)) readerEntityIds.add(pin.entityId);
      else hiddenPinEntityIds.add(pin.entityId);
    }
  }
  const secretOnly = new Set(
    [...hiddenPinEntityIds].filter((id) => !readerEntityIds.has(id)),
  );
  const entities = world.entities
    .filter((entity) => !secretOnly.has(entity.id))
    .map((entity) =>
      entity.refs?.regions?.some((id) => secretOnly.has(id))
        ? {
            ...entity,
            refs: {
              ...entity.refs,
              regions: entity.refs.regions?.filter((id) => !secretOnly.has(id)),
            },
          }
        : entity,
    );

  return {
    world: { ...world, access: "public", maps, entities },
    removedPins,
    removedRoutes,
    removedEntities: world.entities.length - entities.length,
  };
}
