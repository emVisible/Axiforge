import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import { SuperCard } from "@/shared/components/ui";

function render(card: ComponentProps<typeof SuperCard>) {
  return renderToStaticMarkup(
    createElement(MemoryRouter, {}, createElement(SuperCard, card)),
  );
}

describe("SuperCard", () => {
  it("链接卡：标题、描述、标签、元信息与底部动作在同一张卡里", () => {
    const html = render({
      to: "/studio/items/i1",
      title: "受潮的录音带",
      description: "还能修好吗",
      badges: createElement("span", null, "记忆载体"),
      meta: "3 个剧本引用",
      footer: createElement("button", null, "打开"),
    });
    expect(html).toContain('href="/studio/items/i1"');
    expect(html).toContain("受潮的录音带");
    expect(html).toContain("还能修好吗");
    expect(html).toContain("记忆载体");
    expect(html).toContain("3 个剧本引用");
    expect(html).toContain("打开");
  });

  it("点击卡使用按钮语义；封面卡保留悬停缩放层", () => {
    const html = render({
      onClick: () => {},
      title: "序章·交汇",
      cover: createElement("img", { src: "/c.jpg", alt: "" }),
    });
    expect(html).toContain('role="button"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain("group-hover:scale-[1.03]");
  });

  it("删除键只在给 onDelete 时出现，并且有可读名称", () => {
    expect(render({ title: "无动作" })).not.toContain("删除");
    const html = render({ title: "可删除", onDelete: () => {} });
    expect(html).toContain('aria-label="删除"');
  });
});
