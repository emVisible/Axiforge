import type { WorldDocument, WorldPlace } from "./world";
import {
  WORLD_V2_VERSION,
  defaultWorldLens,
  emptyWorldV2,
  type WorldDocumentV2,
  type WorldEntityV2,
  type WorldMapScale,
  type WorldMapV2,
  type WorldPinV2,
  type WorldRouteV2,
  type WorldStoryRefV2,
} from "./worldV2";

type MapDraft = Omit<WorldMapV2, "pins" | "routes"> & {
  pins: WorldPinV2[];
  routes: WorldRouteV2[];
};

export interface WorldV2MigrationOptions {
  readonly worldId?: string;
  readonly title?: string;
  readonly stories?: readonly WorldStoryRefV2[];
}

export interface WorldV2MigrationResult {
  readonly world: WorldDocumentV2;
  readonly issues: string[];
  readonly mapsByPage: Readonly<Record<string, string>>;
  readonly entitiesByPlace: Readonly<Record<string, string>>;
  readonly pinsByPlace: Readonly<Record<string, string>>;
  readonly entitiesByRegion: Readonly<Record<string, string>>;
}

function scaleOf(kind: string): WorldMapScale {
  return kind === "world" ? "world" : kind === "interior" ? "interior" : "region";
}

/**
 * V16/V17 项目级世界志 → V21 顶层 World v2。
 *
 * 保留旧 id：Page id 继续作 Map id，Place id 继续作 Entity/Pin id，Route id 不变。
 * 这样 `@map goto place:...`、旧存档和引用不会因为迁移换身份；新地图可以再用 `map:`/`pin:` 前缀。
 */
export function migrateWorldV1(
  source: WorldDocument,
  options: WorldV2MigrationOptions = {},
): WorldV2MigrationResult {
  const issues: string[] = [];
  const mapsByPage: Record<string, string> = {};
  const entitiesByPlace: Record<string, string> = {};
  const pinsByPlace: Record<string, string> = {};
  const entitiesByRegion: Record<string, string> = {};

  const pageIds = new Set<string>();
  const mapDrafts: MapDraft[] = [];
  const mapIndex = new Map<string, number>();
  for (const page of source.pages) {
    if (pageIds.has(page.id)) {
      issues.push(`地图页 id 重复，已跳过：${page.id}`);
      continue;
    }
    pageIds.add(page.id);
    const lens = defaultWorldLens();
    mapDrafts.push({
      id: page.id,
      title: page.name,
      scale: scaleOf(page.kind),
      parentMapId: page.parentPageId,
      variantOf: null,
      image: page.image,
      source: page.image ? "catalog" : "blank",
      defaultZoom: page.defaultZoom,
      lenses: [lens],
      activeLensId: lens.id,
      pins: [],
      routes: [],
    });
    mapIndex.set(page.id, mapDrafts.length - 1);
    mapsByPage[page.id] = page.id;
  }
  for (const map of mapDrafts) {
    if (map.parentMapId && !pageIds.has(map.parentMapId)) {
      issues.push(`地图「${map.title}」的父页不存在：${map.parentMapId}`);
    }
  }

  const entities: WorldEntityV2[] = [];
  const entityIds = new Set<string>();
  for (const region of source.regions) {
    if (entityIds.has(region.id)) {
      issues.push(`区域实体 id 重复，已跳过：${region.id}`);
      continue;
    }
    entityIds.add(region.id);
    entitiesByRegion[region.id] = region.id;
    entities.push({
      id: region.id,
      kind: "region",
      name: region.name,
      summary: region.summary,
      tags: region.tags,
      color: region.color,
      refs: { maps: pageIds.has(region.pageId) ? [region.pageId] : [] },
    });
    if (!pageIds.has(region.pageId)) {
      issues.push(`区域「${region.name}」挂在不存在的页上：${region.pageId}`);
    }
  }

  const placeMap = new Map<string, WorldPlace>();
  for (const place of source.places) {
    if (placeMap.has(place.id)) {
      issues.push(`地点 id 重复，已跳过：${place.id}`);
      continue;
    }
    placeMap.set(place.id, place);
    if (entityIds.has(place.id)) {
      issues.push(`地点与其它实体 id 冲突，已跳过：${place.id}`);
      continue;
    }
    entityIds.add(place.id);
    entitiesByPlace[place.id] = place.id;
    entities.push({
      id: place.id,
      kind: "place",
      subtype: place.kind,
      name: place.name,
      summary: place.summary,
      tags: [],
      refs: {
        scenes: place.sceneRefs,
        characters: place.characterRefs,
        regions: place.regionIds,
      },
      audio: { ambience: place.ambience, bgm: place.bgm },
      unlockCondition: place.unlockCondition,
      icon: place.icon,
    });
    const mapIdx = mapIndex.get(place.pageId);
    if (mapIdx == null) {
      issues.push(`地点「${place.name}」挂在不存在的页上：${place.pageId}`);
      continue;
    }
    const pin: WorldPinV2 = {
      id: place.id,
      entityId: place.id,
      x: place.x,
      y: place.y,
      lensId: "lens:physical",
      layerId: "layer:base",
      icon: place.icon,
      label: place.name,
      opensMapId: null,
      visibility: "reader",
    };
    mapDrafts[mapIdx]!.pins.push(pin);
    pinsByPlace[place.id] = pin.id;
  }

  for (const route of source.routes) {
    const fromPlace = placeMap.get(route.from);
    const toPlace = placeMap.get(route.to);
    if (!fromPlace || !toPlace) {
      issues.push(
        `路线「${route.label || route.id}」指向不存在的地点：${route.from} → ${route.to}`,
      );
      continue;
    }
    const fromMapIdx = mapIndex.get(fromPlace.pageId);
    const toMapIdx = mapIndex.get(toPlace.pageId);
    if (fromMapIdx == null || toMapIdx == null) {
      issues.push(`路线「${route.label || route.id}」的端点没有有效地图`);
      continue;
    }
    if (!pinsByPlace[route.from] || !pinsByPlace[route.to]) {
      issues.push(`路线「${route.label || route.id}」的端点 pin 未迁移`);
      continue;
    }
    const migrated: WorldRouteV2 = {
      id: route.id,
      fromPinId: route.from,
      toPinId: route.to,
      kind: route.kind,
      minutes: route.minutes,
      label: route.label,
      condition: null,
      toMapId:
        fromPlace.pageId === toPlace.pageId ? null : toPlace.pageId,
      visibility: "reader",
    };
    mapDrafts[fromMapIdx]!.routes.push(migrated);
  }

  const world: WorldDocumentV2 = {
    ...emptyWorldV2(options.title ?? source.pages[0]?.name ?? "未命名世界"),
    version: WORLD_V2_VERSION,
    id: options.worldId ?? "world:migrated",
    entities,
    maps: mapDrafts,
    stories: options.stories ?? [],
  };
  return { world, issues, mapsByPage, entitiesByPlace, pinsByPlace, entitiesByRegion };
}

