import { describe, expect, it } from "vitest";

import { findMatches, replaceAll } from "./findReplace";

describe("查找替换", () => {
  const source = "# 开始\n雨声。\n雨声又起。\n";

  it("列出匹配与行号", () => {
    expect(findMatches(source, "雨声")).toEqual([
      { index: 5, line: 2 },
      { index: 9, line: 3 },
    ]);
  });

  it("替换全部与空查询", () => {
    expect(replaceAll(source, "雨声", "风声")).toContain("# 开始\n风声。\n风声又起。");
    expect(replaceAll(source, "", "x")).toBe(source);
  });
});
