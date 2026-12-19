/**
 * 公开世界页（V23 读者入口）的纯逻辑：访问门禁、公开视图、选图与词条分组。
 *
 * 这一页只读 `toPublicWorld` 之后的文档——秘密 / 作者 pin、路线与实体在进渲染树之前
 * 就已经被剥掉，不做「先渲染再用 CSS 藏」。私有世界整页不展示任何内容。
 */
import {
  toPublicWorld,
  type WorldDocumentV2,
  type WorldEntityKind,
  type WorldEntityV2,
  type WorldMapV2,
} from "@axiforge/core";

export interface PublicPageView {
  readonly world: WorldDocumentV2;
  readonly stripped: {
    readonly pins: number;
    readonly routes: number;
    readonly entities: number;
  };
}

/** 公开页可用的访问级别：`public`（公开）与 `unlisted`（链接可见）。 */
export function isPublicPageVisible(access: WorldDocumentV2["access"]): boolean {
  return access === "public" || access === "unlisted";
}

/** 取公开视图；私有世界返回 null（调用方据此显示「还没有公开」，不渲染任何世界内容）。 */
export function publicPageViewOf(world: WorldDocumentV2): PublicPageView | null {
  if (!isPublicPageVisible(world.access)) return null;
  const result = toPublicWorld(world);
  return {
    world: result.world,
    stripped: {
      pins: result.removedPins,
      routes: result.removedRoutes,
      entities: result.removedEntities,
    },
  };
}

/**
 * 公开页选图：URL 指定的图存在就用它（分享链接里的 `?map=`）；
 * 否则第一张有读者可见地点的图；再否则第一张图；一张都没有 = null。
 */
export function pickPublicMap(
  world: WorldDocumentV2,
  requestedId?: string | null,
): WorldMapV2 | null {
  if (requestedId) {
    const hit = world.maps.find((map) => map.id === requestedId);
    if (hit) return hit;
  }
  return (
    world.maps.find((map) => map.pins.some((pin) => pin.visibility === "reader")) ??
    world.maps[0] ??
    null
  );
}

const KIND_ORDER: readonly WorldEntityKind[] = [
  "place",
  "region",
  "faction",
  "culture",
  "religion",
  "ecology",
  "event",
  "character",
  "item",
  "lore",
];

export interface PublicEntityGroup {
  readonly kind: WorldEntityKind;
  readonly entities: readonly WorldEntityV2[];
}

/** 词条目录按固定类型顺序分组（空组不出现），组内保持作者录入顺序。 */
export function groupPublicEntities(entities: readonly WorldEntityV2[]): PublicEntityGroup[] {
  return KIND_ORDER.map((kind) => ({
    kind,
    entities: entities.filter((entity) => entity.kind === kind),
  })).filter((group) => group.entities.length > 0);
}
