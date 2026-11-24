import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { Character } from "@/shared/types/character";
import CharacterAvatar, {
  avatarImageStyle,
  resolveAvatarRef,
} from "./CharacterAvatar";

function character(overrides: Partial<Character> = {}): Character {
  return {
    id: "c1",
    name: "晏纱",
    author_id: "creator-test",
    character_data: {} as unknown as Character["character_data"],
    is_public: false,
    tags: [],
    fork_from: null,
    created_at: "",
    updated_at: "",
    ...overrides,
  };
}

describe("resolveAvatarRef", () => {
  it("显式选中的差分优先，其次主立绘，再回退 neutral / 任一差分", () => {
    const withSprite = character({
      image_path: "https://example.com/main.png",
      character_data: {
        sprites: { neutral: "https://example.com/neutral.png", smile: "https://example.com/smile.png" },
        avatar: { source: "sprite", key: "smile" },
      } as unknown as Character["character_data"],
    });
    expect(resolveAvatarRef(withSprite)).toBe("https://example.com/smile.png");

    expect(
      resolveAvatarRef(character({ image_path: "https://example.com/main.png" })),
    ).toBe("https://example.com/main.png");

    expect(
      resolveAvatarRef(
        character({
          character_data: {
            sprites: { neutral: "https://example.com/neutral.png" },
          } as unknown as Character["character_data"],
        }),
      ),
    ).toBe("https://example.com/neutral.png");

    expect(
      resolveAvatarRef(
        character({
          character_data: { sprites: { sad: "https://example.com/sad.png" } } as unknown as Character["character_data"],
        }),
      ),
    ).toBe("https://example.com/sad.png");

    expect(resolveAvatarRef(character())).toBeNull();
  });
});

describe("CharacterAvatar", () => {
  it("渲染图片并应用头像裁剪焦点", () => {
    const html = renderToStaticMarkup(
      createElement(CharacterAvatar, {
        character: character({
          character_data: {
            sprites: { neutral: "https://example.com/neutral.png" },
            avatar: { x: 30, y: 70, zoom: 1.5 },
          } as unknown as Character["character_data"],
        }),
        className: "h-10 w-10",
      }),
    );
    expect(html).toContain("https://example.com/neutral.png");
    expect(html).toContain("object-position:30% 70%");
    expect(html).toContain("scale(1.5)");
  });

  it("没有可显示图片时用名字首字兜底，而不是空框", () => {
    const html = renderToStaticMarkup(
      createElement(CharacterAvatar, { character: character(), className: "h-10 w-10" }),
    );
    expect(html).toContain("晏");
  });

  it("裁剪样式默认居中且不缩放", () => {
    expect(avatarImageStyle(undefined)).toEqual({
      objectPosition: "50% 50%",
      transform: "scale(1)",
      transformOrigin: "50% 50%",
    });
  });
});
