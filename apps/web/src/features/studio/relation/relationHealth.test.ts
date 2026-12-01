import { describe, expect, it } from "vitest";
import { emptyRelationsMeta } from "@axiforge/core";
import { createPair, relationNodes } from "./relationDraft";
import { inspectRelations } from "./relationHealth";
import type { ProjectRoleOption } from "../flow/types";

const roles: ProjectRoleOption[] = [
  { roleId: "r1", characterRefId: "char-yansha", name: "晏纱" },
];
const nodes = relationNodes(roles);
const withPair = createPair(emptyRelationsMeta(), "char-yansha", "player");

describe("关系体检", () => {
  it("把显示名解析到 ref，并识别未注册维度与缺失关系对", () => {
    const issues = inspectRelations(
      withPair,
      nodes,
      "@relation 晏纱.玩家.trust += 1\n[if: relationship.晏纱.玩家.unknown >= 3] -> 托付",
    );
    expect(issues.some((i) => i.message.includes("未注册的维度"))).toBe(true);
    expect(issues.some((i) => i.message.includes("没有对应的关系对"))).toBe(false);
  });

  it("找不到同名角色时给 warning", () => {
    const issues = inspectRelations(withPair, nodes, "@relation 陌生人.玩家.trust = 1");
    expect(issues.some((i) => i.level === "warning" && i.message.includes("陌生人"))).toBe(true);
  });

  it("阈值超出维度范围时判定永远达不到", () => {
    const issues = inspectRelations(
      withPair,
      nodes,
      "[if: relationship.晏纱.玩家.trust >= 9] -> 托付",
    );
    expect(issues.some((i) => i.message.includes("永远达不到"))).toBe(true);
  });

  it("空剧本不把未使用的维度/关系对误报成问题", () => {
    const issues = inspectRelations(withPair, nodes, "");
    expect(issues.some((i) => i.level === "info" && i.message.includes("还没有定义"))).toBe(false);
  });
});
