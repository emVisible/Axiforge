import type { WorldDocumentV2, WorldMapV2 } from "./worldV2";

export interface WorldV2ValidationIssue {
  readonly level: "error" | "warning" | "info";
  readonly message: string;
  readonly entityId?: string;
  readonly mapId?: string;
  readonly pinId?: string;
}

export interface WorldV2ValidationContext {
  readonly sceneIds?: ReadonlySet<string>;
  readonly characterRefs?: ReadonlySet<string>;
  readonly itemIds?: ReadonlySet<string>;
}

function duplicateIds<T extends { id: string }>(items: readonly T[]): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) dup.add(item.id);
    seen.add(item.id);
  }
  return [...dup];
}

function mapHasCycle(mapId: string, maps: readonly WorldMapV2[]): boolean {
  const byId = new Map(maps.map((map) => [map.id, map]));
  const seen = new Set<string>();
  let current = byId.get(mapId);
  while (current?.parentMapId) {
    if (seen.has(current.id)) return true;
    seen.add(current.id);
    current = byId.get(current.parentMapId);
  }
  return false;
}

function checkPins(
  map: WorldMapV2,
  entityIds: ReadonlySet<string>,
  mapIds: ReadonlySet<string>,
  issues: WorldV2ValidationIssue[],
): void {
  const lensIds = new Set(map.lenses.map((lens) => lens.id));
  const layersByLens = new Map(
    map.lenses.map((lens) => [lens.id, new Set(lens.layers.map((layer) => layer.id))]),
  );
  for (const id of duplicateIds(map.pins)) {
    issues.push({ level: "error", message: `pin id 重复：${id}`, mapId: map.id });
  }
  for (const pin of map.pins) {
    if (!entityIds.has(pin.entityId)) {
      issues.push({
        level: "error",
        message: `pin「${pin.label ?? pin.id}」引用不存在的实体 ${pin.entityId}`,
        mapId: map.id,
        pinId: pin.id,
      });
    }
    if (
      !Number.isFinite(pin.x) ||
      !Number.isFinite(pin.y) ||
      pin.x < 0 ||
      pin.x > 1 ||
      pin.y < 0 ||
      pin.y > 1
    ) {
      issues.push({
        level: "error",
        message: `pin「${pin.label ?? pin.id}」坐标不在 0–1 内`,
        mapId: map.id,
        pinId: pin.id,
      });
    }
    if (pin.opensMapId && !mapIds.has(pin.opensMapId)) {
      issues.push({
        level: "warning",
        message: `pin「${pin.label ?? pin.id}」打开的子图不存在：${pin.opensMapId}`,
        mapId: map.id,
        pinId: pin.id,
      });
    }
    if (pin.lensId && !lensIds.has(pin.lensId)) {
      issues.push({
        level: "warning",
        message: `pin「${pin.label ?? pin.id}」引用了不存在的透镜：${pin.lensId}`,
        mapId: map.id,
        pinId: pin.id,
      });
    }
    if (pin.layerId && pin.lensId) {
      const layers = layersByLens.get(pin.lensId);
      if (layers && !layers.has(pin.layerId)) {
        issues.push({
          level: "warning",
          message: `pin「${pin.label ?? pin.id}」引用了当前透镜中不存在的图层：${pin.layerId}`,
          mapId: map.id,
          pinId: pin.id,
        });
      }
    }
  }
}

function checkRoutes(
  map: WorldMapV2,
  mapsById: ReadonlyMap<string, WorldMapV2>,
  issues: WorldV2ValidationIssue[],
): void {
  const pins = new Map(map.pins.map((pin) => [pin.id, pin]));
  for (const id of duplicateIds(map.routes)) {
    issues.push({ level: "error", message: `路线 id 重复：${id}`, mapId: map.id });
  }
  for (const route of map.routes) {
    if (!pins.has(route.fromPinId)) {
      issues.push({
        level: "error",
        message: `路线「${route.label ?? route.id}」的起点不在当前地图`,
        mapId: map.id,
      });
    }
    const targetMap = route.toMapId ? mapsById.get(route.toMapId) : map;
    if (!targetMap) {
      issues.push({
        level: "error",
        message: `路线「${route.label ?? route.id}」指向不存在的地图 ${route.toMapId}`,
        mapId: map.id,
      });
    } else if (!targetMap.pins.some((pin) => pin.id === route.toPinId)) {
      issues.push({
        level: "error",
        message: `路线「${route.label ?? route.id}」的终点不在目标地图`,
        mapId: map.id,
      });
    }
    if (route.fromPinId === route.toPinId) {
      issues.push({
        level: "warning",
        message: `路线「${route.label ?? route.id}」首尾是同一个 pin`,
        mapId: map.id,
      });
    }
    if (
      route.minutes != null &&
      (!Number.isFinite(route.minutes) || route.minutes < 0)
    ) {
      issues.push({
        level: "warning",
        message: `路线「${route.label ?? route.id}」的时长不是正数`,
        mapId: map.id,
      });
    }
  }
}

