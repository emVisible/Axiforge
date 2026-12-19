import {
  defaultWorldLens,
  emptyWorldV2,
  type WorldAccess,
  type WorldCanonStatus,
  type WorldDocumentV2,
  type WorldEntityKind,
  type WorldLensKind,
  type WorldLensV2,
  type WorldMapScale,
} from "@axiforge/core";

export const WORLD_ACCESS_LABELS: Record<WorldAccess, string> = {
  private: "私有",
  unlisted: "链接可见",
  public: "公开",
};

export const WORLD_CANON_LABELS: Record<WorldCanonStatus, string> = {
  draft: "草稿",
  canon: "正典",
  alternate: "变体",
};

export const WORLD_MAP_SCALE_LABELS: Record<WorldMapScale, string> = {
  world: "世界",
  region: "区域",
  city: "城市",
  site: "地点",
  interior: "室内",
  route: "路线",
};

export const WORLD_LENS_KIND_LABELS: Record<WorldLensKind, string> = {
  physical: "地理",
  political: "政治",
  faction: "势力",
  culture: "文化",
  religion: "宗教",
  ecology: "生态",
  economy: "经济",
  danger: "危险",
  era: "时代",
  custom: "自定义",
};

/** 作者可一键补上的透镜预设；地理透镜由新世界默认提供。 */
export const WORLD_LENS_PRESET_KINDS: readonly WorldLensKind[] = [
  "political",
  "faction",
  "culture",
  "danger",
];

export function createWorldLens(kind: WorldLensKind): WorldLensV2 {
  const name = WORLD_LENS_KIND_LABELS[kind];
  return {
    id: `lens:${kind}`,
    name,
    kind,
    layers: [{ id: `layer:${kind}`, name, visible: true, image: null, opacity: 1 }],
    legend: null,
  };
}

export const WORLD_ENTITY_KIND_LABELS: Record<WorldEntityKind, string> = {
  place: "地点",
  region: "区域",
  faction: "势力",
  culture: "文化",
  religion: "宗教",
  ecology: "生态",
  event: "事件",
  character: "人物",
  item: "道具",
  lore: "传说",
};

/** 地图/路线 id 的随机尾巴：crypto.randomUUID 可用就用，否则退回时间 + 随机。 */
export function newToken(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function newWorldId(): string {
  return `world:${newToken()}`;
}

/** 新世界自带一张空白世界图；作者不需要先理解地图尺度才能开始。 */
export function forkWorldDocument(source: WorldDocumentV2): WorldDocumentV2 {
  return { ...source, id: newWorldId(), title: `${source.title}（副本）` };
}

export function newWorldDocument(title: string): WorldDocumentV2 {
  const id = newWorldId();
  return {
    ...emptyWorldV2(title.trim() || "未命名世界"),
    id,
    maps: [
      {
        id: "map:world",
        title: "世界图",
        scale: "world",
        parentMapId: null,
        variantOf: null,
        image: null,
        source: "blank",
        defaultZoom: 1,
        lenses: [defaultWorldLens()],
        activeLensId: "lens:physical",
        pins: [],
        routes: [],
      },
    ],
  };
}