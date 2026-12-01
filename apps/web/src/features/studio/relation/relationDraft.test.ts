import { describe, expect, it } from "vitest";
import { emptyRelationsMeta } from "@axiforge/core";
import {
  addDimension,
  createPair,
  findPair,
  pairBand,
  pairValue,
  relationNodes,
  removeDimension,
  removePair,
  setPairValue,
  updateDimension,
} from "./relationDraft";
import type { ProjectRoleOption } from "../flow/types";

const roles: ProjectRoleOption[] = [
  { roleId: "r1", characterRefId: "char-yansha", name: "晏纱" },
];

describe("关系台草稿", () => {
  it("角色节点以 ref 为准，玩家固定在最后", () => {
    expect(relationNodes(roles).map((n) => n.ref)).toEqual(["char-yansha", "player"]);
  });

  it("建立关系对时用维度默认值初始化", () => {
    const doc = createPair(emptyRelationsMeta(), "char-yansha", "player");
    expect(findPair(doc, "char-yansha", "player")?.initial).toEqual({
      closeness: 1,
      trust: 0,
    });
  });

  it("改初值会被维度上下界截断，定性词随值变化", () => {
    const doc = createPair(emptyRelationsMeta(), "char-yansha", "player");
    const pair = findPair(doc, "char-yansha", "player")!;
    const next = setPairValue(doc, pair.id, "trust", 99);
    const updated = findPair(next, "char-yansha", "player")!;
    const trust = next.dimensions.find((d) => d.id === "trust")!;
    expect(pairValue(updated, trust)).toBe(5);
    expect(pairBand(updated, trust)).toBe("托付");
  });

  it("删除维度会同时清掉关系对里的初值；上限三维", () => {
    let doc = addDimension(addDimension(emptyRelationsMeta()));
    expect(doc.dimensions).toHaveLength(3);
    doc = createPair(doc, "char-yansha", "player");
    const pair = findPair(doc, "char-yansha", "player")!;
    expect(pair.initial.tension).toBe(0);
    doc = removeDimension(doc, "tension");
    expect(findPair(doc, "char-yansha", "player")?.initial.tension).toBeUndefined();
    expect(addDimension(doc).dimensions).toHaveLength(3);
  });

  it("维度范围变化会夹住默认值与定性带上限，并按上限排序", () => {
    let doc = createPair(emptyRelationsMeta(), "char-yansha", "player");
    doc = updateDimension(doc, "trust", {
      min: 1,
      max: 4,
      default: 9,
      bands: [
        { max: 6, label: "高" },
        { max: 2, label: "低" },
      ],
    });
    const trust = doc.dimensions.find((d) => d.id === "trust")!;
    expect(trust).toMatchObject({ min: 1, max: 4, default: 4 });
    expect(trust.bands).toEqual([
      { max: 2, label: "低" },
      { max: 4, label: "高" },
    ]);
    expect(findPair(doc, "char-yansha", "player")?.initial.trust).toBe(0);
  });

  it("删除关系对只删那一条", () => {
    const doc = createPair(emptyRelationsMeta(), "char-yansha", "player");
    const pair = findPair(doc, "char-yansha", "player")!;
    expect(removePair(doc, pair.id).pairs).toEqual([]);
  });
});
