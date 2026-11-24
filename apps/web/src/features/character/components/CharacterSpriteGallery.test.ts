import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { Character } from "@/shared/types/character";
import CharacterSpriteGallery from "./CharacterSpriteGallery";

function characterWith(sprites: Record<string, string>): Character {
  return {
    id: "c1",
    name: "晏纱",
    author_id: "creator-test",
    character_data: { sprites } as Character["character_data"],
    is_public: false,
    tags: [],
    fork_from: null,
    created_at: "",
    updated_at: "",
  };
}

describe("CharacterSpriteGallery", () => {
  it("每个差分都是可点击的查看入口，且保留编辑立绘", () => {
    const html = renderToStaticMarkup(
      createElement(CharacterSpriteGallery, {
        character: characterWith({
          neutral: "https://example.com/neutral.png",
          smile: "https://example.com/smile.png",
        }),
        onEdit: () => {},
        onAdjustAvatar: () => {},
      }),
    );
    expect(html).toContain("立绘管理");
    expect(html).toContain("编辑立绘");
    expect(html).toContain("查看默认立绘「neutral」大图");
    expect(html).toContain("查看「smile」立绘大图");
    expect(html).toContain("aspect-[2/3]");
    expect(html).toContain("调整头像");
  });

  it("没有差分时给一句可执行的空态", () => {
    const html = renderToStaticMarkup(
      createElement(CharacterSpriteGallery, {
        character: characterWith({}),
        onEdit: () => {},
      }),
    );
    expect(html).toContain("暂无立绘差分");
  });
});
