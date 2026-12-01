import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import OfficialStoryCards from "./OfficialStoryCards";
import { OFFICIAL_STORIES } from "@/shared/storage/officialStories";

function render() {
  return renderToStaticMarkup(
    createElement(
      MemoryRouter,
      {},
      createElement(OfficialStoryCards, { onError: () => {} }),
    ),
  );
}

describe("OfficialStoryCards", () => {
  it("官方剧本用封面卡，并显示时长/结局/难度/推荐顺序", () => {
    const html = render();
    expect(html).toContain("aspect-video");
    expect(html).toContain("官方");
    expect(html).toContain("/media/scenes/echo-shop-interior.jpg");
    expect(html).toContain("约 8 分钟");
    expect(html).toContain("2 结局");
    expect(html).toContain("入门");
    expect(html).toContain("推荐 1");
    expect(html).toContain("打开副本");
  });

  it("每张官方卡都有封面与打开动作", () => {
    const html = render();
    expect(html.match(/aspect-video/g)?.length).toBe(OFFICIAL_STORIES.length);
    expect(html.match(/打开副本/g)?.length).toBe(OFFICIAL_STORIES.length);
  });
});
