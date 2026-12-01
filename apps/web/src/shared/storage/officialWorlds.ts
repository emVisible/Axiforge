import { normalizeWorldV2 } from "@axiforge/core";
import type { WorldLibrary } from "@axiforge/editor-core";

export const OFFICIAL_WORLD_ID = "world:official/jiaohuigang";
const OFFICIAL_WORLD_URL = "/worlds/jiaohuigang.json";

export type OfficialWorldSeedOutcome = "present" | "seeded" | "failed";

/**
 * 官方世界只播种一次：已有同 id 的世界就不覆盖用户修改。
 * 只读由 WorldLibrary 的 official id 守卫保证；编辑必须 Fork。
 */
export async function seedOfficialWorld(library: WorldLibrary): Promise<OfficialWorldSeedOutcome> {
  const existing = await library.load(OFFICIAL_WORLD_ID);
  if (existing.ok) return "present";
  if (existing.error.code !== "not_found") return "failed";
  try {
    const response = await fetch(OFFICIAL_WORLD_URL);
    if (!response.ok) return "failed";
    const raw = await response.json();
    const normalized = normalizeWorldV2(raw);
    if (!normalized.world || normalized.world.id !== OFFICIAL_WORLD_ID) return "failed";
    const saved = await library.save(normalized.world, { allowOfficial: true });
    return saved.ok ? "seeded" : "failed";
  } catch {
    return "failed";
  }
}