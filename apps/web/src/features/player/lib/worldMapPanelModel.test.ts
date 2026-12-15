import { describe, expect, it } from "vitest";
import {
  defaultWorldLens,
  emptyWorldV2,
  emptyWorldReaderState,
  type WorldDocumentV2,
  type WorldMapV2,
} from "@axiforge/core";
import { knownPinsOf, knownRoutesOf, pickReaderMap } from "./worldMapPanelModel";

function map(id: string, title: string, pins: WorldMapV2["pins"], routes: WorldMapV2["routes"] = []): WorldMapV2 {
  const lens = defaultWorldLens();
  return {
    id,
    title,
    scale: "city",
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

const PIN_A = { id: "pin:a", entityId: "ent:a", x: 0.2, y: 0.2, visibility: "reader" as const };
const PIN_B = { id: "pin:b", entityId: "ent:b", x: 0.6, y: 0.6, visibility: "reader" as const };
const PIN_SECRET = { id: "pin:s", entityId: "ent:s", x: 0.9, y: 0.9, visibility: "secret" as const };

function world(): WorldDocumentV2 {
  return {
    ...emptyWorldV2("雾港"),
    id: "world:x",
    entities: [
      { id: "ent:a", kind: "place", name: "灯塔", summary: "" },
      { id: "ent:b", kind: "place", name: "码头", summary: "" },
      { id: "ent:s", kind: "place", name: "暗巷", summary: "" },
    ],
    maps: [
      map("map:world", "总图", [PIN_A]),
      map("map:town", "镇子", [PIN_A, PIN_B, PIN_SECRET], [
        { id: "route:1", fromPinId: "pin:a", toPinId: "pin:b", kind: "road" },
        { id: "route:2", fromPinId: "pin:b", toPinId: "pin:s", kind: "path" },
      ]),
    ],
  };
}

describe("阅读器地图面板取数", () => {
  it("有焦点时按 id 或标题选图；没命中时落在有点亮的那张，全空时第一张", () => {
    const w = world();
    const empty = emptyWorldReaderState(w.id);
    expect(pickReaderMap(w, empty, "镇子")?.id).toBe("map:town");
    expect(pickReaderMap(w, empty, "map:world")?.id).toBe("map:world");
    expect(pickReaderMap(w, empty, "不存在")?.id).toBe("map:world");

    const someProgress = { ...empty, known: { "map:town": ["pin:a"] } };
    expect(pickReaderMap(w, someProgress, null)?.id).toBe("map:town");
  });

  it("只给已发现的点：未发现与秘密点都不出现", () => {
    const w = world();
    const town = w.maps[1]!;
    expect(knownPinsOf(town, emptyWorldReaderState(w.id))).toEqual([]);

    const partial = { ...emptyWorldReaderState(w.id), known: { "map:town": ["pin:a", "pin:s"] } };
    const pins = knownPinsOf(town, partial);
    // pin:s 虽然在 known 里，但它是秘密点，读者视角不成立
    expect(pins.map((pin) => pin.id)).toEqual(["pin:a"]);
  });

  it("路线只在两端都已知时才画", () => {
    const w = world();
    const town = w.maps[1]!;
    const onlyA = knownPinsOf(town, {
      ...emptyWorldReaderState(w.id),
      known: { "map:town": ["pin:a"] },
    });
    expect(knownRoutesOf(town, onlyA)).toEqual([]);

    const both = knownPinsOf(town, {
      ...emptyWorldReaderState(w.id),
      known: { "map:town": ["pin:a", "pin:b"] },
    });
    expect(knownRoutesOf(town, both).map((route) => route.id)).toEqual(["route:1"]);
  });
});
