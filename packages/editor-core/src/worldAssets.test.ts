import { describe, expect, it } from "vitest";
import {
  defaultWorldLens,
  emptyWorldV2,
  type WorldDocumentV2,
} from "@axiforge/core";
import { remapWorldAssetRefs, worldAssetRefs } from "./worldAssets";

function sample(): WorldDocumentV2 {
  const lens = {
    ...defaultWorldLens(),
    layers: [
      { id: "layer:base", name: "底图", visible: true, image: "assets/base.png", opacity: 1 },
      { id: "layer:extra", name: "叠层", visible: true, image: "assets/extra.png", opacity: 1 },
    ],
  };
  return {
    ...emptyWorldV2("雾港"),
    entities: [
      { id: "ent:a", kind: "place", name: "灯塔", summary: "", icon: "assets/ent.png" },
      { id: "ent:b", kind: "place", name: "码头", summary: "", icon: "/uploads/pin.png" },
    ],
    maps: [
      {
        id: "map:world",
        title: "总图",
        scale: "world",
        parentMapId: null,
        variantOf: null,
        image: "assets/map.png",
        source: "upload",
        defaultZoom: 1,
        lenses: [lens],
        activeLensId: lens.id,
        pins: [
          {
            id: "pin:a",
            entityId: "ent:a",
            x: 0.2,
            y: 0.2,
            icon: "assets/pin.png",
            visibility: "reader",
          },
        ],
        routes: [],
      },
    ],
  };
}

describe("世界素材引用", () => {
  it("收集：只收本地素材（底图/图层图/pin 图标/实体图标），去重保序，直接 URL 不算", () => {
    expect(worldAssetRefs(sample())).toEqual([
      "assets/map.png",
      "assets/base.png",
      "assets/extra.png",
      "assets/pin.png",
      "assets/ent.png",
    ]);
  });

  it("重映射：四处引用都按映射改写，未命中保持原样，不改写入参", () => {
    const original = sample();
    const next = remapWorldAssetRefs(original, {
      "assets/map.png": "assets/new-map.png",
      "assets/pin.png": "assets/new-pin.png",
      "assets/ent.png": "assets/new-ent.png",
    });
    const map = next.maps[0]!;
    expect(map.image).toBe("assets/new-map.png");
    expect(map.pins[0]!.icon).toBe("assets/new-pin.png");
    expect(next.entities[0]!.icon).toBe("assets/new-ent.png");
    // 未命中的保持原样
    expect(map.lenses[0]!.layers[0]!.image).toBe("assets/base.png");
    expect(next.entities[1]!.icon).toBe("/uploads/pin.png");
    // 原文档未被改写
    expect(original.maps[0]!.image).toBe("assets/map.png");
    expect(original.maps[0]!.pins[0]!.icon).toBe("assets/pin.png");
  });

  it("空映射/没有命中时原样返回同一个对象", () => {
    const world = sample();
    expect(remapWorldAssetRefs(world, {})).toBe(world);
    expect(remapWorldAssetRefs(world, { "assets/other.png": "assets/x.png" })).toBe(world);
  });
});
