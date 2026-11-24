import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import StageView from "./StageView";
import { EMPTY_STAGE } from "../lib/stage";

describe("StageView", () => {
  it("背景与立绘在镜头层，暗角/压暗在独立前景层", () => {
    const html = renderToStaticMarkup(
      createElement(StageView, {
        stage: {
          ...EMPTY_STAGE,
          midground: "/media/mid.jpg",
          foreground: "/media/front.png",
          cg: "/media/cg.jpg",
        },
        backgroundStyle: { backgroundColor: "#000" },
        cameraStyle: { transform: "scale(1.1)" },
        sprites: [
          {
            id: "yansha",
            position: "center",
            src: "/media/characters/yansha/neutral.png",
            name: "晏纱",
            active: true,
          },
        ],
      }),
    );
    expect(html).toContain("stage-camera");
    expect(html).toContain("stage-characters");
    expect(html).toContain("stage-vignette");
    expect(html).toContain("stage-bottom-scrim");
    expect(html).toContain('z-[25]');
    expect(html).toContain('/media/mid.jpg');
    expect(html).toContain('/media/front.png');
    expect(html).toContain('/media/cg.jpg');
    expect(html).toContain("clamp(140px, 18vh, 220px)");
    expect(html).toContain("/media/characters/yansha/neutral.png");
  });
});