export function validateWorldV2(
  world: WorldDocumentV2,
  context: WorldV2ValidationContext = {},
): WorldV2ValidationIssue[] {
  const issues: WorldV2ValidationIssue[] = [];
  if (!world.id.trim()) issues.push({ level: "error", message: "世界 id 为空" });
  if (!world.title.trim()) issues.push({ level: "error", message: "世界标题为空" });

  const entityIds = new Set(world.entities.map((entity) => entity.id));
  const mapIds = new Set(world.maps.map((map) => map.id));
  const mapsById = new Map(world.maps.map((map) => [map.id, map]));
  const regionIds = new Set(
    world.entities.filter((entity) => entity.kind === "region").map((entity) => entity.id),
  );

  for (const id of duplicateIds(world.entities)) {
    issues.push({ level: "error", message: `实体 id 重复：${id}`, entityId: id });
  }
  for (const id of duplicateIds(world.maps)) {
    issues.push({ level: "error", message: `地图 id 重复：${id}`, mapId: id });
  }

  for (const entity of world.entities) {
    if (!entity.name.trim()) {
      issues.push({
        level: "error",
        message: "实体名称为空",
        entityId: entity.id,
      });
    }
    for (const regionId of entity.refs?.regions ?? []) {
      if (!regionIds.has(regionId)) {
        issues.push({
          level: "warning",
          message: `实体「${entity.name}」引用不存在的区域 ${regionId}`,
          entityId: entity.id,
        });
      }
    }
    for (const mapId of entity.refs?.maps ?? []) {
      if (!mapIds.has(mapId)) {
        issues.push({
          level: "warning",
          message: `实体「${entity.name}」引用不存在的地图 ${mapId}`,
          entityId: entity.id,
        });
      }
    }
    if (context.sceneIds) {
      for (const sceneId of entity.refs?.scenes ?? []) {
        if (!context.sceneIds.has(sceneId)) {
          issues.push({
            level: "warning",
            message: `实体「${entity.name}」引用不存在的场景 ${sceneId}`,
            entityId: entity.id,
          });
        }
      }
    }
    if (context.characterRefs) {
      for (const ref of entity.refs?.characters ?? []) {
        if (!context.characterRefs.has(ref)) {
          issues.push({
            level: "warning",
            message: `实体「${entity.name}」的人物 ${ref} 不在演员表`,
            entityId: entity.id,
          });
        }
      }
    }
    if (context.itemIds) {
      for (const itemId of entity.refs?.items ?? []) {
        if (!context.itemIds.has(itemId)) {
          issues.push({
            level: "warning",
            message: `实体「${entity.name}」引用不存在的道具 ${itemId}`,
            entityId: entity.id,
          });
        }
      }
    }
  }

  for (const story of world.stories) {
    if (!story.projectId.trim()) {
      issues.push({ level: "error", message: "世界故事引用缺 projectId" });
    }
  }
  const storyIds = new Set<string>();
  for (const story of world.stories) {
    if (storyIds.has(story.projectId)) {
      issues.push({
        level: "warning",
        message: `世界故事引用重复：${story.projectId}`,
      });
    }
    storyIds.add(story.projectId);
  }

  for (const map of world.maps) {
    if (!map.title.trim()) {
      issues.push({ level: "error", message: "地图标题为空", mapId: map.id });
    }
    if (map.parentMapId && !mapIds.has(map.parentMapId)) {
      issues.push({
        level: "error",
        message: `地图「${map.title}」的父地图不存在`,
        mapId: map.id,
      });
    }
    if (mapHasCycle(map.id, world.maps)) {
      issues.push({
        level: "error",
        message: `地图「${map.title}」的父子关系成环`,
        mapId: map.id,
      });
    }
    if (map.variantOf) {
      if (map.variantOf === map.id) {
        issues.push({
          level: "error",
          message: `地图「${map.title}」不能以自己为变体`,
          mapId: map.id,
        });
      } else if (!mapIds.has(map.variantOf)) {
        issues.push({
          level: "warning",
          message: `地图「${map.title}」的变体源不存在：${map.variantOf}`,
          mapId: map.id,
        });
      }
    }
    if (map.lenses.length === 0) {
      issues.push({
        level: "error",
        message: `地图「${map.title}」没有透镜`,
        mapId: map.id,
      });
    }
    const lensIds = new Set<string>();
    for (const lens of map.lenses) {
      if (lensIds.has(lens.id)) {
        issues.push({
          level: "error",
          message: `地图「${map.title}」的透镜 id 重复：${lens.id}`,
          mapId: map.id,
        });
      }
      lensIds.add(lens.id);
      if (lens.layers.length === 0) {
        issues.push({
          level: "warning",
          message: `透镜「${lens.name}」没有图层`,
          mapId: map.id,
        });
      }
    }
    if (!lensIds.has(map.activeLensId)) {
      issues.push({
        level: "error",
        message: `地图「${map.title}」的当前透镜不存在：${map.activeLensId}`,
        mapId: map.id,
      });
    }
    checkPins(map, entityIds, mapIds, issues);
    checkRoutes(map, mapsById, issues);
  }

  return issues;
}
