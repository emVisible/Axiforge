import { describe, expect, it } from "vitest";
import {
  clampRelationshipValues,
  recordRelationChanges,
  startingVariables,
} from "./engineRelations";
import { emptyVariables, type StoryPackage } from "./ir";
import { emptyRelationsMeta } from "./relationMeta";

const relations = {
  ...emptyRelationsMeta(),
  pairs: [
    { id: "c1.player", from: "c1", to: "player", initial: { trust: 2 }, notes: "" },
  ],
};

const pkg = { relations } as unknown as StoryPackage;

describe("关系运行时", () => {
  it("开局写入注册表初值；越界增量按 min/max 截断", () => {
    const vars = startingVariables(pkg);
    expect(vars.relationships.c1?.player).toMatchObject({ closeness: 1, trust: 2 });
    vars.relationships.c1!.player!.trust = 99;
    const clamped = clampRelationshipValues(vars, relations);
    expect(clamped.relationships.c1?.player?.trust).toBe(5);
    expect(vars.relationships.c1?.player?.trust).toBe(99);
  });

  it("只记录数值变化，并把前后值与增量写进事件", () => {
    const events = recordRelationChanges(
      { c1: { player: { trust: 2, closeness: 1 } } },
      { c1: { player: { trust: 3, closeness: 1 } } },
      "beat-1",
    );
    expect(events).toEqual([
      { beatId: "beat-1", from: "c1", to: "player", field: "trust", before: 2, after: 3, delta: 1 },
    ]);
    expect(
      recordRelationChanges({}, { c1: { player: { trust: 1 } } }, "beat-2")[0]?.before,
    ).toBeNull();
    const [clamped] = recordRelationChanges(
      { c1: { player: { trust: 4 } } },
      { c1: { player: { trust: 5 } } },
      "beat-3",
      [],
      { c1: { player: { trust: 6 } } },
    );
    expect(clamped).toMatchObject({ delta: 1, clamped: true });
  });

  it("没有注册表时原样返回，不凭空造关系桶", () => {
    const vars = emptyVariables();
    expect(clampRelationshipValues(vars, undefined)).toBe(vars);
    expect(startingVariables({} as StoryPackage).relationships).toEqual({});
  });
});
