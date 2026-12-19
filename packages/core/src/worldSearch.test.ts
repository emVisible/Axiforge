import { describe, expect, it } from "vitest";
import {
  defaultWorldLens,
  emptyWorldV2,
  type WorldDocumentV2,
} from "./worldV2";
import { searchWorld } from "./worldSearch";

function sample(): WorldDocumentV2 {
  const lens = defaultWorldLens();
  const other = { ...lens, id: "lens:political", name: "势力" };
  return {
    ...emptyWorldV2("雾港"),
    entities: [
      { id: "ent:lighthouse", kind: "place", name: "灯塔", summary: "港口最高的塔", tags: ["导航"] },
      { id: "ent:tide", kind: "faction", name: "潮汐会", summary: "管泊位的旧势力", body: "成立于潮汛年" },
    ],
    maps: [
      {
        id: "map:world",
        title: "雾港总图",
        scale: "world",
        parentMapId: null,
        variantOf: null,
        image: null,
        source: "blank",
        defaultZoom: 1,
        lenses: [lens, other],
        activeLensId: lens.id,
        pins: [
          {
            id: "pin:lighthouse",
            entityId: "ent:lighthouse",
            x: 0.2,
            y: 0.2,
            label: null,
            visibility: "reader",
          },
        ],
        routes: [],
      },
    ],
  };
}

describe("世界内检索", () => {
  it("空查询返回空清单", () => {
    expect(searchWorld(sample(), "  ")).toEqual([]);
  });

  it("按精确名 → 前缀 → 包含 → 摘要/正文/标签 排序", () => {
    const hits = searchWorld(sample(), "灯塔");
    expect(hits[0]!.kind).toBe("entity");
    expect(hits[0]!.id).toBe("ent:lighthouse");
    // 地点投影命中同名实体，显示名取实体名
    const pinHit = hits.find((hit) => hit.kind === "pin");
    expect(pinHit?.title).toBe("灯塔");
    expect(pinHit?.mapId).toBe("map:world");
    expect(pinHit?.pinId).toBe("pin:lighthouse");
  });

  it("摘要、正文与标签都能命中", () => {
    expect(searchWorld(sample(), "泊位")[0]?.id).toBe("ent:tide");
    expect(searchWorld(sample(), "潮汛年")[0]?.id).toBe("ent:tide");
    expect(searchWorld(sample(), "导航")[0]?.id).toBe("ent:lighthouse");
  });

  it("地图与透镜可单独检索；limit 会截断", () => {
    const maps = searchWorld(sample(), "雾港", { kinds: ["map"] });
    expect(maps).toHaveLength(1);
    expect(maps[0]!.subtitle).toContain("1 个地点");

    const lenses = searchWorld(sample(), "势力", { kinds: ["lens"] });
    expect(lenses[0]!.id).toBe("lens:political");
    expect(lenses[0]!.mapId).toBe("map:world");

    expect(searchWorld(sample(), "灯", { limit: 1 })).toHaveLength(1);
  });
});
