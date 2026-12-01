import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { MemoryStorageProvider } from "@axiforge/editor-core";

import { OFFICIAL_WORLD_ID, seedOfficialWorld } from "./officialWorlds";

describe("官方世界播种", () => {
  it("首次写入只读官方世界，重复播种不覆盖", async () => {
    const raw = JSON.parse(await readFile(
      path.resolve(process.cwd(), "public/worlds/jiaohuigang.json"),
      "utf8",
    ));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => raw,
    }));
    const provider = new MemoryStorageProvider();
    const library = provider.worldLibrary;
    if (!library) throw new Error("Memory 应提供世界库");

    expect(await seedOfficialWorld(library)).toBe("seeded");
    const loaded = await library.load(OFFICIAL_WORLD_ID);
    expect(loaded.ok && loaded.data.title).toBe("交汇港");
    expect(await seedOfficialWorld(library)).toBe("present");

    if (!loaded.ok) return;
    const edit = await library.save({ ...loaded.data, title: "用户改动" });
    expect(edit.ok).toBe(false);
    const after = await library.load(OFFICIAL_WORLD_ID);
    expect(after.ok && after.data.title).toBe("交汇港");
    vi.unstubAllGlobals();
  });
});