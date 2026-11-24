import { describe, expect, it } from "vitest";
import { MemoryStorageProvider } from "@axiforge/editor-core";
import { syncStarterCatalog } from "./starterCatalog";

describe("syncStarterCatalog", () => {
  it("adds official assets alongside user content and remains idempotent", async () => {
    const provider = new MemoryStorageProvider();
    await provider.createProject({ title: "用户剧本" });

    const first = await syncStarterCatalog(provider);
    const second = await syncStarterCatalog(provider);

    expect(first).toEqual({ synced: 5, conflicts: [], errors: [] });
    expect(second).toEqual({ synced: 5, conflicts: [], errors: [] });
    const projects = await provider.listProjects();
    const characters = await provider.listCharacters({ includePublic: true });
    const scenes = await provider.listScenes({ includePublic: true });
    const items = await provider.listItems({ includePublic: true });
    expect(projects.ok && projects.data.map((project) => project.title)).toEqual(["用户剧本"]);
    expect(characters.ok && characters.data.map((record) => record.catalogKey)).toEqual(["character:yansha"]);
    expect(scenes.ok && scenes.data.map((record) => record.catalogKey)).toEqual(["scene:echo-repair-shop"]);
    expect(scenes.ok && scenes.data[0]?.states?.length).toBe(4);
    expect(items.ok && items.data.map((record) => record.catalogKey).sort()).toEqual([
      "item:brass-bell-key",
      "item:three-year-old-ticket",
      "item:water-damaged-cassette",
    ]);
    expect(
      items.ok && items.data.every((record) => record.imagePath?.startsWith("/media/items/")),
    ).toBe(true);

    const yansha = characters.ok ? characters.data[0] : undefined;
    const sprites = (yansha?.characterData as { sprites?: Record<string, string> } | undefined)
      ?.sprites;
    expect(yansha?.imagePath).toBe("/media/characters/yansha/neutral.png");
    expect(sprites?.neutral).toBe(yansha?.imagePath);
    expect(Object.keys(sprites ?? {}).sort()).toEqual([
      "calm",
      "disappointed",
      "full_body",
      "nervous",
      "neutral",
      "relieved",
      "sad",
      "shy",
      "smile",
    ]);
    expect((yansha?.characterData as { avatar?: unknown } | undefined)?.avatar).toMatchObject({
      source: "image",
    });
  });

  it("a personal copy carrying a stale catalog key is released; the official row still lands", async () => {
    const provider = new MemoryStorageProvider();
    await provider.saveCharacter({
      id: "personal",
      name: "我的角色",
      characterData: {},
      imagePath: null,
      isPublic: true,
      authorId: "user-1",
      catalogKey: "character:yansha",
      catalogVersion: null,
    });

    const result = await syncStarterCatalog(provider);
    const personal = await provider.getCharacter("personal");
    const official = await provider.listCharacters({
      authorId: "axiforge-official",
      includePublic: true,
    });

    expect(result.conflicts).toEqual([]);
    expect(personal.ok && personal.data.name).toBe("我的角色");
    expect(personal.ok && personal.data.catalogKey).toBeFalsy();
    expect(official.ok && official.data.some((c) => c.catalogKey === "character:yansha")).toBe(true);
  });

  it("reports a partial failure and completes it safely on retry", async () => {
    const provider = new MemoryStorageProvider();
    const saveItem = provider.saveItem.bind(provider);
    let failOnce = true;
    provider.saveItem = async (item) => {
      if (failOnce) {
        failOnce = false;
        return { ok: false, error: { code: "io", detail: "temporary failure" } };
      }
      return saveItem(item);
    };

    const partial = await syncStarterCatalog(provider);
    const retry = await syncStarterCatalog(provider);
    const items = await provider.listItems({ includePublic: true });

    expect(partial.synced).toBe(4);
    expect(partial.errors).toHaveLength(1);
    expect(retry).toEqual({ synced: 5, conflicts: [], errors: [] });
    expect(items.ok && items.data).toHaveLength(3);
  });
});