export function worldV2ToMarkdown(world: WorldDocumentV2): string {
  const entityById = new Map(world.entities.map((entity) => [entity.id, entity]));
  const lines: string[] = [`# ${world.title}`];
  if (world.logline.trim()) lines.push("", world.logline.trim());
  lines.push(
    "",
    `> ${world.access} · canon ${world.canon.status}${world.canon.era ? ` · ${world.canon.era}` : ""}`,
    "",
    "## 地图",
  );
  for (const map of world.maps) {
    lines.push("", `### ${map.title}（${map.scale}）`);
    if (map.parentMapId) lines.push(`- 上级地图：${map.parentMapId}`);
    for (const pin of map.pins) {
      const entity = entityById.get(pin.entityId);
      lines.push(
        `- ${pin.label ?? entity?.name ?? pin.entityId}${entity?.summary ? ` — ${entity.summary}` : ""}`,
      );
    }
    for (const route of map.routes) {
      lines.push(
        `- 路线：${route.fromPinId} → ${route.toPinId}（${route.kind}${route.minutes != null ? ` · ${route.minutes} 分钟` : ""}）`,
      );
    }
  }
  lines.push("", "## 实体");
  for (const entity of world.entities) {
    lines.push("", `### ${entity.kind} · ${entity.name}`);
    if (entity.summary.trim()) lines.push(entity.summary.trim());
    if (entity.body?.trim()) lines.push("", entity.body.trim());
  }
  if (world.stories.length > 0) {
    lines.push("", "## 故事");
    for (const story of world.stories) {
      lines.push(`- ${story.title}${story.era ? `（${story.era}）` : ""}`);
    }
  }
  return `${lines.join("\n").trim()}\n`;
}
