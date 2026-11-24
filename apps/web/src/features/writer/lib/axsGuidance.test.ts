import { describe, expect, it } from "vitest";
import {
  AXS_SNIPPETS,
  beatTargetCompletion,
  choiceSnippet,
  explainDiagnostic,
} from "./axsGuidance";

describe("AXS 写作辅助", () => {
  it("常见诊断都能翻译成可执行的修改建议", () => {
    expect(explainDiagnostic("跳转目标未找到: 开始").hint).toContain("已有 Beat");
    expect(explainDiagnostic("选项目标未找到: 二楼").hint).toContain("->");
    expect(explainDiagnostic("未知指令 @bgmm").hint).toContain("拼写");
    expect(explainDiagnostic("Beat 标题为空").hint).toContain("#");
    expect(explainDiagnostic("`@wait` 缺少毫秒数，按 0 处理").hint).toContain("毫秒");
  });

  it("箭头后按已有 Beat 标题补全，选项片段优先指向真实目标", () => {
    expect(beatTargetCompletion("> 上楼 -> 开", ["开始", "结束"])).toEqual({
      word: "开",
      options: ["开始"],
    });
    expect(beatTargetCompletion("普通文本", ["开始"])).toBeNull();
    expect(choiceSnippet(["开始", "结束"])).toContain("-> 开始");
    expect(choiceSnippet([])).toContain("-> 目标一拍");
  });

  it("片段覆盖对白、旁白、选项与结局，且能带入角色名", () => {
    const keys = AXS_SNIPPETS.map((s) => s.key);
    expect(keys).toEqual(["beat", "dialogue", "narration", "choice", "ending"]);
    expect(AXS_SNIPPETS.find((s) => s.key === "dialogue")?.text("晏纱")).toBe("晏纱: ");
    expect(AXS_SNIPPETS.find((s) => s.key === "choice")?.text()).toContain("->");
    expect(AXS_SNIPPETS.find((s) => s.key === "ending")?.text()).toContain("[ending:");
  });
});
