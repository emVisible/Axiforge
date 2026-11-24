import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import ImageLightbox from "./ImageLightbox";

describe("ImageLightbox", () => {
  it("有图时渲染大图、标题与关闭键", () => {
    const html = renderToStaticMarkup(
      createElement(ImageLightbox, {
        src: "https://example.com/yansha.png",
        alt: "晏纱立绘",
        title: "晏纱",
        onClose: () => {},
      }),
    );
    expect(html).toContain("晏纱");
    expect(html).toContain("关闭");
    expect(html).toContain("https://example.com/yansha.png");
  });

  it("无图时不渲染任何东西", () => {
    const html = renderToStaticMarkup(
      createElement(ImageLightbox, { src: null, alt: "空", onClose: () => {} }),
    );
    expect(html).toBe("");
  });
});
