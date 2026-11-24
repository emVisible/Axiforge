// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { MemoryStorageProvider } from "@axiforge/editor-core";
import {
  forkStarter,
  isOfficialCatalog,
  listStarterCharacters,
  listStarterItems,
  listStarterScenes,
  starterForkDeps,
} from "./starterCatalogFork";

const OWNER = "creator-test";
const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x01, 0x02, 0x03,
]);

let provider: MemoryStorageProvider;

async function seedOfficial() {
  const asset = await provider.saveAsset({ name: "yansha.png", mime: "image/png", bytes: PNG });
  if (!asset.ok) throw new Error("asset failed");
  const ref = asset.data.ref;
  const character = await provider.saveCharacter({
    id: "",
    name: "晏纱",
    characterData: { anchor: { name: "晏纱" }, sprites: { neutral: ref } },
    imagePath: ref,
    isPublic: true,
    authorId: "axiforge-official",
    catalogKey: "character:yansha",
    catalogVersion: "1.0.0",
  });
  const item = await provider.saveItem({
    id: "",
    name: "受潮的录音带",
    description: "",
    category: "记忆载体",
    rarity: "稀有",
    mechanismTags: [],
    effects: [],
    imagePath: ref,
    isPublic: true,
    authorId: "axiforge-official",
    updatedAt: "",
    catalogKey: "item:water-damaged-cassette",
    catalogVersion: "1.0.0",
  });
  const scene = await provider.saveScene({
    id: "",
    name: "回声·旧物修复店",
    description: "",
    location: "交汇港",
    atmosphere: "",
    era: "",
    worldSetting: "",
    rules: "",
    tags: [],
    nodeTemplates: [],
    states: [
      { key: "exterior", name: "门外", imagePath: "/media/scenes/echo-shop-exterior.jpg" },
    ],
    imagePath: ref,
    isPublic: true,
    authorId: "axiforge-official",
    updatedAt: "",
    catalogKey: "scene:echo-repair-shop",
    catalogVersion: "1.0.0",
  });
  if (!character.ok || !item.ok || !scene.ok) throw new Error("seed failed");
  return { ref, characterId: character.data.id, itemId: item.data.id, sceneId: scene.data.id };
}

beforeEach(() => {
  provider = new MemoryStorageProvider();
  starterForkDeps.provider = async () => provider;
  starterForkDeps.author = () => OWNER;
});

describe("官方目录浏览", () => {
  it("只列官方记录：个人公开条目不会混进起始目录", async () => {
    await provider.saveCharacter({
      id: "",
      name: "别人的公开角色",
      characterData: {},
      imagePath: null,
      isPublic: true,
      authorId: "someone",
    });
    await seedOfficial();

    expect((await listStarterCharacters()).map((c) => c.catalog_key)).toEqual(["character:yansha"]);
    expect((await listStarterItems()).map((i) => i.catalog_key)).toEqual([
      "item:water-damaged-cassette",
    ]);
    expect((await listStarterScenes()).map((s) => s.catalog_key)).toEqual([
      "scene:echo-repair-shop",
    ]);
  });
});

describe("Fork 官方条目", () => {
  it("三种资产：新 id、归当前用户、私有、不带官方身份，且素材可读", async () => {
    const seeded = await seedOfficial();

    const characterCopyId = await forkStarter("character", seeded.characterId);
    const itemCopyId = await forkStarter("item", seeded.itemId);
    const sceneCopyId = await forkStarter("scene", seeded.sceneId);
    for (const id of [characterCopyId, itemCopyId, sceneCopyId]) {
      expect([seeded.characterId, seeded.itemId, seeded.sceneId]).not.toContain(id);
    }

    const character = await provider.getCharacter(characterCopyId);
    const item = await provider.getItem(itemCopyId);
    const scene = await provider.getScene(sceneCopyId);
    if (!character.ok || !item.ok || !scene.ok) throw new Error("copy missing");

    for (const copy of [character.data, item.data, scene.data]) {
      expect(copy.name.endsWith("（我的副本）")).toBe(true);
      expect(copy.authorId).toBe(OWNER);
      expect(copy.isPublic).toBe(false);
      expect(copy.catalogKey).toBeNull();
      expect(copy.catalogVersion).toBeNull();
      expect(isOfficialCatalog(copy.catalogKey, copy.authorId)).toBe(false);
    }

    const ref = character.data.imagePath;
    expect(ref).toMatch(/^assets\/.+\.png$/);
    const bytes = await provider.readAsset(ref!);
    expect(bytes.ok && [...bytes.data]).toEqual([...PNG]);
    expect(
      (character.data.characterData as { sprites?: Record<string, string> }).sprites?.neutral,
    ).toBe(ref);
  });

  it("直链素材（/media）原样保留，不因 Provider 读不到字节而失败", async () => {
    const seeded = await seedOfficial();
    // 官方目录现在把立绘/背景指到随应用分发的 /media 直链
    const direct = await provider.saveCharacter({
      id: "",
      name: "直链角色",
      characterData: { sprites: { neutral: "/media/characters/yansha/neutral.png" } },
      imagePath: "/media/characters/yansha/neutral.png",
      isPublic: true,
      authorId: "axiforge-official",
      catalogKey: "character:yansha-direct",
      catalogVersion: "1.0.0",
    });
    if (!direct.ok) throw new Error("direct seed failed");
    const copyId = await forkStarter("character", direct.data.id);
    const copy = await provider.getCharacter(copyId);
    if (!copy.ok) throw new Error("direct copy missing");
    expect(copy.data.imagePath).toBe("/media/characters/yansha/neutral.png");
    expect(
      (copy.data.characterData as { sprites?: Record<string, string> }).sprites?.neutral,
    ).toBe("/media/characters/yansha/neutral.png");

    const sceneCopyId = await forkStarter("scene", seeded.sceneId);
    const sceneCopy = await provider.getScene(sceneCopyId);
    if (!sceneCopy.ok) throw new Error("scene copy missing");
    expect(sceneCopy.data.states?.[0]?.imagePath).toBe(
      "/media/scenes/echo-shop-exterior.jpg",
    );
  });

  it("改副本不碰官方源；官方源仍是官方身份与原始素材", async () => {
    const seeded = await seedOfficial();
    const copyId = await forkStarter("character", seeded.characterId);
    const copy = await provider.getCharacter(copyId);
    if (!copy.ok) throw new Error("copy missing");

    await provider.saveCharacter({ ...copy.data, name: "我的晏纱" });

    const source = await provider.getCharacter(seeded.characterId);
    const after = await provider.getCharacter(copyId);
    expect(source.ok && source.data.name).toBe("晏纱");
    expect(source.ok && source.data.catalogKey).toBe("character:yansha");
    expect(source.ok && source.data.imagePath).toBe(seeded.ref);
    expect(after.ok && after.data.name).toBe("我的晏纱");
  });

  it("非官方条目拒绝被 Fork 成「官方副本」", async () => {
    const personal = await provider.saveCharacter({
      id: "",
      name: "私角色",
      characterData: {},
      imagePath: null,
      isPublic: false,
      authorId: OWNER,
    });
    if (!personal.ok) throw new Error("personal failed");
    await expect(forkStarter("character", personal.data.id)).rejects.toThrow("只能 Fork 官方");
  });
});
