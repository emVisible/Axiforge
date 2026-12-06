import {
  defaultWorldLens,
  type WorldDocumentV2,
  type WorldEntityV2,
  type WorldLensKind,
  type WorldMapScale,
  type WorldMapV2,
  type WorldPinV2,
  type WorldVisibility,
} from "@axiforge/core";
import { WORLD_MAP_SCALE_LABELS, createWorldLens } from "./worldDefaults";

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function replaceMap(
  world: WorldDocumentV2,
  mapId: string,
  update: (map: WorldMapV2) => WorldMapV2,
): WorldDocumentV2 {
  return {
    ...world,
    maps: world.maps.map((map) => map.id === mapId ? update(map) : map),
  };
}

export function findMap(world: WorldDocumentV2, mapId: string): WorldMapV2 | undefined {
  return world.maps.find((map) => map.id === mapId);
}

/** 从根图到当前图的父链；断链或环只返回到能确认的最后一层。 */
export function mapTrail(world: WorldDocumentV2, mapId: string): WorldMapV2[] {
  const trail: WorldMapV2[] = [];
  const seen = new Set<string>();
  let current = findMap(world, mapId);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    trail.unshift(current);
    current = current.parentMapId ? findMap(world, current.parentMapId) : undefined;
  }
  return trail;
}

export function nextPlaceName(world: WorldDocumentV2): string {
  return `地点 ${world.entities.filter((entity) => entity.kind === "place").length + 1}`;
}

export interface NewMapInput {
  readonly mapId: string;
  readonly title: string;
  readonly scale: WorldMapScale;
  readonly parentMapId?: string | null;
}

/** 新建一张空白地图；id 撞车或父图不存在时不落库。 */
export function addMapToWorld(
  world: WorldDocumentV2,
  input: NewMapInput,
): { world: WorldDocumentV2; mapId: string } | null {
  if (world.maps.some((map) => map.id === input.mapId)) return null;
  const parentMapId = input.parentMapId ?? null;
  if (parentMapId && !findMap(world, parentMapId)) return null;
  const lens = defaultWorldLens();
  const map: WorldMapV2 = {
    id: input.mapId,
    title: input.title.trim() || `${WORLD_MAP_SCALE_LABELS[input.scale]}图`,
    scale: input.scale,
    parentMapId,
    variantOf: null,
    image: null,
    source: "blank",
    defaultZoom: 1,
    lenses: [lens],
    activeLensId: lens.id,
    pins: [],
    routes: [],
  };
  return { world: { ...world, maps: [...world.maps, map] }, mapId: map.id };
}

/** 从 pin 开一张子图：建图并让父 pin 记下 opensMapId；pin 已有子图时拒绝，避免旧图变成孤儿。 */
export function openSubMapForPin(
  world: WorldDocumentV2,
  mapId: string,
  pinId: string,
  input: { mapId: string; title?: string; scale: WorldMapScale },
): { world: WorldDocumentV2; mapId: string } | null {
  const map = findMap(world, mapId);
  const pin = map?.pins.find((item) => item.id === pinId);
  if (!map || !pin || pin.opensMapId) return null;
  const entity = world.entities.find((item) => item.id === pin.entityId);
  const created = addMapToWorld(world, {
    mapId: input.mapId,
    title: input.title ?? entity?.name ?? "",
    scale: input.scale,
    parentMapId: mapId,
  });
  if (!created) return null;
  return {
    world: replaceMap(created.world, mapId, (current) => ({
      ...current,
      pins: current.pins.map((item) =>
        item.id === pinId ? { ...item, opensMapId: created.mapId } : item),
    })),
    mapId: created.mapId,
  };
}

export interface NewPlaceInput {
  readonly entityId: string;
  readonly pinId: string;
  readonly name: string;
  readonly x: number;
  readonly y: number;
}

/** 在指定地图上放一个地点：实体归世界，pin 归地图；坐标夹在 0–1。 */
export function addPlaceToMap(
  world: WorldDocumentV2,
  mapId: string,
  input: NewPlaceInput,
): { world: WorldDocumentV2; entityId: string; pinId: string } | null {
  const map = findMap(world, mapId);
  if (!map) return null;
  const lens = map.lenses.find((item) => item.id === map.activeLensId)
    ?? map.lenses[0]
    ?? defaultWorldLens();
  const lenses = map.lenses.length > 0 ? map.lenses : [lens];
  const layerId = lens.layers[0]?.id ?? null;
  const entity: WorldEntityV2 = {
    id: input.entityId,
    kind: "place",
    subtype: null,
    name: input.name.trim() || nextPlaceName(world),
    summary: "",
    body: "",
    tags: [],
    color: null,
    icon: null,
    unlockCondition: null,
  };
  const pin: WorldPinV2 = {
    id: input.pinId,
    entityId: input.entityId,
    x: clamp01(input.x),
    y: clamp01(input.y),
    lensId: lens.id,
    layerId,
    icon: null,
    label: null,
    opensMapId: null,
    visibility: "reader",
  };
  return {
    world: {
      ...replaceMap(world, mapId, (current) => ({
        ...current,
        lenses,
        activeLensId: lens.id,
        pins: [...current.pins, pin],
      })),
      entities: [...world.entities, entity],
    },
    entityId: entity.id,
    pinId: pin.id,
  };
}

export function movePin(
  world: WorldDocumentV2,
  mapId: string,
  pinId: string,
  x: number,
  y: number,
): WorldDocumentV2 {
  return replaceMap(world, mapId, (map) => ({
    ...map,
    pins: map.pins.map((pin) => pin.id === pinId
      ? { ...pin, x: clamp01(x), y: clamp01(y) }
      : pin),
  }));
}

