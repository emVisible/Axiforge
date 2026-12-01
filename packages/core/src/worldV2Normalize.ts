import type { WorldCondition, WorldRouteKind } from "./world";
import {
  WORLD_V2_VERSION,
  defaultWorldLens,
  type WorldAccess,
  type WorldCanonStatus,
  type WorldDocumentV2,
  type WorldEntityKind,
  type WorldEntityV2,
  type WorldLayerV2,
  type WorldLensKind,
  type WorldLensV2,
  type WorldMapScale,
  type WorldMapSource,
  type WorldMapV2,
  type WorldPinV2,
  type WorldRouteV2,
  type WorldStoryRefV2,
  type WorldVisibility,
} from "./worldV2";

const ENTITY_KINDS = new Set<WorldEntityKind>([
  "place", "region", "faction", "culture", "religion",
  "ecology", "event", "character", "item", "lore",
]);
const MAP_SCALES = new Set<WorldMapScale>([
  "world", "region", "city", "site", "interior", "route",
]);
const LENS_KINDS = new Set<WorldLensKind>([
  "physical", "political", "faction", "culture", "religion",
  "ecology", "economy", "danger", "era", "custom",
]);
const VISIBILITIES = new Set<WorldVisibility>(["author", "reader", "secret"]);
const ROUTE_KINDS = new Set<WorldRouteKind>(["path", "road", "sea", "rail", "portal"]);
const ACCESS = new Set<WorldAccess>(["private", "unlisted", "public"]);
const CANON = new Set<WorldCanonStatus>(["draft", "canon", "alternate"]);
const SOURCES = new Set<WorldMapSource>(["catalog", "upload", "link", "blank"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function nullableStr(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function strArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim() !== "")
    : [];
}

function numberIn(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(min, n));
}

function conditionOf(value: unknown): WorldCondition | null {
  return isRecord(value) ? value : null;
}

function entityOf(
  raw: unknown,
  seen: Set<string>,
  issues: string[],
): WorldEntityV2 | null {
  if (!isRecord(raw)) return null;
  const id = str(raw.id).trim();
  const name = str(raw.name).trim();
  if (!id || !name) {
    issues.push("实体缺 id 或 name，已跳过");
    return null;
  }
  if (seen.has(id)) {
    issues.push(`实体 id 重复：${id}`);
    return null;
  }
  seen.add(id);
  const kind = ENTITY_KINDS.has(raw.kind as WorldEntityKind)
    ? (raw.kind as WorldEntityKind)
    : "lore";
  const refs = isRecord(raw.refs)
    ? {
        scenes: strArray(raw.refs.scenes),
        characters: strArray(raw.refs.characters),
        items: strArray(raw.refs.items),
        maps: strArray(raw.refs.maps),
        regions: strArray(raw.refs.regions),
      }
    : undefined;
  const audio = isRecord(raw.audio)
    ? {
        ambience: nullableStr(raw.audio.ambience),
        bgm: nullableStr(raw.audio.bgm),
      }
    : undefined;
  return {
    id,
    kind,
    subtype: nullableStr(raw.subtype),
    name,
    summary: str(raw.summary),
    body: str(raw.body),
    tags: strArray(raw.tags),
    color: nullableStr(raw.color),
    refs,
    audio,
    unlockCondition: conditionOf(raw.unlockCondition),
    icon: nullableStr(raw.icon),
  };
}

function lensOf(raw: unknown, seen: Set<string>, issues: string[]): WorldLensV2 | null {
  if (!isRecord(raw)) return null;
  const id = str(raw.id).trim();
  if (!id) return null;
  if (seen.has(id)) {
    issues.push(`透镜 id 重复：${id}`);
    return null;
  }
  seen.add(id);
  const layers: WorldLayerV2[] = [];
  for (const item of Array.isArray(raw.layers) ? raw.layers : []) {
    if (!isRecord(item)) continue;
    const layerId = str(item.id).trim();
    if (!layerId) continue;
    layers.push({
      id: layerId,
      name: str(item.name, "图层"),
      visible: item.visible !== false,
      image: nullableStr(item.image),
      opacity: numberIn(item.opacity, 1, 0, 1),
    });
  }
  return {
    id,
    name: str(raw.name, "透镜"),
    kind: LENS_KINDS.has(raw.kind as WorldLensKind)
      ? (raw.kind as WorldLensKind)
      : "custom",
    layers,
    legend: nullableStr(raw.legend),
  };
}

