import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getItem: vi.fn(),
  getScene: vi.fn(),
  getCharacter: vi.fn(),
}));

vi.mock("@/shared/api/editor", () => ({
  itemApi: { get: mocks.getItem },
  sceneAssetApi: { get: mocks.getScene },
}));
vi.mock("@/shared/api/characters", () => ({
  characterApi: { get: mocks.getCharacter },
}));
vi.mock("@/shared/api/player", () => ({ playerApi: {} }));
vi.mock("@/shared/api/ginkgo", () => ({ ginkgoApi: {} }));

import { httpGetCharacter } from "./httpCharacters";
import { httpGetItem, httpGetScene } from "./httpDomains";

describe("HTTP official catalog identity mapping", () => {
  beforeEach(() => vi.clearAllMocks());

  it("maps official keys and versions for characters, items, and scenes", async () => {
    mocks.getCharacter.mockResolvedValue({
      id: "c1",
      name: "晏纱",
      character_data: {},
      image_path: "assets/yansha.png",
      author_id: "axiforge-official",
      is_public: true,
      catalog_key: "character:yansha",
      catalog_version: "1.0.0",
    });
    mocks.getItem.mockResolvedValue({
      id: "i1",
      name: "录音带",
      description: "",
      category: "剧情道具",
      rarity: "关键",
      mechanism_tags: [],
      effects: [],
      image_path: null,
      author_id: "axiforge-official",
      is_public: true,
      view_count: 0,
      created_at: "",
      updated_at: "",
      catalog_key: "item:water-damaged-cassette",
      catalog_version: "1.0.0",
    });
    mocks.getScene.mockResolvedValue({
      id: "s1",
      name: "回声",
      description: "",
      location: null,
      atmosphere: null,
      era: null,
      world_setting: null,
      rules: null,
      tags: [],
      node_templates: [],
      image_path: null,
      author_id: "axiforge-official",
      is_public: true,
      view_count: 0,
      fork_from_id: null,
      created_at: "",
      updated_at: "",
      catalog_key: "scene:echo-repair-shop",
      catalog_version: "1.0.0",
    });

    const [character, item, scene] = await Promise.all([
      httpGetCharacter("c1"),
      httpGetItem("i1"),
      httpGetScene("s1"),
    ]);

    expect(character).toMatchObject({
      ok: true,
      data: { catalogKey: "character:yansha", catalogVersion: "1.0.0" },
    });
    expect(item).toMatchObject({
      ok: true,
      data: { catalogKey: "item:water-damaged-cassette", catalogVersion: "1.0.0" },
    });
    expect(scene).toMatchObject({
      ok: true,
      data: { catalogKey: "scene:echo-repair-shop", catalogVersion: "1.0.0" },
    });
  });

  it("normalizes older API responses without provenance to explicit nulls", async () => {
    mocks.getItem.mockResolvedValue({
      id: "old",
      name: "旧道具",
      description: "",
      category: "日常",
      rarity: "普通",
      mechanism_tags: [],
      effects: [],
      image_path: null,
      author_id: "user-1",
      is_public: false,
      view_count: 0,
      created_at: "",
      updated_at: "",
    });

    expect(await httpGetItem("old")).toMatchObject({
      ok: true,
      data: { catalogKey: null, catalogVersion: null },
    });
  });
});
