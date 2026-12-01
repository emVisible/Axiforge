import type { WorldCondition, WorldRouteKind } from "./world";

export const WORLD_V2_VERSION = 2 as const;

export type WorldAccess = "private" | "unlisted" | "public";
export type WorldCanonStatus = "draft" | "canon" | "alternate";
export type WorldVisibility = "author" | "reader" | "secret";
export type WorldMapSource = "catalog" | "upload" | "link" | "blank";

export type WorldEntityKind =
  | "place"
  | "region"
  | "faction"
  | "culture"
  | "religion"
  | "ecology"
  | "event"
  | "character"
  | "item"
  | "lore";

export type WorldMapScale =
  | "world"
  | "region"
  | "city"
  | "site"
  | "interior"
  | "route";

export type WorldLensKind =
  | "physical"
  | "political"
  | "faction"
  | "culture"
  | "religion"
  | "ecology"
  | "economy"
  | "danger"
  | "era"
  | "custom";

export interface WorldEntityRefsV2 {
  readonly scenes?: readonly string[];
  readonly characters?: readonly string[];
  readonly items?: readonly string[];
  readonly maps?: readonly string[];
  readonly regions?: readonly string[];
}

export interface WorldEntityAudioV2 {
  readonly ambience?: string | null;
  readonly bgm?: string | null;
}

export interface WorldEntityV2 {
  readonly id: string;
  readonly kind: WorldEntityKind;
  /** place 的旧子类型（town/shop/...），其余实体可留空 */
  readonly subtype?: string | null;
  readonly name: string;
  readonly summary: string;
  readonly body?: string;
  readonly tags?: readonly string[];
  readonly color?: string | null;
  readonly refs?: WorldEntityRefsV2;
  readonly audio?: WorldEntityAudioV2;
  readonly unlockCondition?: WorldCondition | null;
  readonly icon?: string | null;
}

export interface WorldLayerV2 {
  readonly id: string;
  readonly name: string;
  readonly visible: boolean;
  readonly image?: string | null;
  readonly opacity?: number;
}

export interface WorldLensV2 {
  readonly id: string;
  readonly name: string;
  readonly kind: WorldLensKind;
  readonly layers: readonly WorldLayerV2[];
  readonly legend?: string | null;
}

export interface WorldPinV2 {
  readonly id: string;
  readonly entityId: string;
  readonly x: number;
  readonly y: number;
  readonly lensId?: string | null;
  readonly layerId?: string | null;
  readonly icon?: string | null;
  readonly label?: string | null;
  readonly opensMapId?: string | null;
  readonly visibility: WorldVisibility;
}

export interface WorldRouteV2 {
  readonly id: string;
  readonly fromPinId: string;
  readonly toPinId: string;
  readonly kind: WorldRouteKind;
  readonly minutes?: number | null;
  readonly label?: string | null;
  readonly condition?: WorldCondition | null;
  readonly toMapId?: string | null;
  readonly visibility?: WorldVisibility;
}

export interface WorldMapV2 {
  readonly id: string;
  readonly title: string;
  readonly scale: WorldMapScale;
  readonly parentMapId: string | null;
  readonly variantOf: string | null;
  readonly image: string | null;
  readonly source: WorldMapSource;
  readonly defaultZoom: number;
  readonly lenses: readonly WorldLensV2[];
  readonly activeLensId: string;
  readonly pins: readonly WorldPinV2[];
  readonly routes: readonly WorldRouteV2[];
}

export interface WorldStoryRefV2 {
  readonly projectId: string;
  readonly title: string;
  readonly era?: string | null;
  readonly summary?: string | null;
}

export interface WorldCanonV2 {
  readonly status: WorldCanonStatus;
  readonly era?: string | null;
}

export interface WorldDocumentV2 {
  readonly version: typeof WORLD_V2_VERSION;
  readonly id: string;
  readonly title: string;
  readonly logline: string;
  readonly access: WorldAccess;
  readonly canon: WorldCanonV2;
  readonly entities: readonly WorldEntityV2[];
  readonly maps: readonly WorldMapV2[];
  readonly stories: readonly WorldStoryRefV2[];
}

export function emptyWorldV2(title = "未命名世界"): WorldDocumentV2 {
  return {
    version: WORLD_V2_VERSION,
    id: "world:untitled",
    title,
    logline: "",
    access: "private",
    canon: { status: "draft", era: null },
    entities: [],
    maps: [],
    stories: [],
  };
}

export function defaultWorldLens(): WorldLensV2 {
  return {
    id: "lens:physical",
    name: "地理",
    kind: "physical",
    layers: [{ id: "layer:base", name: "底图", visible: true, image: null, opacity: 1 }],
    legend: null,
  };
}
