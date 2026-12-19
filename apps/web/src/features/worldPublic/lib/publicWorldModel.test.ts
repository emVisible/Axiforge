import { describe, expect, it } from "vitest";
import {
  defaultWorldLens,
  emptyWorldV2,
  type WorldDocumentV2,
  type WorldEntityV2,
  type WorldMapV2,
} from "@axiforge/core";
import {
  groupPublicEntities,
  isPublicPageVisible,
  pickPublicMap,
  publicPageViewOf,
} from "./publicWorldModel";

function entity(
  id: string,
  kind: WorldEntityV2["kind"],
  name: string,
  summary = "",
): WorldEntityV2 {
  return { id, kind, name, summary };
}

function map(id: string, pins: WorldMapV2["pins"], title = id): WorldMapV2 {
  const lens = defaultWorldLens();
  return {
    id,
    title,
    scale: "world",
    parentMapId: null,
    variantOf: null,
    image: null,
    source: "blank",
    defaultZoom: 1,
    lenses: [lens],
    activeLensId: lens.id,
    pins,
    routes: [],
  };
}

function sample(access: WorldDocumentV2["access"] = "public"): WorldDocumentV2 {
  return {
    ...emptyWorldV2("雾港"),
    access,
    entities: [
      entity("ent:lighthouse", "place", "灯塔"),
      entity("ent:lore", "lore", "潮汐传说"),
      entity("ent:secret", "place", "暗巷"),
    ],
    maps: [
      map("map:empty", []),
      map("map:world", [
        { id: "pin:a", entityId: "ent:lighthouse", x: 0.3, y: 0.3, visibility: "reader" },
        { id: "pin:s", entityId: "ent:secret", x: 0.6, y: 0.6, visibility: "secret" },
      ]),
    ],
  };
}

describe("公开世界页模型", () => {
  it("访问门禁：私有世界返回 null；公开与链接可见才给公开视图", () => {
    expect(isPublicPageVisible("private")).toBe(false);
    expect(isPublicPageVisible("unlisted")).toBe(true);
    expect(isPublicPageVisible("public")).toBe(true);

    expect(publicPageViewOf(sample("private"))).toBeNull();
    expect(publicPageViewOf(sample("unlisted"))?.world.access).toBe("public");
  });

  it("公开视图剥掉秘密 pin 与只挂在它上的实体，并带回剥离计数", () => {
    const original = sample("unlisted");
    const view = publicPageViewOf(original);
    if (!view) throw new Error("链接可见的世界应该能出公开视图");

    const worldMap = view.world.maps.find((item) => item.id === "map:world")!;
    expect(worldMap.pins.map((pin) => pin.id)).toEqual(["pin:a"]);
    expect(view.world.entities.map((item) => item.id)).toEqual([
      "ent:lighthouse",
      "ent:lore",
    ]);
    expect(view.stripped).toEqual({ pins: 1, routes: 0, entities: 1 });
    // 原文档不被改写
    expect(original.access).toBe("unlisted");
    expect(original.maps[1]!.pins).toHaveLength(2);
  });

  it("选图：URL 指定有效就用它；否则第一张有公开 pin 的图；再否则第一张；无图 null", () => {
    const world = publicPageViewOf(sample())!.world;

    expect(pickPublicMap(world, "map:empty")?.id).toBe("map:empty");
    expect(pickPublicMap(world, "map:missing")?.id).toBe("map:world");
    expect(pickPublicMap(world)?.id).toBe("map:world");

    const noReaderPins: WorldDocumentV2 = {
      ...world,
      maps: [map("map:only-empty", [])],
    };
    expect(pickPublicMap(noReaderPins)?.id).toBe("map:only-empty");
    expect(pickPublicMap({ ...world, maps: [] })).toBeNull();
  });

  it("词条分组：按固定类型顺序，空组不出现，组内保持原顺序", () => {
    const groups = groupPublicEntities([
      entity("ent:lore-1", "lore", "传说一"),
      entity("ent:place-1", "place", "灯塔"),
      entity("ent:lore-2", "lore", "传说二"),
      entity("ent:faction-1", "faction", "潮汐会"),
    ]);
    expect(groups.map((group) => group.kind)).toEqual(["place", "faction", "lore"]);
    expect(groups[2]!.entities.map((item) => item.id)).toEqual(["ent:lore-1", "ent:lore-2"]);
  });
});
