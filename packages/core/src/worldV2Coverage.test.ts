import { describe, expect, it } from "vitest";
import { emptyWorld } from "./world";
import {
  WORLD_V2_VERSION,
  defaultWorldLens,
  type WorldDocumentV2,
  type WorldMapV2,
} from "./worldV2";
import { normalizeWorldV2 } from "./worldV2Normalize";
import { migrateWorldV1 } from "./worldV2Migrate";
import { validateWorldV2 } from "./worldV2Validate";

describe("World v2 防御分支", () => {
  it("归一化坏实体/透镜/地图/pin/路线/故事", () => {
    const result = normalizeWorldV2({
      version: 2,
      id: "",
      title: 42,
      access: "weird",
      canon: { status: "weird", era: 1 },
      entities: [
        null,
        {},
        { id: "e0", name: "", kind: "place" },
        {
          id: "e1",
          name: "E1",
          kind: "place",
          refs: { scenes: ["s", 1], characters: ["c"], items: ["i"], maps: ["m"], regions: ["r"] },
          audio: { ambience: "a", bgm: 2 },
          tags: ["x", 2],
          subtype: 1,
          color: 2,
          unlockCondition: { type: "flag" },
          icon: 2,
        },
        { id: "e1", name: "dup" },
        { id: "e2", name: "E2", kind: "unknown", refs: "bad", audio: "bad", tags: "bad" },
      ],
      maps: [
        null,
        {},
        {
          id: "m1",
          title: "M",
          scale: "bad",
          defaultZoom: 0.1,
          activeLensId: "missing",
          lenses: [
            null,
            {},
            {
              id: "l1",
              name: "L",
              kind: "bad",
              layers: [null, {}, { id: "", name: "x" }, { id: "lay", name: "L", visible: false, opacity: 2, image: "img" }],
            },
            { id: "l1", name: "dup", layers: [] },
          ],
          pins: [
            null,
            {},
            { id: "p", entityId: "e1", x: 2, y: -1, visibility: "weird", lensId: "l1", layerId: "lay", opensMapId: "m2", icon: "i", label: "P" },
            { id: "p", entityId: "e2" },
            { id: "p2", entityId: "e2", visibility: "secret" },
          ],
          routes: [
            null,
            {},
            { id: "r", fromPinId: "p", toPinId: "p2", kind: "bad", minutes: -1, label: "R", condition: {}, toMapId: "m2", visibility: "weird" },
            { id: "r", fromPinId: "p", toPinId: "p2" },
          ],
        },
        { id: "m1", title: "dup" },
      ],
      stories: [
        null,
        {},
        { projectId: "", title: "x" },
        { projectId: "proj", title: "S", era: 1, summary: 2 },
        { projectId: "proj", title: "dup" },
      ],
    });
    const world = result.world!;
    expect(world.id).toBe("world:untitled");
    expect(world.access).toBe("private");
    expect(world.canon.status).toBe("draft");
    expect(world.entities[0]).toMatchObject({
      kind: "place",
      body: "",
      refs: { scenes: ["s"], characters: ["c"], items: ["i"], maps: ["m"], regions: ["r"] },
      audio: { ambience: "a", bgm: null },
      unlockCondition: { type: "flag" },
    });
    expect(world.entities[1]?.kind).toBe("lore");
    expect(world.maps[0]?.lenses[0]).toMatchObject({
      kind: "custom",
      layers: [{ id: "lay", visible: false, opacity: 1 }],
    });
    expect(world.maps[0]?.pins[0]).toMatchObject({ x: 1, y: 0, visibility: "reader" });
    expect(world.maps[0]?.routes[0]).toMatchObject({ kind: "path", visibility: "reader" });
    expect(world.stories).toHaveLength(1);
    expect(result.issues.join()).toContain("实体缺 id 或 name");
    expect(result.issues.join()).toContain("实体 id 重复");
    expect(result.issues.join()).toContain("透镜 id 重复");
    expect(result.issues.join()).toContain("地图 id 重复");
    expect(result.issues.join()).toContain("pin id 重复");
  });

  it("归一化空数组/坏数组时仍给默认透镜", () => {
    const result = normalizeWorldV2({ version: 2, entities: {}, maps: [{ id: "m", title: "M", lenses: [] }], stories: {} });
    expect(result.world?.entities).toEqual([]);
    expect(result.world?.maps[0]?.lenses[0]?.id).toBe(defaultWorldLens().id);
    expect(result.world?.maps[0]?.pins).toEqual([]);
    expect(result.world?.stories).toEqual([]);
  });

  it("校验覆盖父级/变体/透镜/pin/路线/引用/故事", () => {
    const map = (patch: Partial<WorldMapV2>): WorldMapV2 => ({
      id: "m1",
      title: "M",
      scale: "region",
      parentMapId: null,
      variantOf: null,
      image: null,
      source: "blank",
      defaultZoom: 1,
      lenses: [defaultWorldLens()],
      activeLensId: "lens:physical",
      pins: [],
      routes: [],
      ...patch,
    });
    const world: WorldDocumentV2 = {
      version: WORLD_V2_VERSION,
      id: "",
      title: "",
      logline: "",
      access: "private",
      canon: { status: "draft", era: null },
      entities: [
        { id: "e1", kind: "place", name: "One", summary: "", refs: { regions: ["missing"], maps: ["missing"], scenes: ["missing"], characters: ["missing"], items: ["missing"] } },
        { id: "e1", kind: "place", name: "Dup", summary: "" },
        { id: "e2", kind: "place", name: "", summary: "" },
      ],
      maps: [
        map({
          title: "",
          parentMapId: "m2",
          variantOf: "m1",
          lenses: [
            { id: "l1", name: "L1", kind: "custom", layers: [] },
            { id: "l1", name: "dup", kind: "custom", layers: [] },
          ],
          activeLensId: "missing",
          pins: [
            { id: "p1", entityId: "ghost", x: 2, y: -1, visibility: "reader", opensMapId: "missing", lensId: "missing", layerId: "missing" },
            { id: "p1", entityId: "e1", x: 0.5, y: 0.5, visibility: "reader" },
            { id: "p3", entityId: "e1", x: 0.5, y: 0.5, visibility: "reader", lensId: "l1", layerId: "missing-layer" },
          ],
          routes: [
            { id: "r1", fromPinId: "missing", toPinId: "missing", kind: "path", minutes: -1, toMapId: "missing" },
            { id: "r1", fromPinId: "p1", toPinId: "p1", kind: "path" },
            { id: "r2", fromPinId: "p1", toPinId: "ghost", kind: "path", toMapId: "m2" },
          ],
        }),
        map({ id: "m2", title: "M2", parentMapId: "m1", variantOf: "missing" }),
        map({ id: "m3", title: "M3", parentMapId: "ghost" }),
      ],
      stories: [
        { projectId: "", title: "bad" },
        { projectId: "p", title: "one" },
        { projectId: "p", title: "dup" },
      ],
    };
    const issues = validateWorldV2(world, {
      sceneIds: new Set(),
      characterRefs: new Set(),
      itemIds: new Set(),
    });
    const text = issues.map((issue) => issue.message).join("\n");
    expect(text).toContain("世界 id 为空");
    expect(text).toContain("世界标题为空");
    expect(text).toContain("实体名称为空");
    expect(text).toContain("引用不存在的区域");
    expect(text).toContain("引用不存在的地图");
    expect(text).toContain("引用不存在的场景");
    expect(text).toContain("不在演员表");
    expect(text).toContain("引用不存在的道具");
    expect(text).toContain("世界故事引用缺 projectId");
    expect(text).toContain("世界故事引用重复");
    expect(text).toContain("地图标题为空");
    expect(text).toContain("父地图不存在");
    expect(text).toContain("父子关系成环");
    expect(text).toContain("不能以自己为变体");
    expect(text).toContain("变体源不存在");
    expect(text).toContain("透镜 id 重复");
    expect(text).toContain("没有图层");
    expect(text).toContain("当前透镜不存在");
    expect(text).toContain("pin id 重复");
    expect(text).toContain("引用不存在的实体");
    expect(text).toContain("坐标不在");
    expect(text).toContain("打开的子图不存在");
    expect(text).toContain("引用了不存在的透镜");
    expect(text).toContain("不存在的图层");
    expect(text).toContain("路线 id 重复");
    expect(text).toContain("起点不在当前地图");
    expect(text).toContain("指向不存在的地图");
    expect(text).toContain("终点不在目标地图");
    expect(text).toContain("首尾是同一个 pin");
    expect(text).toContain("时长不是正数");
  });

  it("迁移重复/冲突/孤儿/空世界", () => {
    const missing = migrateWorldV1(emptyWorld());
    expect(missing.world.maps).toEqual([]);
    expect(missing.world.title).toBe("未命名世界");

    const result = migrateWorldV1({
      ...emptyWorld(),
      pages: [
        { id: "p", name: "Page", parentPageId: null, image: null, kind: "region", defaultZoom: 1 },
        { id: "p", name: "Dup", parentPageId: null, image: null, kind: "region", defaultZoom: 1 },
      ],
      regions: [
        { id: "r", pageId: "missing", name: "R", summary: "", tags: [], color: null },
        { id: "r", pageId: "p", name: "R2", summary: "", tags: [], color: null },
      ],
      places: [
        { id: "r", pageId: "p", name: "conflict", kind: "shop", x: 0.5, y: 0.5, regionIds: [], summary: "", sceneRefs: [], characterRefs: [], ambience: null, bgm: null, unlockCondition: null, icon: null },
        { id: "a", pageId: "p", name: "A", kind: "shop", x: 0.5, y: 0.5, regionIds: [], summary: "", sceneRefs: [], characterRefs: [], ambience: null, bgm: null, unlockCondition: null, icon: null },
        { id: "a", pageId: "p", name: "A2", kind: "shop", x: 0.5, y: 0.5, regionIds: [], summary: "", sceneRefs: [], characterRefs: [], ambience: null, bgm: null, unlockCondition: null, icon: null },
        { id: "b", pageId: "missing", name: "B", kind: "shop", x: 0.5, y: 0.5, regionIds: [], summary: "", sceneRefs: [], characterRefs: [], ambience: null, bgm: null, unlockCondition: null, icon: null },
      ],
      routes: [
        { id: "route:missing", from: "a", to: "b", kind: "path", minutes: null, label: "" },
        { id: "route:ghost", from: "a", to: "ghost", kind: "path", minutes: null, label: "" },
        { id: "route:conflict", from: "r", to: "a", kind: "path", minutes: null, label: "" },
      ],
    });
    expect(result.issues.join()).toContain("地图页 id 重复");
    expect(result.issues.join()).toContain("区域实体 id 重复");
    expect(result.issues.join()).toContain("区域「R」挂在不存在的页");
    expect(result.issues.join()).toContain("地点与其它实体 id 冲突");
    expect(result.issues.join()).toContain("地点 id 重复");
    expect(result.issues.join()).toContain("地点「B」挂在不存在的页");
    expect(result.issues.join()).toContain("端点没有有效地图");
    expect(result.issues.join()).toContain("端点 pin 未迁移");
    expect(result.issues.join()).toContain("指向不存在的地点");
  });
});