function mapOf(raw: unknown, seen: Set<string>, issues: string[]): WorldMapV2 | null {
  if (!isRecord(raw)) return null;
  const id = str(raw.id).trim();
  const title = str(raw.title).trim();
  if (!id || !title) {
    issues.push("地图缺 id 或 title，已跳过");
    return null;
  }
  if (seen.has(id)) {
    issues.push(`地图 id 重复：${id}`);
    return null;
  }
  seen.add(id);
  const lensSeen = new Set<string>();
  const lenses: WorldLensV2[] = [];
  for (const item of Array.isArray(raw.lenses) ? raw.lenses : []) {
    const lens = lensOf(item, lensSeen, issues);
    if (lens) lenses.push(lens);
  }
  if (lenses.length === 0) lenses.push(defaultWorldLens());
  const activeLensId = str(raw.activeLensId);
  const pinSeen = new Set<string>();
  const pins: WorldPinV2[] = [];
  for (const item of Array.isArray(raw.pins) ? raw.pins : []) {
    if (!isRecord(item)) continue;
    const pinId = str(item.id).trim();
    const entityId = str(item.entityId).trim();
    if (!pinId || !entityId || pinSeen.has(pinId)) {
      if (pinId && pinSeen.has(pinId)) issues.push(`pin id 重复：${pinId}`);
      continue;
    }
    pinSeen.add(pinId);
    pins.push({
      id: pinId,
      entityId,
      x: numberIn(item.x, 0.5, 0, 1),
      y: numberIn(item.y, 0.5, 0, 1),
      lensId: nullableStr(item.lensId),
      layerId: nullableStr(item.layerId),
      icon: nullableStr(item.icon),
      label: nullableStr(item.label),
      opensMapId: nullableStr(item.opensMapId),
      visibility: VISIBILITIES.has(item.visibility as WorldVisibility)
        ? (item.visibility as WorldVisibility)
        : "reader",
    });
  }
  const routeSeen = new Set<string>();
  const routes: WorldRouteV2[] = [];
  for (const item of Array.isArray(raw.routes) ? raw.routes : []) {
    if (!isRecord(item)) continue;
    const routeId = str(item.id).trim();
    const fromPinId = str(item.fromPinId).trim();
    const toPinId = str(item.toPinId).trim();
    if (!routeId || !fromPinId || !toPinId || routeSeen.has(routeId)) continue;
    routeSeen.add(routeId);
    routes.push({
      id: routeId,
      fromPinId,
      toPinId,
      kind: ROUTE_KINDS.has(item.kind as WorldRouteKind)
        ? (item.kind as WorldRouteKind)
        : "path",
      minutes:
        typeof item.minutes === "number" && Number.isFinite(item.minutes)
          ? item.minutes
          : null,
      label: nullableStr(item.label),
      condition: conditionOf(item.condition),
      toMapId: nullableStr(item.toMapId),
      visibility: VISIBILITIES.has(item.visibility as WorldVisibility)
        ? (item.visibility as WorldVisibility)
        : "reader",
    });
  }
  return {
    id,
    title,
    scale: MAP_SCALES.has(raw.scale as WorldMapScale)
      ? (raw.scale as WorldMapScale)
      : "region",
    parentMapId: nullableStr(raw.parentMapId),
    variantOf: nullableStr(raw.variantOf),
    image: nullableStr(raw.image),
    source: SOURCES.has(raw.source as WorldMapSource)
      ? (raw.source as WorldMapSource)
      : "blank",
    defaultZoom: numberIn(raw.defaultZoom, 1, 0.6, 2.6),
    lenses,
    activeLensId:
      activeLensId && lenses.some((lens) => lens.id === activeLensId)
        ? activeLensId
        : lenses[0]!.id,
    pins,
    routes,
  };
}

function storyOf(raw: unknown, seen: Set<string>): WorldStoryRefV2 | null {
  if (!isRecord(raw)) return null;
  const projectId = str(raw.projectId).trim();
  if (!projectId || seen.has(projectId)) return null;
  seen.add(projectId);
  return {
    projectId,
    title: str(raw.title, projectId),
    era: nullableStr(raw.era),
    summary: nullableStr(raw.summary),
  };
}

/** 存储边界归一：坏条目跳过、坐标/缩放夹回合法范围；不让手改/旧包把工作台读崩。 */
export function normalizeWorldV2(raw: unknown): {
  world: WorldDocumentV2 | null;
  issues: string[];
} {
  if (raw == null) return { world: null, issues: [] };
  if (!isRecord(raw) || raw.version !== WORLD_V2_VERSION) {
    return { world: null, issues: ["世界不是 version 2"] };
  }
  const issues: string[] = [];
  const entitySeen = new Set<string>();
  const entities: WorldEntityV2[] = [];
  for (const item of Array.isArray(raw.entities) ? raw.entities : []) {
    const entity = entityOf(item, entitySeen, issues);
    if (entity) entities.push(entity);
  }
  const mapSeen = new Set<string>();
  const maps: WorldMapV2[] = [];
  for (const item of Array.isArray(raw.maps) ? raw.maps : []) {
    const map = mapOf(item, mapSeen, issues);
    if (map) maps.push(map);
  }
  const storySeen = new Set<string>();
  const stories: WorldStoryRefV2[] = [];
  for (const item of Array.isArray(raw.stories) ? raw.stories : []) {
    const story = storyOf(item, storySeen);
    if (story) stories.push(story);
  }
  return {
    world: {
      version: WORLD_V2_VERSION,
      id: str(raw.id).trim() || "world:untitled",
      title: str(raw.title).trim() || "未命名世界",
      logline: str(raw.logline).trim(),
      access: ACCESS.has(raw.access as WorldAccess)
        ? (raw.access as WorldAccess)
        : "private",
      canon: isRecord(raw.canon)
        ? {
            status: CANON.has(raw.canon.status as WorldCanonStatus)
              ? (raw.canon.status as WorldCanonStatus)
              : "draft",
            era: nullableStr(raw.canon.era),
          }
        : { status: "draft", era: null },
      entities,
      maps,
      stories,
    },
    issues,
  };
}
