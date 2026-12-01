import { describe, expect, it } from "vitest";
import {
  emptyWorld,
  type WorldDocument,
} from "./world";
import {
  emptyWorldV2,
  defaultWorldLens,
  type WorldDocumentV2,
} from "./worldV2";
import { normalizeWorldV2 } from "./worldV2Normalize";
import { migrateWorldV1, worldV2ToMarkdown } from "./worldV2Migrate";
import { validateWorldV2 } from "./worldV2Validate";

const legacy: WorldDocument = {
  ...emptyWorld(),
  pages: [
    { id: "page:world", name: "交汇港", parentPageId: null, image: "bg:echo/world", kind: "world", defaultZoom: 1 },
    { id: "page:city", name: "旧城区", parentPageId: "page:world", image: null, kind: "region", defaultZoom: 1.2 },
    { id: "page:shop", name: "回声修复店", parentPageId: "page:city", image: "/media/shop.png", kind: "interior", defaultZoom: 1.4 },
  ],
  regions: [
    {
      id: "region:old-town",
      pageId: "page:city",
      name: "潮汐旧城区",
      summary: "涨潮会被水没过的石阶。",
      tags: ["terrain:stone"],
      color: "#6b7f8a",
    },
  ],
  places: [
    {
      id: "place:shop",
      pageId: "page:shop",
      name: "回声修复店",
      kind: "shop",
      x: 0.4,
      y: 0.6,
      regionIds: ["region:old-town"],
      summary: "门边挂着黄铜铃。",
      sceneRefs: ["scene:shop"],
      characterRefs: ["yansha"],
      ambience: "audio-amb:rain",
      bgm: "group:shop-warm",
      unlockCondition: { type: "flag", key: "met_yansha", operator: "eq", value: true },
      icon: "icon:shop",
    },
    {
      id: "place:platform",
      pageId: "page:city",
      name: "三号站台",
      kind: "station",
      x: 0.7,
      y: 0.3,
      regionIds: [],
      summary: "雨夜的站台。",
      sceneRefs: [],
      characterRefs: [],
      ambience: null,
      bgm: null,
      unlockCondition: null,
      icon: null,
    },
  ],
  routes: [
    {
      id: "route:shop-platform",
      from: "place:shop",
      to: "place:platform",
      kind: "path",
      minutes: 8,
      label: "沿石阶下到站台",
    },
  ],
};

