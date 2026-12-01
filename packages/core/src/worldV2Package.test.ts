import { describe, expect, it } from "vitest";
import {
  defaultWorldLens,
  emptyWorldV2,
  type WorldDocumentV2,
} from "./worldV2";
import { normalizeWorldV2 } from "./worldV2Normalize";
import {
  createWorldArtifact,
  parseWorldArtifact,
  serializeWorldArtifact,
} from "./worldV2Package";

const world: WorldDocumentV2 = {
  ...emptyWorldV2("回声世界"),
  id: "world:echo",
  entities: [
    {
      id: "place:shop",
      kind: "place",
      name: "回声修复店",
      summary: "门边挂着黄铜铃。",
      refs: { scenes: ["scene:shop"] },
    },
  ],
  maps: [
    {
      id: "map:echo",
      title: "交汇港",
      scale: "world",
      parentMapId: null,
      variantOf: null,
      image: "bg:echo/world",
      source: "catalog",
      defaultZoom: 1,
      lenses: [defaultWorldLens()],
      activeLensId: "lens:physical",
      pins: [
        {
          id: "pin:shop",
          entityId: "place:shop",
          x: 0.4,
          y: 0.6,
          lensId: "lens:physical",
          layerId: "layer:base",
          label: "回声修复店",
          visibility: "reader",
        },
      ],
      routes: [],
    },
  ],
};

describe("世界包", () => {
  it("序列化往返保留世界与导出时间", () => {
    const artifact = createWorldArtifact(world, "2026-11-28T00:00:00.000Z");
    const parsed = parseWorldArtifact(serializeWorldArtifact(artifact));
    expect(parsed.artifact?.world).toEqual(normalizeWorldV2(world).world);
    expect(parsed.artifact?.exportedAt).toBe("2026-11-28T00:00:00.000Z");
    expect(parsed.issues).toEqual([]);
  });

  it("坏 JSON/错格式/错版本/坏契约拒绝", () => {
    expect(parseWorldArtifact("{").artifact).toBeNull();
    expect(parseWorldArtifact("null").artifact).toBeNull();
    expect(
      parseWorldArtifact(JSON.stringify({ ...createWorldArtifact(world), format: "x" }))
        .issues[0],
    ).toContain("format");
    expect(
      parseWorldArtifact(JSON.stringify({ ...createWorldArtifact(world), version: 2 }))
        .issues[0],
    ).toContain("版本");
    expect(parseWorldArtifact("{}").artifact).toBeNull();
    expect(
      parseWorldArtifact(JSON.stringify(createWorldArtifact({ ...world, maps: [] })))
        .artifact,
    ).not.toBeNull();
  });

  it("结构坏到不可归一的世界整包拒绝", () => {
    const artifact = createWorldArtifact(world);
    const parsed = parseWorldArtifact(
      JSON.stringify({ ...artifact, world: { version: 1 } }),
    );
    expect(parsed.artifact).toBeNull();
    expect(parsed.issues.length).toBeGreaterThan(0);
  });
});
