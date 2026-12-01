import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { normalizeWorldV2, validateWorldV2 } from "@axiforge/core";

describe("官方世界 jiaohuigang", () => {
  it("三张地图、地点与资产路径都通过归一化和结构校验", async () => {
    const raw = JSON.parse(await readFile(
      path.resolve(process.cwd(), "public/worlds/jiaohuigang.json"),
      "utf8",
    ));
    const normalized = normalizeWorldV2(raw);
    expect(normalized.issues).toEqual([]);
    const world = normalized.world;
    if (!world) throw new Error("world should normalize");
    expect(world.id).toBe("world:official/jiaohuigang");
    expect(world.maps.map((map) => map.scale)).toEqual(["world", "city", "interior"]);
    expect(world.maps.every((map) => map.image?.startsWith("/media/worlds/jiaohuigang/"))).toBe(true);
    const oldTown = world.maps.find((map) => map.id === "map:jiaohuigang/old-town");
    expect(oldTown?.lenses.map((lens) => lens.kind)).toEqual(["physical", "faction"]);
    expect(oldTown?.pins.some((pin) => pin.lensId === "lens:jiaohuigang/faction")).toBe(true);
    expect(world.entities.filter((entity) => entity.kind === "place").length).toBeGreaterThanOrEqual(10);
    expect(world.stories).toEqual([]);

    const errors = validateWorldV2(world).filter((issue) => issue.level === "error");
    expect(errors).toEqual([]);
  });
});