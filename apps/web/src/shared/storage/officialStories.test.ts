// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { unpackAxsp } from "@axiforge/editor-core";
import { describe, expect, it } from "vitest";
import { OFFICIAL_STORIES } from "./officialStories";

const SEED_DIR = join(import.meta.dirname, "../../../public/seeds");

describe("官方剧本清单", () => {
  it("每一份都真实存在，标题与包内工程一致", () => {
    for (const story of OFFICIAL_STORIES) {
      const bytes = new Uint8Array(readFileSync(join(SEED_DIR, story.file)));
      const unpacked = unpackAxsp(bytes);
      expect(unpacked.ok, `${story.file} 解包失败`).toBe(true);
      if (!unpacked.ok) continue;
      expect(unpacked.data.project.meta.title, story.file).toBe(story.title);
    }
  });

  it("卡片元数据齐全：时长/结局/难度/顺序/封面，顺序唯一", () => {
    const orders = OFFICIAL_STORIES.map((story) => story.order);
    expect(new Set(orders).size).toBe(orders.length);
    for (const story of OFFICIAL_STORIES) {
      expect(story.minutes).toBeGreaterThan(0);
      expect(story.endings).toBeGreaterThan(0);
      expect(story.difficulty).toBeTruthy();
      expect(story.order).toBeGreaterThan(0);
      expect(story.cover).toMatch(/^\/media\/(scenes|worlds)\//);
    }
  });

  it("与首启播种清单是同一组包（不多不少）", () => {
    const manifest = JSON.parse(
      readFileSync(join(SEED_DIR, "manifest.json"), "utf8"),
    ) as string[];
    expect([...manifest].sort()).toEqual(OFFICIAL_STORIES.map((s) => s.file).sort());
  });
});
