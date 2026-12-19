import { describe, expect, it } from "vitest";
import {
  defaultWorldLens,
  emptyWorldV2,
  type WorldDocumentV2,
  type WorldMapV2,
} from "./worldV2";
import { toPublicWorld } from "./worldV2Public";
import { validateWorldV2 } from "./worldV2Validate";

function map(
  id: string,
  pins: WorldMapV2["pins"],
  routes: WorldMapV2["routes"] = [],
): WorldMapV2 {
  const lens = defaultWorldLens();
  return {
    id,
    title: id,
    scale: id === "map:world" ? "world" : "interior",
    parentMapId: null,
    variantOf: null,
    image: null,
    source: "blank",
    defaultZoom: 1,
    lenses: [lens],
    activeLensId: lens.id,
    pins,
    routes,
  };
}

const PIN_A = { id: "pin:a", entityId: "ent:lighthouse", x: 0.2, y: 0.2, visibility: "reader" as const };
const PIN_B = { id: "pin:b", entityId: "ent:lore", x: 0.6, y: 0.2, visibility: "reader" as const };
const PIN_SECRET = { id: "pin:s", entityId: "ent:secretRegion", x: 0.5, y: 0.5, visibility: "secret" as const };
const PIN_AUTHOR = { id: "pin:x", entityId: "ent:lore", x: 0.8, y: 0.8, visibility: "author" as const };
const PIN_INNER = { id: "pin:c", entityId: "ent:lighthouse", x: 0.3, y: 0.3, visibility: "reader" as const };
const PIN_INNER_SECRET = { id: "pin:d", entityId: "ent:secretRegion", x: 0.7, y: 0.7, visibility: "secret" as const };

function sample(): WorldDocumentV2 {
  return {
    ...emptyWorldV2("雾港"),
    access: "private",
    entities: [
      {
        id: "ent:lighthouse",
        kind: "place",
        name: "灯塔",
        summary: "公开地点",
        refs: { regions: ["ent:secretRegion"] },
      },
      { id: "ent:secretRegion", kind: "region", name: "暗区", summary: "只挂在秘密 pin 上" },
      { id: "ent:lore", kind: "lore", name: "传说", summary: "纯词条" },
    ],
    maps: [
      map(
        "map:world",
        [PIN_A, PIN_B, PIN_SECRET, PIN_AUTHOR],
        [
          { id: "route:r1", fromPinId: "pin:a", toPinId: "pin:b", kind: "road" },
          { id: "route:r2", fromPinId: "pin:a", toPinId: "pin:s", kind: "path" },
          { id: "route:s1", fromPinId: "pin:a", toPinId: "pin:b", kind: "sea", visibility: "secret" },
          { id: "route:r3", fromPinId: "pin:a", toPinId: "pin:b", kind: "rail", visibility: "reader" },
          { id: "route:cross-ok", fromPinId: "pin:a", toPinId: "pin:c", kind: "path", toMapId: "map:inside" },
          { id: "route:cross-secret", fromPinId: "pin:a", toPinId: "pin:d", kind: "path", toMapId: "map:inside" },
        ],
      ),
      map(
        "map:inside",
        [PIN_INNER, PIN_INNER_SECRET],
        [{ id: "route:i1", fromPinId: "pin:c", toPinId: "pin:d", kind: "portal" }],
      ),
    ],
  };
}

describe("公开视图 toPublicWorld", () => {
  it("剥掉 secret / author 的 pin、只挂它们的实体，并清掉别人对它的引用", () => {
    const original = sample();
    const result = toPublicWorld(original);

    expect(result.removedPins).toBe(3);
    expect(result.removedEntities).toBe(1);
    expect(result.world.entities.map((e) => e.id).sort()).toEqual(["ent:lighthouse", "ent:lore"]);
    expect(result.world.entities.find((e) => e.id === "ent:lighthouse")?.refs?.regions).toEqual([]);
    expect(result.world.access).toBe("public");

    const worldMap = result.world.maps.find((m) => m.id === "map:world")!;
    expect(worldMap.pins.map((p) => p.id)).toEqual(["pin:a", "pin:b"]);
    expect(worldMap.routes.map((r) => r.id)).toEqual(["route:r1", "route:r3", "route:cross-ok"]);
    const inner = result.world.maps.find((m) => m.id === "map:inside")!;
    expect(inner.pins.map((p) => p.id)).toEqual(["pin:c"]);
    expect(inner.routes).toEqual([]);

    // 原对象不被改写
    expect(original.access).toBe("private");
    expect(original.maps[0]!.pins).toHaveLength(4);
    expect(original.entities).toHaveLength(3);
  });

  it("公开视图仍然通过校验（不留悬空路线 / 实体引用）", () => {
    const result = toPublicWorld(sample());
    const errors = validateWorldV2(result.world).filter((issue) => issue.level === "error");
    expect(errors).toEqual([]);
  });

  it("没有秘密内容的世界：只把 access 记为 public，不删东西", () => {
    const world: WorldDocumentV2 = {
      ...emptyWorldV2("干净世界"),
      access: "private",
      entities: [{ id: "ent:a", kind: "place", name: "甲", summary: "" }],
      maps: [map("map:world", [PIN_A])],
    };
    const result = toPublicWorld(world);
    expect(result.removedPins).toBe(0);
    expect(result.removedEntities).toBe(0);
    expect(result.world.access).toBe("public");
    expect(result.world.maps[0]!.pins).toHaveLength(1);
  });
});