describe("World v2 schema / migration / validation", () => {
  it("V16/V17 世界迁移为 Map + Entity + Pin，保留旧 id 与跨图路线", () => {
    const result = migrateWorldV1(legacy, { worldId: "world:echo", title: "回声世界" });
    expect(result.issues).toEqual([]);
    expect(result.world.id).toBe("world:echo");
    expect(result.world.maps.map((map) => map.id)).toEqual([
      "page:world",
      "page:city",
      "page:shop",
    ]);
    expect(result.world.maps[1]?.parentMapId).toBe("page:world");
    expect(result.world.maps[1]?.scale).toBe("region");
    expect(result.world.entities).toHaveLength(3);
    expect(result.world.entities[1]).toMatchObject({
      id: "place:shop",
      kind: "place",
      subtype: "shop",
      refs: {
        scenes: ["scene:shop"],
        characters: ["yansha"],
        regions: ["region:old-town"],
      },
      audio: { ambience: "audio-amb:rain", bgm: "group:shop-warm" },
    });
    expect(result.mapsByPage["page:city"]).toBe("page:city");
    expect(result.entitiesByPlace["place:shop"]).toBe("place:shop");
    expect(result.pinsByPlace["place:shop"]).toBe("place:shop");
    expect(result.entitiesByRegion["region:old-town"]).toBe("region:old-town");
    const shopMap = result.world.maps.find((map) => map.id === "page:shop")!;
    expect(shopMap.pins[0]).toMatchObject({
      id: "place:shop",
      entityId: "place:shop",
      x: 0.4,
      y: 0.6,
      visibility: "reader",
    });
    expect(shopMap.routes[0]).toMatchObject({
      id: "route:shop-platform",
      fromPinId: "place:shop",
      toPinId: "place:platform",
      toMapId: "page:city",
      minutes: 8,
    });
    expect(validateWorldV2(result.world, { sceneIds: new Set(["scene:shop"]), characterRefs: new Set(["yansha"]) })).toEqual([]);
  });

  it("迁移保留父页缺失/孤儿地点/坏路线为显式 issue", () => {
    const result = migrateWorldV1({
      ...legacy,
      pages: [{ ...legacy.pages[0]!, parentPageId: "page:ghost" }],
      places: [
        legacy.places[0]!,
        { ...legacy.places[1]!, id: "place:orphan", pageId: "page:missing" },
      ],
      routes: [
        ...legacy.routes,
        { ...legacy.routes[0]!, id: "route:ghost", to: "place:ghost" },
      ],
    });
    expect(result.issues.join()).toContain("父页不存在");
    expect(result.issues.join()).toContain("挂在不存在的页");
    expect(result.issues.join()).toContain("指向不存在的地点");
    expect(result.world.maps[0]?.pins).toHaveLength(0);
  });

  it("归一化 v2：坏版本拒绝，坏条目跳过，坐标/缩放夹回", () => {
    expect(normalizeWorldV2(null).world).toBeNull();
    expect(normalizeWorldV2({ version: 1 }).world).toBeNull();
    const normalized = normalizeWorldV2({
      version: 2,
      id: "world:x",
      title: "世界",
      entities: [{ id: "e1", kind: "unknown", name: "地点", x: 2 }],
      maps: [
        {
          id: "m1",
          title: "图",
          scale: "unknown",
          defaultZoom: 9,
          pins: [{ id: "p1", entityId: "e1", x: 2, y: -1 }],
        },
      ],
    });
    expect(normalized.world?.entities[0]?.kind).toBe("lore");
    expect(normalized.world?.maps[0]?.scale).toBe("region");
    expect(normalized.world?.maps[0]?.defaultZoom).toBe(2.6);
    expect(normalized.world?.maps[0]?.pins[0]).toMatchObject({ x: 1, y: 0, visibility: "reader" });
    expect(normalized.world?.maps[0]?.lenses[0]?.id).toBe(defaultWorldLens().id);
  });

  it("校验：重复/环/坏 pin/坏透镜/坏路线/坏引用", () => {
    const base = migrateWorldV1(legacy, { worldId: "world:echo" }).world;
    const broken: WorldDocumentV2 = {
      ...base,
      entities: [...base.entities, { ...base.entities[0]!, id: "dup" }, { ...base.entities[1]!, id: "dup" }],
      maps: base.maps.map((map) =>
        map.id === "page:shop"
          ? {
              ...map,
              activeLensId: "lens:missing",
              pins: [
                { ...map.pins[0]!, entityId: "entity:missing", x: 2 },
              ],
              routes: [
                { ...map.routes[0]!, toPinId: "pin:missing" },
                { ...map.routes[0]!, id: "route:self", fromPinId: map.pins[0]!.id, toPinId: map.pins[0]!.id, minutes: -1 },
              ],
            }
          : map,
      ),
    };
    const issues = validateWorldV2(broken, { sceneIds: new Set(), characterRefs: new Set() });
    const text = issues.map((issue) => issue.message).join("；");
    expect(text).toContain("实体 id 重复");
    expect(text).toContain("实体「回声修复店」引用不存在的场景");
    expect(text).toContain("当前透镜不存在");
    expect(text).toContain("引用不存在的实体");
    expect(text).toContain("坐标不在");
    expect(text).toContain("终点不在目标地图");
    expect(text).toContain("首尾是同一个 pin");
    expect(text).toContain("时长不是正数");
  });

  it("Markdown 导出包含世界/地图/实体/故事", () => {
    const migration = migrateWorldV1(legacy, {
      worldId: "world:echo",
      title: "回声世界",
      stories: [{ projectId: "proj:echo", title: "旧店来信", era: "雨夜" }],
    });
    expect(migration.world.stories).toHaveLength(1);
    const markdown = worldV2ToMarkdown(migration.world);
    expect(markdown).toContain("# 回声世界");
    expect(markdown).toContain("## 地图");
    expect(markdown).toContain("### 回声修复店（interior）");
    expect(markdown).toContain("路线：place:shop → place:platform");
    expect(markdown).toContain("## 实体");
    expect(markdown).toContain("旧店来信");
    expect(emptyWorldV2("空世界").maps).toEqual([]);
  });
});
