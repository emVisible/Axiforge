import { describe, expect, it } from "vitest";
import {
  defaultWorldLens,
  emptyWorldV2,
  type WorldDocumentV2,
  type WorldMapV2,
} from "./worldV2";
import { emptyWorldReaderState } from "./worldReaderState";
import { pinMatchesTarget, revealByTarget, revealedBy } from "./worldReaderReveal";

function mapWith(pins: WorldMapV2["pins"], routes: WorldMapV2["routes"] = []): WorldMapV2 {
  const lens = defaultWorldLens();
  return {
    id: "map:town",
    title: "镇子",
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

function worldWith(map: WorldMapV2, entityNames: Record<string, string>): WorldDocumentV2 {
  return {
    ...emptyWorldV2("测试世界"),
    id: "world:test",
    entities: Object.entries(entityNames).map(([id, name]) => ({
      id,
      kind: "place" as const,
      name,
      summary: "",
    })),
    maps: [map],
  };
}

const PIN_A = {
  id: "pin:a",
  entityId: "ent:a",
  x: 0.2,
  y: 0.2,
  visibility: "reader" as const,
};
const PIN_B = {
  id: "pin:b",
  entityId: "ent:b",
  x: 0.6,
  y: 0.6,
  visibility: "reader" as const,
};

describe("读者揭示：目标匹配与传递", () => {
  it("按 pin id、pin 标签、实体 id/名字都能命中", () => {
    const world = worldWith(mapWith([PIN_A, { ...PIN_B, label: "老码头" }]), {
      "ent:a": "灯塔",
      "ent:b": "码头",
    });
    const byPin = world.maps[0]!.pins[0]!;
    expect(pinMatchesTarget(world, byPin, "pin:a")).toBe(true);
    expect(pinMatchesTarget(world, byPin, "ent:a")).toBe(true);
    expect(pinMatchesTarget(world, byPin, "灯塔")).toBe(true);

    const labeled = world.maps[0]!.pins[1]!;
    expect(pinMatchesTarget(world, labeled, "老码头")).toBe(true);
    expect(pinMatchesTarget(world, labeled, "不存在的地方")).toBe(false);
  });

  it("到达一个点会顺带揭示读者视野内的对端", () => {
    const map = mapWith(
      [PIN_A, PIN_B],
      [{ id: "route:1", fromPinId: "pin:a", toPinId: "pin:b", kind: "road" }],
    );
    expect(revealedBy(map, "pin:a").sort()).toEqual(["pin:a", "pin:b"]);
  });

  it("@map goto 用实体名命中：状态只多出这一格，且不返回新状态时引用相等", () => {
    const map = mapWith(
      [PIN_A, PIN_B],
      [{ id: "route:1", fromPinId: "pin:a", toPinId: "pin:b", kind: "road" }],
    );
    const world = worldWith(map, { "ent:a": "灯塔", "ent:b": "码头" });
    const start = emptyWorldReaderState(world.id);

    const hit = revealByTarget(world, start, "灯塔");
    expect(hit.hits).toHaveLength(1);
    expect([...(hit.state.known["map:town"] ?? [])].sort()).toEqual(["pin:a", "pin:b"]);

    const miss = revealByTarget(world, hit.state, "不存在的名字");
    expect(miss.hits).toEqual([]);
    // 引用相等：调用方据此判断「这条指令没命中」，不必深比结构
    expect(miss.state).toBe(hit.state);
  });

  it("秘密 pin 不参与匹配，也不会被顺带点亮", () => {
    const secret = { ...PIN_B, visibility: "secret" as const };
    const map = mapWith(
      [PIN_A, secret],
      [{ id: "route:1", fromPinId: "pin:a", toPinId: "pin:b", kind: "road" }],
    );
    const world = worldWith(map, { "ent:a": "灯塔", "ent:b": "码头" });

    const hit = revealByTarget(world, emptyWorldReaderState(world.id), "码头");
    expect(hit.hits).toEqual([]);

    const arrive = revealByTarget(world, emptyWorldReaderState(world.id), "灯塔");
    expect(arrive.state.known["map:town"]).toEqual(["pin:a"]);
  });

  it("点在别的透镜上：当前透镜看不到就不命中", () => {
    const map = mapWith([{ ...PIN_A, lensId: "lens:faction" }]);
    const world = worldWith(map, { "ent:a": "灯塔" });
    expect(revealByTarget(world, emptyWorldReaderState(world.id), "灯塔").hits).toEqual([]);
  });
});
