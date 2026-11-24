import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import ReaderChoices from "./ReaderChoices";
import ReaderDialogue from "./ReaderDialogue";

describe("阅读层", () => {
  it("对话框有姓名牌、继续提示和阅读控制", () => {
    const html = renderToStaticMarkup(
      createElement(ReaderDialogue, {
        speaker: "晏纱",
        expression: "smile",
        isTyping: false,
        textComplete: true,
        autoMode: true,
        skipMode: false,
        onAdvance: () => {},
        onToggleAuto: () => {},
        onToggleSkip: () => {},
        onOpenBacklog: () => {},
        onOpenSave: () => {},
        children: "欢迎光临。",
      }),
    );
    expect(html).toContain("晏纱");
    expect(html).toContain("欢迎光临。");
    expect(html).toContain("点击或空格继续");
    expect(html).toContain('aria-label="回顾"');
    expect(html).toContain('aria-label="自动"');
    expect(html).toContain('aria-label="跳过"');
    expect(html).toContain('aria-label="存档"');
  });

  it("选项带数字键提示与禁用态", () => {
    const html = renderToStaticMarkup(
      createElement(ReaderChoices, {
        choices: [
          { index: 0, label: "走进店里", disabled: false },
          { index: 1, label: "再等等", disabled: true },
        ],
        onChoose: () => {},
      }),
    );
    expect(html).toContain("按 1–9 选择");
    expect(html).toContain("走进店里");
    expect(html).toContain("再等等");
    expect(html).toContain("disabled");
  });
});
