import { describe, expect, it } from "vitest";
import { defaultWorldLens, emptyWorldV2, type WorldDocumentV2, type WorldMapV2 } from "@axiforge/core";

import {
  MAP_GRAPH_NODE_HEIGHT,
  MAP_GRAPH_NODE_WIDTH,
  buildMapGraph,
  mapGraphEdges,
} from "./worldMapGraph";

function mapOf(id: string, parentMapId: string | null, opensMapIds: string[] = []): WorldMapV2 {
  return {
    id,
    title: id,
    scale: "city",
    parentMapId,
    variantOf: null,
    image: null,
    source: "blank",
    defaultZoom: 1,
    lenses: [defaultWorldLens()],
    activeLensId: "lens:physical",
    pins: opensMapIds.map((opensMapId, index) => ({
      id: `${id}:pin:${index}`,
      entityId: `place:${id}:${index}`,
      x: 0.5,
      y: 0.5,
      lensId: "lens:physical",
      layerId: "layer:base",
      icon: null,
      label: null,
      opensMapId,
      visibility: "reader" as const,
    })),
    routes: [],
  };
}

function worldOf(maps: WorldMapV2[]): WorldDocumentV2 {
  return { ...emptyWorldV2("雾港"), maps };
}

describe("worldMapGraph", () => {
  it("父图声明与 pin 的 opensMapId 都算子图关系，重复的只留一条", () => {
    const world = worldOf([
      mapOf("map:world", null, ["map:city"]),
      mapOf("map:city", "map:world", ["map:shop"]),
      mapOf("map:shop", "map:city"),
    ]);
    expect(mapGraphEdges(world)).toEqual([
      { from: "map:world", to: "map:city" },
      { from: "map:city", to: "map:shop" },
    ]);
  });

  it("未知 id 与自环丢掉，不留悬空边", () => {
    const world = worldOf([
      mapOf("map:world", "map:missing", ["map:world", "map:gone"]),
    ]);
    expect(mapGraphEdges(world)).toEqual([]);
  });

  it("层级按最短父链算，越深越靠下，同层从左到右", () => {
    const graph = buildMapGraph(worldOf([
      mapOf("map:world", null, ["map:city"]),
      mapOf("map:city", "map:world", ["map:shop"]),
      mapOf("map:shop", "map:city"),
      mapOf("map:isle", null),
    ]));
    const byId = new Map(graph.nodes.map((node) => [node.id, node]));
    expect(byId.get("map:world")?.depth).toBe(0);
    expect(byId.get("map:isle")?.depth).toBe(0);
    expect(byId.get("map:city")?.depth).toBe(1);
    expect(byId.get("map:shop")?.depth).toBe(2);
    expect(byId.get("map:world")?.y).toBe(byId.get("map:isle")?.y);
    expect(byId.get("map:world")?.x).toBeLessThan(byId.get("map:isle")?.x ?? 0);
    expect(byId.get("map:shop")?.y).toBeGreaterThan(byId.get("map:city")?.y ?? 0);
  });

  it("父链成环不会死循环，环里的图也拿到位置", () => {
    const graph = buildMapGraph(worldOf([
      mapOf("map:a", "map:b"),
      mapOf("map:b", "map:a"),
    ]));
    expect(graph.nodes.map((node) => node.id).sort()).toEqual(["map:a", "map:b"]);
    expect(graph.edges).toHaveLength(2);
  });

  it("画布尺寸包住所有节点；没有地图时是空图", () => {
    const graph = buildMapGraph(worldOf([
      mapOf("map:world", null, ["map:city", "map:isle"]),
      mapOf("map:city", "map:world"),
      mapOf("map:isle", "map:world"),
    ]));
    const right = Math.max(...graph.nodes.map((node) => node.x + MAP_GRAPH_NODE_WIDTH));
    const bottom = Math.max(...graph.nodes.map((node) => node.y + MAP_GRAPH_NODE_HEIGHT));
    expect(graph.width).toBeGreaterThanOrEqual(right);
    expect(graph.height).toBeGreaterThanOrEqual(bottom);
    expect(buildMapGraph(worldOf([])).nodes).toEqual([]);
  });
});
