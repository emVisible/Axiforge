import { describe, expect, it } from "vitest";

import { defaultWorldLens, type WorldMapV2, type WorldPinV2 } from "@axiforge/core";

import {
  readerPinsOf,
  readerRoutesOf,
  revealPin,
  revealedBy,
  startPinOf,
} from "./worldReaderDiscovery";

function pin(id: string, patch: Partial<WorldPinV2> = {}): WorldPinV2 {
  return {
    id,
    entityId: `place:${id}`,
    x: 0.5,
    y: 0.5,
    lensId: "lens:physical",
    layerId: "layer:base",
    visibility: "reader",
    ...patch,
  };
}

function fixture(): WorldMapV2 {
  return {
    id: "map:city",
    title: "交汇港",
    scale: "city",
    parentMapId: null,
    variantOf: null,
    image: null,
    source: "blank",
    defaultZoom: 1,
    lenses: [
      defaultWorldLens(),
      {
        ...defaultWorldLens(),
        id: "lens:faction",
        kind: "faction",
        name: "势力",
        layers: [{ id: "layer:faction", name: "势力", visible: true, image: null, opacity: 1 }],
      },
    ],
    activeLensId: "lens:physical",
    pins: [
      pin("pin:shop"),
      pin("pin:dock"),
      pin("pin:secret", { visibility: "secret" }),
      pin("pin:draft", { visibility: "author" }),
      pin("pin:guild", { lensId: "lens:faction", layerId: "layer:faction" }),
    ],
    routes: [
      { id: "route:1", fromPinId: "pin:shop", toPinId: "pin:dock", kind: "path" },
      { id: "route:2", fromPinId: "pin:shop", toPinId: "pin:secret", kind: "path", visibility: "secret" },
      { id: "route:3", fromPinId: "pin:shop", toPinId: "pin:guild", kind: "path", visibility: "reader" },
      { id: "route:4", fromPinId: "pin:dock", toPinId: "pin:draft", kind: "path", visibility: "author" },
    ],
  };
}

describe("worldReaderDiscovery", () => {
  it("读者只看得到当前透镜可见图层里的公开 pin", () => {
    const map = fixture();
    expect(readerPinsOf(map).map((item) => item.id)).toEqual(["pin:shop", "pin:dock"]);
    expect(startPinOf(map)?.id).toBe("pin:shop");

    const hiddenLayer: WorldMapV2 = {
      ...map,
      lenses: [
        { ...map.lenses[0]!, layers: [{ ...map.lenses[0]!.layers[0]!, visible: false }] },
        map.lenses[1]!,
      ],
    };
    expect(readerPinsOf(hiddenLayer)).toEqual([]);
    expect(startPinOf(hiddenLayer)).toBeNull();

    const faction: WorldMapV2 = { ...map, activeLensId: "lens:faction" };
    expect(readerPinsOf(faction).map((item) => item.id)).toEqual(["pin:guild"]);
  });

  it("作者路线与秘密路线都不进读者路线", () => {
    expect(readerRoutesOf(fixture()).map((route) => route.id)).toEqual(["route:1", "route:3"]);
  });

  it("揭示只沿读者路线走到公开 pin，秘密与作者档一律不露", () => {
    const map = fixture();
    expect(revealedBy(map, "pin:shop").sort()).toEqual(["pin:dock", "pin:shop"]);
    expect(revealedBy(map, "pin:dock")).toEqual(["pin:dock", "pin:shop"]);
    expect(revealedBy(map, "pin:secret")).toEqual([]);
    // 势力透镜的 pin 在地理透镜下不可见，跨透镜路线不参与揭示
    expect(revealedBy(map, "pin:guild")).toEqual([]);
    expect(revealedBy({ ...map, activeLensId: "lens:faction" }, "pin:guild")).toEqual(["pin:guild"]);
  });

  it("revealPin 不改写入参，也不丢已有发现", () => {
    const map = fixture();
    const known = new Set(["pin:shop", "pin:stale"]);
    const next = revealPin(map, known, "pin:dock");
    expect([...next].sort()).toEqual(["pin:dock", "pin:shop", "pin:stale"]);
    expect([...known]).toEqual(["pin:shop", "pin:stale"]);
    expect(next.size === known.size).toBe(false);
    expect(revealPin(map, next, "pin:dock").size).toBe(next.size);
  });
});
