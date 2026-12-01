import { describe, expect, it } from "vitest";

import { diagnosticFix } from "./diagnosticFixes";

const diag = (line: number, message: string) =>
  ({ line, message, severity: "warning" as const });

describe("诊断小修", () => {
  it("把无效 @wait 改成 500ms", () => {
    const src = "# 开始\n@wait abc\n";
    const fix = diagnosticFix(src, diag(2, "@wait 的参数「abc」不是毫秒数，按 0 处理"));
    expect(fix?.next).toContain("@wait 500");
    expect(fix?.next).toContain("# 开始");
  });

  it("移除无效图层，保留背景行", () => {
    const src = "# 开始\n@bg room layer=ceiling\n";
    const fix = diagnosticFix(src, diag(2, "图层「ceiling」不在可用列表里"));
    expect(fix?.next).toContain("@bg room\n");
    expect(fix?.next).not.toContain("layer=");
  });

  it("不认识的诊断不硬修", () => {
    expect(diagnosticFix("# 开始\n@bg x\n", diag(2, "跳转目标未找到"))).toBeNull();
  });
});
