import { describe, expect, it } from "vitest";
import {
  canonicalizeRelationshipKeys,
  defaultRelationDimensions,
  emptyRelationsMeta,
  initialRelationshipValues,
  normalizeRelationsMeta,
  relationBandLabel,
  relationCompileContext,
  relationsFromPlayMeta,
  type RelationsMeta,
} from "./relationMeta";

describe("关系注册表容错", () => {
  it("非对象/缺维度/重复维度都给出显式 fallback 或 issue", () => {
    expect(normalizeRelationsMeta(null)).toEqual({ relations: null, issues: [] });
    expect(normalizeRelationsMeta("x").relations).toBeNull();
    expect(normalizeRelationsMeta({ dimensions: [] }).relations?.dimensions).toHaveLength(2);
    const bad = normalizeRelationsMeta({
      dimensions: [
        null,
        { id: "", label: "" },
        { id: "a", label: "甲", min: 1, max: 1 },
        { id: "ok", label: "乙", min: 0, max: 5, default: 99, bands: [null, { max: 2, label: "" }, { max: 9, label: "高" }] },
        { id: "ok", label: "重复" },
      ],
    });
    expect(bad.relations?.dimensions).toHaveLength(1);
    expect(bad.relations?.dimensions[0]).toMatchObject({ id: "ok", default: 5, bands: [{ max: 5, label: "高" }] });
    expect(bad.issues.length).toBeGreaterThan(3);
  });

  it("维度超过 3 个只提示，不拒绝作品", () => {
    const dimensions = defaultRelationDimensions().concat(
      { id: "third", label: "第三", min: 0, max: 5, default: 0, bands: [] },
      { id: "fourth", label: "第四", min: 0, max: 5, default: 0, bands: [] },
    );
    const { relations, issues } = normalizeRelationsMeta({ dimensions });
    expect(relations?.dimensions).toHaveLength(4);
    expect(issues.some((issue) => issue.includes("2–3"))).toBe(true);
  });

  it("关系对坏形状被跳过，初值按维度截断；重复对只留一条", () => {
    const { relations, issues } = normalizeRelationsMeta({
      dimensions: defaultRelationDimensions(),
      pairs: [
        null,
        { from: "a" },
        { from: "a", to: "a" },
        { from: "a", to: "player", initial: { trust: 99, unknown: 2, closeness: NaN, extra: "x" } },
        { id: "dup", from: "a", to: "player" },
        { id: "dup", from: "b", to: "player" },
      ],
    });
    expect(relations?.pairs).toHaveLength(2);
    expect(relations?.pairs[0]?.id).toBe("a.player");
    expect(relations?.pairs[0]?.initial).toEqual({ trust: 5 });
    expect(issues.length).toBeGreaterThan(2);
  });

  it("band 取第一个覆盖当前值的词，超出范围返回 null", () => {
    const closeness = defaultRelationDimensions()[0]!;
    expect(relationBandLabel(closeness, 0)).toBe("疏远");
    expect(relationBandLabel(closeness, 4)).toBe("信任");
    expect(relationBandLabel(closeness, 9)).toBeNull();
  });
});

describe("编译期与开局的关系投影", () => {
  it("没有注册表时 narrative/edge 原样返回", () => {
    const ctx = relationCompileContext({}, new Map());
    const narrative = { effects: [{ type: "relationship", key: "甲.乙.trust" }] };
    expect(ctx.relations).toBeNull();
    expect(ctx.narrative(narrative)).toBe(narrative);
    expect(ctx.edge({ condition: {} })).toEqual({ condition: {} });
  });

  it("注册表在场时把显示名映射到 ref、玩家别名归一到 player，未知段保留", () => {
    const ctx = relationCompileContext(
      { relations: emptyRelationsMeta() },
      new Map([["甲", "char-a"]]),
    );
    const narrative = ctx.narrative({
      effects: [{ type: "relationship", key: "甲.玩家.trust", value: 1 }],
      nested: { type: "relationship", key: "陌生人.甲.trust", value: 1 },
    });
    expect(narrative.effects[0]?.key).toBe("char-a.player.trust");
    expect(narrative.nested.key).toBe("陌生人.char-a.trust");
    expect(ctx.edge({ condition: { type: "relationship", key: "甲.玩家.trust" } }).condition)
      .toMatchObject({ key: "char-a.player.trust" });
  });

  it("非关系对象不碰，数组递归；初值把默认值与关系对覆盖合并", () => {
    expect(
      canonicalizeRelationshipKeys([{ type: "flag", key: "x" }], (s) => s),
    ).toEqual([{ type: "flag", key: "x" }]);

    const relations: RelationsMeta = {
      ...emptyRelationsMeta(),
      pairs: [
        { id: "a.player", from: "a", to: "player", initial: { trust: 2 }, notes: "" },
        { id: "a.b", from: "a", to: "b", initial: {}, notes: "" },
      ],
    };
    expect(initialRelationshipValues(relations)).toEqual({
      a: {
        player: { closeness: 1, trust: 2 },
        b: { closeness: 1, trust: 0 },
      },
    });
    expect(relationsFromPlayMeta({ relations })?.pairs).toHaveLength(2);
    expect(relationsFromPlayMeta(null)).toBeNull();
  });
});
