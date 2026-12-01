import { describe, expect, it } from "vitest";

import type { AxsBeat } from "@axiforge/axs";
import { parseAxs } from "@axiforge/axs";

import { setBeatChapter, setBeatCondition } from "./beatConditions";

const beat = (source: string): AxsBeat => parseAxs(source).beats[0]!;

describe("beat 条件写回", () => {
  it("替换已有的 [if: ...]，保留其它标题属性", () => {
    const source = "# 秘密 [key: secret] [if: flag.a == true]\n正文\n";
    const next = setBeatCondition(source, beat(source), "memory.score >= 3");
    expect(next).toContain("# 秘密 [key: secret] [if: memory.score >= 3]");
    expect(next).not.toContain("flag.a");
  });

  it("隐式 Beat 加条件时补标题", () => {
    const source = "雨声。\n";
    const next = setBeatCondition(source, beat(source), "flag.rain == true");
    expect(next.startsWith("# 开始 [if: flag.rain == true]")).toBe(true);
    expect(parseAxs(next).beats[0]!.trigger?.type).toBe("flag");
  });

  it("写回与清除章节，保留其它属性", () => {
    const source = "# 雨夜 [key: rain]\n正文\n";
    const withChapter = setBeatChapter(source, beat(source), "第一幕");
    expect(withChapter).toContain("# 雨夜 [key: rain] [chapter: 第一幕]");
    expect(setBeatChapter(withChapter, beat(withChapter), null)).not.toContain("[chapter:");
  });

  it("清除条件", () => {
    const source = "# 开始 [if: flag.a == true]\n正文\n";
    const next = setBeatCondition(source, beat(source), null);
    expect(next).not.toContain("[if:");
    expect(next).toContain("# 开始\n");
  });
});
