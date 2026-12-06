import { describe, expect, it } from "vitest";
import {
  emptyWorldV2,
  defaultWorldLens,
  normalizeWorldV2,
  type WorldDocumentV2,
  type WorldMapV2,
} from "@axiforge/core";

import {
  addLensToMap,
  addMapToWorld,
  addPlaceToMap,
  addRoute,
  deletePlace,
  mapTrail,
  movePin,
  openSubMapForPin,
  pinStaysVisible,
  pinsInActiveLens,
  setActiveLens,
  setLayerVisibility,
  setPinVisibility,
  updateMapSettings,
  updatePlaceText,
} from "./worldMapDraft";

function worldWithMap() {
  return {
    ...emptyWorldV2("雾港"),
    maps: [{
      id: "map:world",
      title: "世界图",
      scale: "world" as const,
      parentMapId: null,
      variantOf: null,
      image: null,
      source: "blank" as const,
      defaultZoom: 1,
      lenses: [defaultWorldLens()],
      activeLensId: "lens:physical",
      pins: [],
      routes: [],
    }],
  };
}

describe("worldMapDraft", () => {
  it("放地点：实体与 pin 同时生成，坐标夹在 0–1", () => {
    const added = addPlaceToMap(worldWithMap(), "map:world", {
      entityId: "place:shop",
      pinId: "pin:shop",
      name: "回声修复店",
      x: 1.4,
      y: -0.2,
    });
    expect(added).not.toBeNull();
    if (!added) return;
    expect(added.world.entities[0]).toMatchObject({ id: "place:shop", kind: "place", name: "回声修复店" });
    expect(added.world.maps[0]?.pins[0]).toMatchObject({
      id: "pin:shop",
      entityId: "place:shop",
      x: 1,
      y: 0,
      lensId: "lens:physical",
      layerId: "layer:base",
    });
  });

  it("新增后的世界在存储归一化下不漂移", () => {
    const added = addPlaceToMap(worldWithMap(), "map:world", {
      entityId: "place:shop", pinId: "pin:shop", name: "店", x: 0.2, y: 0.3,
    });
    if (!added) throw new Error("add failed");
    expect(normalizeWorldV2(added.world).world).toEqual(added.world);
    const second = addPlaceToMap(added.world, "map:world", { entityId: "place:b", pinId: "pin:b", name: "乙", x: 0.8, y: 0.8 });
    if (!second) throw new Error("add failed");
    const routed = addRoute(second.world, "map:world", "route:1", "pin:shop", "pin:b");
    expect(normalizeWorldV2(routed).world).toEqual(routed);
  });

  it("移动/改可见性/改正文只改目标条目", () => {
    const added = addPlaceToMap(worldWithMap(), "map:world", {
      entityId: "place:shop", pinId: "pin:shop", name: "店", x: 0.2, y: 0.3,
    });
    if (!added) throw new Error("add failed");
    let world = movePin(added.world, "map:world", "pin:shop", 0.7, 0.8);
    world = setPinVisibility(world, "map:world", "pin:shop", "secret");
    world = updatePlaceText(world, "place:shop", { summary: "门边有铃。" });
    expect(world.maps[0]?.pins[0]).toMatchObject({ x: 0.7, y: 0.8, visibility: "secret" });
    expect(world.entities[0]?.summary).toBe("门边有铃。");
  });

  it("地图设置：改名、换底图、来源一起更新", () => {
    const world = updateMapSettings(worldWithMap(), "map:world", { title: "  新图  ", image: "assets/map.png", source: "upload" });
    expect(world.maps[0]).toMatchObject({ title: "新图", image: "assets/map.png", source: "upload" });
  });

  it("连线去重、拒绝自连", () => {
    const a = addPlaceToMap(worldWithMap(), "map:world", {
      entityId: "place:a", pinId: "pin:a", name: "甲", x: 0.2, y: 0.2,
    });
    if (!a) throw new Error("add failed");
    const b = addPlaceToMap(a.world, "map:world", {
      entityId: "place:b", pinId: "pin:b", name: "乙", x: 0.8, y: 0.8,
    });
    if (!b) throw new Error("add failed");
    let world = addRoute(b.world, "map:world", "route:self", "pin:a", "pin:a");
    expect(world.maps[0]?.routes).toHaveLength(0);
    world = addRoute(world, "map:world", "route:1", "pin:a", "pin:b");
    expect(world.maps[0]?.routes).toHaveLength(1);
    world = addRoute(world, "map:world", "route:2", "pin:b", "pin:a");
    expect(world.maps[0]?.routes).toHaveLength(1);
  });

  it("切换透镜只改 activeLensId，未知透镜不落库", () => {
    const root = worldWithMap().maps[0] as WorldMapV2;
    const political = {
      ...defaultWorldLens(),
      id: "lens:political",
      name: "政治",
      kind: "political" as const,
    };
    const world: WorldDocumentV2 = {
      ...worldWithMap(),
      maps: [{ ...root, lenses: [root.lenses[0]!, political] }],
    };
    const changed = setActiveLens(world, root.id, political.id);
    expect(changed.maps[0]?.activeLensId).toBe(political.id);
    const unchanged = setActiveLens(changed, root.id, "lens:missing");
    expect(unchanged.maps[0]?.activeLensId).toBe(political.id);
  });

  it("图层可见性只改目标透镜的图层", () => {
    const world = worldWithMap();
    const hidden = setLayerVisibility(world, "map:world", "lens:physical", "layer:base", false);
    expect(hidden.maps[0]?.lenses[0]?.layers[0]?.visible).toBe(false);
    const unknown = setLayerVisibility(hidden, "map:world", "lens:missing", "layer:base", true);
    expect(unknown.maps[0]?.lenses[0]?.layers[0]?.visible).toBe(false);
  });

  it("新增透镜带独立图层并自动激活；同 kind 不重复添加", () => {
    const world = worldWithMap();
    const added = addLensToMap(world, "map:world", "faction");
    if (!added) throw new Error("add lens failed");
    const map = added.world.maps[0]!;
    expect(map.lenses.map((lens) => lens.kind)).toEqual(["physical", "faction"]);
    expect(map.activeLensId).toBe(added.lensId);
    expect(map.lenses.find((lens) => lens.id === added.lensId)?.layers[0]?.id).toBe("layer:faction");

    const again = addLensToMap(added.world, "map:world", "faction");
    expect(again?.world.maps[0]?.lenses).toHaveLength(2);
    expect(again?.lensId).toBe(added.lensId);

    const root = worldWithMap().maps[0] as WorldMapV2;
    const custom: WorldMapV2 = {
      ...root,
      lenses: [{ ...defaultWorldLens(), id: "lens:faction", kind: "custom", name: "自定义" }],
    };
    const collided = addLensToMap({ ...worldWithMap(), maps: [custom] }, "map:world", "faction");
    if (!collided) throw new Error("add lens failed");
    expect(collided.lensId).toBe("lens:faction-2");
    const lensIds = collided.world.maps[0]?.lenses.map((lens) => lens.id) ?? [];
    expect(new Set(lensIds).size).toBe(2);
  });

  it("当前透镜只保留本透镜可见图层的 pin", () => {
    const root = worldWithMap().maps[0] as WorldMapV2;
    const factionLens = {
      ...defaultWorldLens(),
      id: "lens:faction",
      name: "势力",
      kind: "faction" as const,
      layers: [{ id: "layer:faction", name: "势力", visible: true, image: null, opacity: 1 }],
    };
    const map: WorldMapV2 = {
      ...root,
      lenses: [root.lenses[0]!, factionLens],
      activeLensId: factionLens.id,
      pins: [
        {
          id: "pin:place", entityId: "place:1", x: 0.2, y: 0.2,
          lensId: "lens:physical", layerId: "layer:base", visibility: "reader",
        },
        {
          id: "pin:faction", entityId: "faction:1", x: 0.8, y: 0.8,
          lensId: factionLens.id, layerId: "layer:faction", visibility: "reader",
        },
      ],
    };
    expect(pinsInActiveLens(map).map((pin) => pin.id)).toEqual(["pin:faction"]);
    const hidden: WorldMapV2 = {
      ...map,
      lenses: [root.lenses[0]!, { ...factionLens, layers: [{ ...factionLens.layers[0]!, visible: false }] }],
    };
    expect(pinsInActiveLens(hidden)).toEqual([]);
  });

  it("换透镜/图层后选中的 pin 是否还在，只有还在才保留选中", () => {
    const root = worldWithMap().maps[0] as WorldMapV2;
    const factionLens = {
      ...defaultWorldLens(),
      id: "lens:faction",
      name: "势力",
      kind: "faction" as const,
      layers: [{ id: "layer:faction", name: "势力", visible: true, image: null, opacity: 1 }],
    };
    const map: WorldMapV2 = {
      ...root,
      lenses: [root.lenses[0]!, factionLens],
      pins: [
        {
          id: "pin:place", entityId: "place:1", x: 0.2, y: 0.2,
          lensId: "lens:physical", layerId: "layer:base", visibility: "reader",
        },
        {
          id: "pin:faction", entityId: "faction:1", x: 0.8, y: 0.8,
          lensId: factionLens.id, layerId: "layer:faction", visibility: "reader",
        },
      ],
    };
    expect(pinStaysVisible(map, "pin:place")).toBe(true);
    expect(pinStaysVisible(map, null)).toBe(false);
    expect(pinStaysVisible(map, "pin:missing")).toBe(false);
    expect(pinStaysVisible({ ...map, activeLensId: factionLens.id }, "pin:place")).toBe(false);
    expect(pinStaysVisible({ ...map, activeLensId: factionLens.id }, "pin:faction")).toBe(true);

    const hidden: WorldMapV2 = {
      ...map,
      lenses: [root.lenses[0]!, { ...factionLens, layers: [{ ...factionLens.layers[0]!, visible: false }] }],
    };
    expect(pinStaysVisible({ ...hidden, activeLensId: factionLens.id }, "pin:faction")).toBe(false);
  });

  it("地图父链返回根→当前，断链与环不会无限循环", () => {
    const root = worldWithMap().maps[0] as WorldMapV2;
    const city: WorldMapV2 = {
      ...root, id: "map:city", title: "旧城区", scale: "city", parentMapId: root.id,
    };
    const shop: WorldMapV2 = {
      ...city, id: "map:shop", title: "店内", scale: "interior", parentMapId: city.id,
    };
    const world: WorldDocumentV2 = { ...worldWithMap(), maps: [root, city, shop] };
    expect(mapTrail(world, shop.id).map((map) => map.id)).toEqual([root.id, city.id, shop.id]);
    expect(mapTrail(world, "map:missing")).toEqual([]);

    const broken: WorldMapV2 = { ...shop, parentMapId: "map:missing" };
    expect(mapTrail({ ...world, maps: [root, broken] }, broken.id).map((map) => map.id)).toEqual([broken.id]);

    const a: WorldMapV2 = { ...city, id: "map:a", parentMapId: "map:b" };
    const b: WorldMapV2 = { ...city, id: "map:b", parentMapId: "map:a" };
    expect(mapTrail({ ...world, maps: [a, b] }, a.id)).toHaveLength(2);
  });

  it("删地点清掉所有地图投影与相关路线", () => {
    const a = addPlaceToMap(worldWithMap(), "map:world", {
      entityId: "place:a", pinId: "pin:a", name: "甲", x: 0.2, y: 0.2,
    });
    if (!a) throw new Error("add failed");
    const b = addPlaceToMap(a.world, "map:world", {
      entityId: "place:b", pinId: "pin:b", name: "乙", x: 0.8, y: 0.8,
    });
    if (!b) throw new Error("add failed");
    let world = addRoute(b.world, "map:world", "route:1", "pin:a", "pin:b");
    world = deletePlace(world, "place:a");
    expect(world.entities.map((entity) => entity.id)).toEqual(["place:b"]);
    expect(world.maps[0]?.pins.map((pin) => pin.id)).toEqual(["pin:b"]);
    expect(world.maps[0]?.routes).toHaveLength(0);
  });

  it("新建地图：默认带地理透镜，id 撞车与父图缺失都不落库", () => {
    const created = addMapToWorld(worldWithMap(), { mapId: "map:city", title: "  ", scale: "city" });
    if (!created) throw new Error("add map failed");
    const map = created.world.maps[1]!;
    expect(map).toMatchObject({
      id: "map:city",
      title: "城市图",
      scale: "city",
      parentMapId: null,
      source: "blank",
      activeLensId: "lens:physical",
    });
    expect(map.lenses[0]?.layers[0]?.id).toBe("layer:base");
    expect(normalizeWorldV2(created.world).world).toEqual(created.world);

    expect(addMapToWorld(created.world, { mapId: "map:city", title: "重复", scale: "city" })).toBeNull();
    expect(addMapToWorld(created.world, { mapId: "map:x", title: "孤图", scale: "city", parentMapId: "map:missing" })).toBeNull();
  });

  it("从 pin 开子图：父 pin 记 opensMapId，父链接上，已有子图时拒绝", () => {
    const added = addPlaceToMap(worldWithMap(), "map:world", {
      entityId: "place:shop", pinId: "pin:shop", name: "回声修复店", x: 0.4, y: 0.4,
    });
    if (!added) throw new Error("add failed");
    const opened = openSubMapForPin(added.world, "map:world", "pin:shop", { mapId: "map:shop", scale: "interior" });
    if (!opened) throw new Error("open sub map failed");
    const child = opened.world.maps[1]!;
    expect(child).toMatchObject({ id: "map:shop", title: "回声修复店", scale: "interior", parentMapId: "map:world" });
    expect(opened.world.maps[0]?.pins[0]?.opensMapId).toBe("map:shop");
    expect(mapTrail(opened.world, "map:shop").map((map) => map.id)).toEqual(["map:world", "map:shop"]);
    expect(normalizeWorldV2(opened.world).world).toEqual(opened.world);

    expect(openSubMapForPin(opened.world, "map:world", "pin:shop", { mapId: "map:other", scale: "city" })).toBeNull();
    expect(openSubMapForPin(opened.world, "map:world", "pin:missing", { mapId: "map:other", scale: "city" })).toBeNull();
  });
});