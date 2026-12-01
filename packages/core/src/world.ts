export const WORLD_VERSION = 1 as const;

export type WorldPageKind = "world" | "region" | "interior";
export type WorldPlaceKind =
  | "town"
  | "shop"
  | "station"
  | "port"
  | "forest"
  | "ruin"
  | "home"
  | "other";
export type WorldRouteKind = "path" | "road" | "sea" | "rail" | "portal";

export interface WorldPage {
  readonly id: string;
  readonly name: string;
  readonly parentPageId: string | null;
  readonly image: string | null;
  readonly kind: WorldPageKind;
  readonly defaultZoom: number;
}

export interface WorldRegion {
  readonly id: string;
  readonly pageId: string;
  readonly name: string;
  readonly summary: string;
  readonly tags: readonly string[];
  readonly color: string | null;
}

/** 世界志只保存条件对象，不在这里重新定义条件语义；求值由核心条件系统负责。 */
export type WorldCondition = Readonly<Record<string, unknown>>;

export interface WorldPlace {
  readonly id: string;
  readonly pageId: string;
  readonly name: string;
  readonly kind: WorldPlaceKind;
  /** 页面内归一化坐标 0..1 */
  readonly x: number;
  readonly y: number;
  readonly regionIds: readonly string[];
  readonly summary: string;
  readonly sceneRefs: readonly string[];
  readonly characterRefs: readonly string[];
  readonly ambience: string | null;
  readonly bgm: string | null;
  readonly unlockCondition: WorldCondition | null;
  readonly icon: string | null;
}

export interface WorldRoute {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly kind: WorldRouteKind;
  readonly minutes: number | null;
  readonly label: string;
}

export interface WorldDocument {
  readonly version: typeof WORLD_VERSION;
  readonly pages: readonly WorldPage[];
  readonly regions: readonly WorldRegion[];
  readonly places: readonly WorldPlace[];
  readonly routes: readonly WorldRoute[];
}

export function emptyWorld(): WorldDocument {
  return { version: WORLD_VERSION, pages: [], regions: [], places: [], routes: [] };
}

export function worldFromPlayMeta(
  playMeta: Record<string, unknown> | null | undefined,
): WorldDocument | null {
  return normalizeWorldDocument(playMeta?.world).document;
}

export interface WorldValidationContext {
  readonly sceneIds?: ReadonlySet<string>;
  readonly characterRefs?: ReadonlySet<string>;
}

export interface WorldValidationIssue {
  readonly level: "error" | "warning" | "info";
  readonly message: string;
  readonly pageId?: string;
  readonly placeId?: string;
}


