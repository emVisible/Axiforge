import { describe, expect, it } from "vitest";

import { forkWorldDocument, newWorldDocument } from "./worldDefaults";

describe("newWorldDocument", () => {
  it("新世界自带一张可用的空白世界图", () => {
    const world = newWorldDocument("雾港");
    expect(world.id).toMatch(/^world:/);
    expect(world.title).toBe("雾港");
    expect(world.maps).toHaveLength(1);
    expect(world.maps[0]).toMatchObject({
      title: "世界图",
      scale: "world",
      source: "blank",
      activeLensId: "lens:physical",
      pins: [],
      routes: [],
    });
    expect(world.maps[0]?.lenses[0]?.layers[0]?.id).toBe("layer:base");
  });

  it("Fork 世界生成非官方 id 与副本标题", () => {
    const source = newWorldDocument("雾港");
    const fork = forkWorldDocument({ ...source, id: "world:official/jiaohuigang" });
    expect(fork.id).toMatch(/^world:/);
    expect(fork.id).not.toContain("official");
    expect(fork.title).toBe("雾港（副本）");
  });

  it("空标题回落到未命名世界，id 不重复", () => {
    const a = newWorldDocument("   ");
    const b = newWorldDocument("   ");
    expect(a.title).toBe("未命名世界");
    expect(a.id).not.toBe(b.id);
  });
});