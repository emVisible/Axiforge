import { describe, expect, it } from "vitest";

import { parseAxs } from "@axiforge/axs";

import { beatMatchesQuery, moveBeat } from "./outline";

const source = `# 开始
> 走 -> 结局

# 结局 [ending: 雨停]
雨停了。
`;

describe("大纲移动", () => {
  it("上下移动整拍，选项目标仍指向同一 Beat", () => {
    const moved = moveBeat(source, 1, -1);
    expect(moved.indexOf("# 结局")).toBeLessThan(moved.indexOf("# 开始"));
    const doc = parseAxs(moved);
    expect(doc.diagnostics.filter((d) => d.severity === "error")).toHaveLength(0);
    const choice = doc.beats.find((beat) => beat.title === "开始")!;
    expect(choice.script[0]?.op).toBe("choice");
    if (choice.script[0]?.op === "choice") {
      expect(choice.script[0].options[0]?.to).toBe("结局");
    }
    expect(doc.edges.some((edge) => edge.to === "结局")).toBe(true);
  });

  it("边界不移动", () => {
    expect(moveBeat(source, 0, -1)).toBe(source);
    expect(moveBeat(source, 1, 1)).toBe(source);
  });

  it("大纲搜索按标题/锚点/舞台过滤", () => {
    const [start, ending] = parseAxs("# 开始 @stage(门外)\n# 结局 [key: rain]\n").beats;
    expect(beatMatchesQuery(start!, "门外")).toBe(true);
    expect(beatMatchesQuery(ending!, "rain")).toBe(true);
    expect(beatMatchesQuery(ending!, "开始")).toBe(false);
  });
});

describe("章节分组", () => {
  it("按 [chapter:] 分组，未分章单独一组", async () => {
    const { groupBeatsByChapter } = await import("./outline");
    const doc = parseAxs("# A [chapter: 一]\n# B [chapter: 一]\n# C\n");
    const groups = groupBeatsByChapter(doc.beats);
    expect(groups.map((g) => g.chapter)).toEqual(["一", null]);
    expect(groups[0]!.beats.map((b) => b.title)).toEqual(["A", "B"]);
  });
});