function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/** 读入世界志：坏字段就地丢弃，坏条目跳过；不让一份手改/旧包把工作台读崩。 */
export function normalizeWorldDocument(raw: unknown): {
  document: WorldDocument | null;
  issues: string[];
} {
  if (raw == null) return { document: null, issues: [] };
  if (typeof raw !== "object" || Array.isArray(raw)) {
    return { document: emptyWorld(), issues: ["世界志不是对象，已按空文档处理"] };
  }
  const src = raw as Record<string, unknown>;
  const issues: string[] = [];
  const pages: WorldPage[] = [];
  for (const item of Array.isArray(src.pages) ? src.pages : []) {
    if (!item || typeof item !== "object") continue;
    const page = item as Record<string, unknown>;
    const id = asString(page.id).trim();
    const name = asString(page.name).trim();
    if (!id || !name) continue;
    const kind = page.kind === "world" || page.kind === "interior" ? page.kind : "region";
    pages.push({
      id,
      name,
      parentPageId: asString(page.parentPageId) || null,
      image: asString(page.image) || null,
      kind,
      defaultZoom: Math.min(2.6, Math.max(0.6, asNumber(page.defaultZoom, 1))),
    });
  }
  const regions: WorldRegion[] = [];
  for (const item of Array.isArray(src.regions) ? src.regions : []) {
    if (!item || typeof item !== "object") continue;
    const region = item as Record<string, unknown>;
    const id = asString(region.id).trim();
    const name = asString(region.name).trim();
    if (!id || !name) continue;
    regions.push({
      id,
      pageId: asString(region.pageId),
      name,
      summary: asString(region.summary),
      tags: asStringArray(region.tags),
      color: asString(region.color) || null,
    });
  }
  const places: WorldPlace[] = [];
  for (const item of Array.isArray(src.places) ? src.places : []) {
    if (!item || typeof item !== "object") continue;
    const place = item as Record<string, unknown>;
    const id = asString(place.id).trim();
    const name = asString(place.name).trim();
    if (!id || !name) continue;
    const x = asNumber(place.x, 0.5);
    const y = asNumber(place.y, 0.5);
    if (x !== place.x || y !== place.y) issues.push(`地点「${name}」的坐标无效，已回到 0.5/0.5`);
    places.push({
      id,
      pageId: asString(place.pageId),
      name,
      kind: asString(place.kind, "other") as WorldPlaceKind,
      x: Math.min(1, Math.max(0, x)),
      y: Math.min(1, Math.max(0, y)),
      regionIds: asStringArray(place.regionIds),
      summary: asString(place.summary),
      sceneRefs: asStringArray(place.sceneRefs),
      characterRefs: asStringArray(place.characterRefs),
      ambience: asString(place.ambience) || null,
      bgm: asString(place.bgm) || null,
      unlockCondition:
        place.unlockCondition && typeof place.unlockCondition === "object"
          ? (place.unlockCondition as WorldPlace["unlockCondition"])
          : null,
      icon: asString(place.icon) || null,
    });
  }
  const routes: WorldRoute[] = [];
  for (const item of Array.isArray(src.routes) ? src.routes : []) {
    if (!item || typeof item !== "object") continue;
    const route = item as Record<string, unknown>;
    const id = asString(route.id).trim();
    const from = asString(route.from).trim();
    const to = asString(route.to).trim();
    if (!id || !from || !to) continue;
    routes.push({
      id,
      from,
      to,
      kind: asString(route.kind, "path") as WorldRouteKind,
      minutes: typeof route.minutes === "number" && Number.isFinite(route.minutes)
        ? route.minutes
        : null,
      label: asString(route.label),
    });
  }
  return { document: { version: WORLD_VERSION, pages, regions, places, routes }, issues };
}

