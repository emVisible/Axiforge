import { describe, expect, it } from "vitest";
import { parseAxs } from "@axiforge/axs";
import { relationSourceDiagnostics } from "./relationSourceDiagnostics";

const source = `# 开场
@relation 凛.玩家.unknown += 1

# 门 [if: relationship.凛.玩家.unknown >= 1]
旁白
`;

describe("写作面的关系维度提示", () => {
  it("未注册维度在写入和条件两侧都要提示，且按维度去重", () => {
    const doc = parseAxs(source);
    const diagnostics = relationSourceDiagnostics(doc, ["trust"]);
    expect(diagnostics).toHaveLength(2);
    expect(diagnostics.every((d) => d.severity === "warning")).toBe(true);
    expect(diagnostics[0]?.message).toContain("unknown");
  });

  it("已注册维度或没有注册表时不打扰作者", () => {
    const doc = parseAxs(source);
    expect(relationSourceDiagnostics(doc, ["unknown"])).toEqual([]);
    expect(relationSourceDiagnostics(doc, undefined)).toEqual([]);
  });
});