export function updateMapSettings(
  world: WorldDocumentV2,
  mapId: string,
  patch: {
    title?: string;
    image?: string | null;
    source?: WorldMapV2["source"];
  },
): WorldDocumentV2 {
  return replaceMap(world, mapId, (map) => ({
    ...map,
    title: patch.title !== undefined ? (patch.title.trim() || map.title) : map.title,
    image: patch.image !== undefined ? patch.image : map.image,
    source: patch.source !== undefined ? patch.source : map.source,
  }));
}

export function setActiveLens(
  world: WorldDocumentV2,
  mapId: string,
  lensId: string,
): WorldDocumentV2 {
  return replaceMap(world, mapId, (map) =>
    map.lenses.some((lens) => lens.id === lensId)
      ? { ...map, activeLensId: lensId }
      : map);
}

/** 已有同 kind 透镜时直接激活它，否则补一个带独立图层的预设。 */
export function addLensToMap(
  world: WorldDocumentV2,
  mapId: string,
  kind: WorldLensKind,
): { world: WorldDocumentV2; lensId: string } | null {
  const map = findMap(world, mapId);
  if (!map) return null;
  const existing = map.lenses.find((lens) => lens.kind === kind);
  if (existing) {
    return { world: setActiveLens(world, mapId, existing.id), lensId: existing.id };
  }
  const preset = createWorldLens(kind);
  let lensId = preset.id;
  for (let suffix = 2; map.lenses.some((lens) => lens.id === lensId); suffix += 1) {
    lensId = `${preset.id}-${suffix}`;
  }
  const lens = { ...preset, id: lensId };
  return {
    world: replaceMap(world, mapId, (current) => ({
      ...current,
      lenses: [...current.lenses, lens],
      activeLensId: lens.id,
    })),
    lensId: lens.id,
  };
}

export function setPinVisibility(
  world: WorldDocumentV2,
  mapId: string,
  pinId: string,
  visibility: WorldVisibility,
): WorldDocumentV2 {
  return replaceMap(world, mapId, (map) => ({
    ...map,
    pins: map.pins.map((pin) => pin.id === pinId ? { ...pin, visibility } : pin),
  }));
}

export function setLayerVisibility(
  world: WorldDocumentV2,
  mapId: string,
  lensId: string,
  layerId: string,
  visible: boolean,
): WorldDocumentV2 {
  return replaceMap(world, mapId, (map) => ({
    ...map,
    lenses: map.lenses.map((lens) => lens.id === lensId
      ? {
        ...lens,
        layers: lens.layers.map((layer) => layer.id === layerId
          ? { ...layer, visible }
          : layer),
      }
      : lens),
  }));
}

/** 当前透镜与可见图层下的 pin；读者态再按 pin.visibility 过滤。 */
export function pinsInActiveLens(map: WorldMapV2): WorldPinV2[] {
  const lens = map.lenses.find((item) => item.id === map.activeLensId) ?? map.lenses[0];
  if (!lens) return [...map.pins];
  const visibleLayerIds = new Set(
    lens.layers.filter((layer) => layer.visible).map((layer) => layer.id),
  );
  return map.pins.filter((pin) => {
    if (pin.lensId && pin.lensId !== lens.id) return false;
    if (pin.layerId && !visibleLayerIds.has(pin.layerId)) return false;
    return true;
  });
}

/** 换透镜/图层后，选中的 pin 是否还在当前透镜的可见图层里。 */
export function pinStaysVisible(map: WorldMapV2, pinId: string | null): boolean {
  return Boolean(pinId) && pinsInActiveLens(map).some((pin) => pin.id === pinId);
}

export function updatePlaceText(
  world: WorldDocumentV2,
  entityId: string,
  patch: { name?: string; summary?: string },
): WorldDocumentV2 {
  return {
    ...world,
    entities: world.entities.map((entity) => entity.id === entityId
      ? { ...entity, ...patch }
      : entity),
  };
}

/** 删实体时把所有地图上的投影与相关路线一起清掉，不留悬空 pin。 */
export function deletePlace(world: WorldDocumentV2, entityId: string): WorldDocumentV2 {
  const removedPins = new Set<string>();
  for (const map of world.maps) {
    for (const pin of map.pins) {
      if (pin.entityId === entityId) removedPins.add(pin.id);
    }
  }
  return {
    ...world,
    entities: world.entities.filter((entity) => entity.id !== entityId),
    maps: world.maps.map((map) => ({
      ...map,
      pins: map.pins.filter((pin) => !removedPins.has(pin.id)),
      routes: map.routes.filter((route) =>
        !removedPins.has(route.fromPinId) && !removedPins.has(route.toPinId)),
    })),
  };
}

export function addRoute(
  world: WorldDocumentV2,
  mapId: string,
  routeId: string,
  fromPinId: string,
  toPinId: string,
): WorldDocumentV2 {
  if (fromPinId === toPinId) return world;
  return replaceMap(world, mapId, (map) => {
    const exists = map.routes.some((route) =>
      (route.fromPinId === fromPinId && route.toPinId === toPinId)
      || (route.fromPinId === toPinId && route.toPinId === fromPinId));
    if (exists) return map;
    return {
      ...map,
      routes: [...map.routes, {
        id: routeId,
        fromPinId,
        toPinId,
        kind: "path",
        minutes: null,
        label: null,
        condition: null,
        toMapId: null,
        visibility: "reader",
      }],
    };
  });
}