export function worldPageDepth(
  pageId: string,
  pages: readonly WorldPage[],
): number {
  const byId = new Map(pages.map((page) => [page.id, page]));
  let depth = 1;
  let current = byId.get(pageId);
  const seen = new Set<string>();
  while (current?.parentPageId && !seen.has(current.id)) {
    seen.add(current.id);
    current = byId.get(current.parentPageId);
    depth += 1;
  }
  return depth;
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

export function worldPageHasCycle(
  pageId: string,
  pages: readonly WorldPage[],
): boolean {
  const byId = new Map(pages.map((page) => [page.id, page]));
  const seen = new Set<string>();
  let current = byId.get(pageId);
  while (current?.parentPageId) {
    if (seen.has(current.id)) return true;
    seen.add(current.id);
    current = byId.get(current.parentPageId);
  }
  return false;
}

export function validateWorld(
  doc: WorldDocument,
  context: WorldValidationContext = {},
): WorldValidationIssue[] {
  const issues: WorldValidationIssue[] = [];
  const pageIds = new Set(doc.pages.map((page) => page.id));
  const regionIds = new Set(doc.regions.map((region) => region.id));
  const placeIds = new Set(doc.places.map((place) => place.id));
  const scenes = context.sceneIds;
  const characters = context.characterRefs;

  for (const id of duplicateIds(doc.pages)) {
    issues.push({ level: "error", message: `地图页 id 重复：${id}` });
  }
  for (const id of duplicateIds(doc.regions)) {
    issues.push({ level: "error", message: `区域 id 重复：${id}` });
  }
  for (const id of duplicateIds(doc.places)) {
    issues.push({ level: "error", message: `地点 id 重复：${id}` });
  }
  for (const id of duplicateIds(doc.routes)) {
    issues.push({ level: "error", message: `路线 id 重复：${id}` });
  }

  for (const page of doc.pages) {
    if (!page.name.trim()) {
      issues.push({ level: "error", message: "地图页名称为空", pageId: page.id });
    }
    if (page.parentPageId && !pageIds.has(page.parentPageId)) {
      issues.push({
        level: "error",
        message: `地图页「${page.name}」的上级页不存在`,
        pageId: page.id,
      });
    }
    if (worldPageHasCycle(page.id, doc.pages)) {
      issues.push({
        level: "error",
        message: `地图页「${page.name}」的上级关系成环，页树无法完整展开`,
        pageId: page.id,
      });
    } else if (worldPageDepth(page.id, doc.pages) > 3) {
      issues.push({
        level: "warning",
        message: `地图页「${page.name}」嵌套超过三层`,
        pageId: page.id,
      });
    }
  }

  for (const region of doc.regions) {
    if (!pageIds.has(region.pageId)) {
      issues.push({
        level: "error",
        message: `区域「${region.name}」挂在不存在的页上`,
      });
    }
    if (!region.name.trim()) {
      issues.push({ level: "error", message: "区域名称为空" });
    }
  }

  for (const place of doc.places) {
    if (!pageIds.has(place.pageId)) {
      issues.push({
        level: "error",
        message: `地点「${place.name}」挂在不存在的页上`,
        placeId: place.id,
      });
    }
    if (!place.name.trim()) {
      issues.push({ level: "error", message: "地点名称为空", placeId: place.id });
    }
    if (
      !Number.isFinite(place.x) ||
      !Number.isFinite(place.y) ||
      place.x < 0 ||
      place.x > 1 ||
      place.y < 0 ||
      place.y > 1
    ) {
      issues.push({
        level: "error",
        message: `地点「${place.name}」的坐标不在 0–1 内`,
        placeId: place.id,
      });
    }
    for (const regionId of place.regionIds) {
      if (!regionIds.has(regionId)) {
        issues.push({
          level: "warning",
          message: `地点「${place.name}」引用了不存在的区域 ${regionId}`,
          placeId: place.id,
        });
      }
    }
    if (scenes) {
      for (const sceneId of place.sceneRefs) {
        if (!scenes.has(sceneId)) {
          issues.push({
            level: "warning",
            message: `地点「${place.name}」引用了不存在的场景 ${sceneId}`,
            placeId: place.id,
          });
        }
      }
    }
    if (characters) {
      for (const ref of place.characterRefs) {
        if (!characters.has(ref)) {
          issues.push({
            level: "warning",
            message: `地点「${place.name}」的人物 ${ref} 不在项目演员表里`,
            placeId: place.id,
          });
        }
      }
    }
  }

  for (const route of doc.routes) {
    if (!placeIds.has(route.from) || !placeIds.has(route.to)) {
      issues.push({
        level: "error",
        message: `路线「${route.label || route.id}」指向不存在的地点`,
      });
    }
    if (route.from === route.to) {
      issues.push({
        level: "warning",
        message: `路线「${route.label || route.id}」首尾是同一个地点`,
      });
    }
    if (route.minutes != null && (!Number.isFinite(route.minutes) || route.minutes < 0)) {
      issues.push({
        level: "warning",
        message: `路线「${route.label || route.id}」的时长不是正数`,
      });
    }
  }

  if (doc.pages.filter((page) => !page.parentPageId).length > 1) {
    issues.push({ level: "info", message: "世界志有多个根地图页；确认它们不是同一层级的并列入口。" });
  }
  return issues;
}
