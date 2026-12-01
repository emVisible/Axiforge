import { describe, expect, it } from "vitest";

import { formatAxs } from "./format";
import { parseAxs } from "./parse";
import type { EverydayContext } from "./types";

const everyday: EverydayContext = {
  bg: { 门外夜雨: { ref: "bg:echo/exterior-night" }, 低雾: { ref: "overlay:fog", layer: "mid" } },
  bgm: { "雨夜·轻钢琴": "group:rain-piano" },
  ambience: { 雨幕: "audio-amb:rain" },
  expressions: { 平静: "calm" },
};

describe("AXS 日常语法", () => {
  it("没有 Beat 标题时自动成为「开始」，保存时格式化回规范 AXS", () => {
    const source = `雨打在窗上。
/背景 门外夜雨
/环境 雨幕
/等待 600
`;
    const doc = parseAxs(source, { everyday });
    expect(doc.beats).toHaveLength(1);
    expect(doc.beats[0]!.title).toBe("开始");
    expect(doc.diagnostics.filter((d) => d.severity === "error")).toHaveLength(0);

    const formatted = formatAxs(source, { everyday });
    expect(formatted.startsWith("# 开始")).toBe(true);
    expect(formatted).toContain("@bg bg:echo/exterior-night");
    expect(formatted).toContain("@ambience audio-amb:rain");
    expect(formatted).toContain("@wait 600");
    expect(formatted).not.toContain("/背景");

    expect(formatAxs(formatted, { everyday })).toBe(formatted);
  });

  it("立绘短句解析中文表情/位置，选项短句复用现有解析", () => {
    const doc = parseAxs(
      `# 开始
/立绘 晏纱 平静 左
/选项 道歉 -> 和解
`,
      { everyday, roles: { 晏纱: "char-yansha" } },
    );
    expect(doc.beats[0]!.script[0]).toEqual({
      op: "show",
      characterId: "char-yansha",
      expression: "calm",
      position: "left",
    });
    const choice = doc.beats[0]!.script[1];
    expect(choice?.op).toBe("choice");
    if (choice?.op === "choice") {
      expect(choice.options[0]).toMatchObject({ label: "道歉", to: "和解" });
    }
  });

  it("找不到素材时只给 warning，不静默改写正文", () => {
    const doc = parseAxs("/背景 不存在的场景\n", { everyday });
    expect(doc.diagnostics.some((d) => d.severity === "warning")).toBe(true);
    expect(doc.beats[0]!.script[0]).toMatchObject({
      op: "narration",
      text: "/背景 不存在的场景",
    });
  });

  it("目录叠层短句带默认图层", () => {
    const formatted = formatAxs("/背景 低雾\n", { everyday });
    expect(formatted).toContain("@bg overlay:fog layer=mid");
  });
});

describe("章节元数据", () => {
  it("解析并打印 [chapter: ...]，往返保留", async () => {
    const { printAxs } = await import("./print");
    const doc = parseAxs("# 雨夜 [chapter: 第一幕] [key: rain]\n雨声。\n");
    expect(doc.beats[0]!.chapter).toBe("第一幕");
    const printed = printAxs(doc);
    expect(printed).toContain("[chapter: 第一幕]");
    expect(parseAxs(printed).beats[0]!.chapter).toBe("第一幕");
  });
});
