import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import CharacterCard from "./CharacterCard";
import type { Character } from "@/shared/types/character";

const character = {
  id: "char-1",
  name: "晏纱",
  image_path: null,
  is_public: false,
  author_id: "u1",
  tags: [],
  view_count: 0,
  character_data: {
    anchor: { name: "晏纱", essence: "旧物修复师", summary: "替人收着旧东西" },
    sprites: { neutral: "/media/characters/yansha/neutral.png" },
  },
} as unknown as Character;

function render(extra: Record<string, unknown> = {}) {
  return renderToStaticMarkup(
    createElement(
      MemoryRouter,
      {},
      createElement(CharacterCard, { character, ...extra }),
    ),
  );
}

describe("CharacterCard", () => {
  it("默认显示 2:3 纵向中性立绘，不跟随头像裁切", () => {
    const html = render();
    expect(html).toContain("aspect-[2/3]");
    expect(html).toContain("/media/characters/yansha/neutral.png");
    expect(html).toContain("object-contain");
    expect(html).toContain("晏纱");
  });

  it("没有立绘时保留纵向占位，不退化成横向小卡", () => {
    const fallback = {
      ...character,
      character_data: { anchor: character.character_data.anchor, sprites: {} },
    } as unknown as Character;
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        {},
        createElement(CharacterCard, { character: fallback }),
      ),
    );
    expect(html).toContain("aspect-[2/3]");
    expect(html).not.toContain("<img");
  });

  it("官方卡保留 Fork 入口", () => {
    const html = render({ official: true, onFork: () => {} });
    expect(html).toContain("官方");
    expect(html).toContain("Fork 为我的副本");
  });
});
