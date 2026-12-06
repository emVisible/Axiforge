import type { WorldDocumentV2, WorldMapScale } from "@axiforge/core";

export const MAP_GRAPH_NODE_WIDTH = 176;
export const MAP_GRAPH_NODE_HEIGHT = 68;

const COLUMN_GAP = 204;
const ROW_GAP = 116;
const PADDING = 20;

export interface MapGraphNode {
  readonly id: string;
  readonly title: string;
  readonly scale: WorldMapScale;
  readonly depth: number;
  readonly x: number;
  readonly y: number;
  readonly pinCount: number;
  readonly routeCount: number;
  readonly lensCount: number;
}

export interface MapGraphEdge {
  readonly from: string;
  readonly to: string;
}

export interface MapGraph {
  readonly nodes: readonly MapGraphNode[];
  readonly edges: readonly MapGraphEdge[];
  readonly width: number;
  readonly height: number;
}

/** 子图关系：父图声明与 pin 的 opensMapId 都算；未知 id、自环丢掉，重复边只留一条。 */
export function mapGraphEdges(world: WorldDocumentV2): MapGraphEdge[] {
  const ids = new Set(world.maps.map((map) => map.id));
  const seen = new Set<string>();
  const edges: MapGraphEdge[] = [];
  const push = (from: string | null, to: string | null | undefined) => {
    if (!from || !to || from === to) return;
    if (!ids.has(from) || !ids.has(to)) return;
    const key = `${from}->${to}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push({ from, to });
  };
  for (const map of world.maps) {
    push(map.parentMapId, map.id);
    for (const pin of map.pins) push(map.id, pin.opensMapId);
  }
  return edges;
}

function depthOf(world: WorldDocumentV2, edges: readonly MapGraphEdge[]): Map<string, number> {
  const children = new Map<string, string[]>();
  const incoming = new Set<string>();
  for (const edge of edges) {
    const list = children.get(edge.from);
    if (list) list.push(edge.to);
    else children.set(edge.from, [edge.to]);
    incoming.add(edge.to);
  }
  const depth = new Map<string, number>();
  const queue: string[] = [];
  const walk = () => {
    while (queue.length > 0) {
      const id = queue.shift() as string;
      const level = depth.get(id) ?? 0;
      for (const child of children.get(id) ?? []) {
        const known = depth.get(child);
        if (known !== undefined && known <= level + 1) continue;
        depth.set(child, level + 1);
        queue.push(child);
      }
    }
  };
  for (const map of world.maps) {
    if (incoming.has(map.id)) continue;
    depth.set(map.id, 0);
    queue.push(map.id);
  }
  walk();
  // 父链成环的图永远走不到：挑一张当根再走一遍，保证每张图都有位置且不死循环。
  for (let guard = 0; guard <= world.maps.length; guard += 1) {
    const missing = world.maps.find((map) => !depth.has(map.id));
    if (!missing) break;
    depth.set(missing.id, 0);
    queue.push(missing.id);
    walk();
  }
  return depth;
}

/** 世界级地图图：节点=地图，边=子图关系；同层从左到右，越深越靠下。 */
export function buildMapGraph(world: WorldDocumentV2): MapGraph {
  const edges = mapGraphEdges(world);
  const depth = depthOf(world, edges);
  const rows = new Map<number, typeof world.maps[number][]>();
  for (const map of world.maps) {
    const level = depth.get(map.id) ?? 0;
    const row = rows.get(level);
    if (row) row.push(map);
    else rows.set(level, [map]);
  }
  const levels = [...rows.keys()].sort((a, b) => a - b);
  const widest = Math.max(1, ...[...rows.values()].map((row) => row.length));
  const nodes: MapGraphNode[] = [];
  for (const level of levels) {
    (rows.get(level) ?? []).forEach((map, index) => {
      nodes.push({
        id: map.id,
        title: map.title,
        scale: map.scale,
        depth: level,
        x: PADDING + index * COLUMN_GAP,
        y: PADDING + level * ROW_GAP,
        pinCount: map.pins.length,
        routeCount: map.routes.length,
        lensCount: map.lenses.length,
      });
    });
  }
  return {
    nodes,
    edges,
    width: PADDING * 2 + (widest - 1) * COLUMN_GAP + MAP_GRAPH_NODE_WIDTH,
    height: PADDING * 2 + Math.max(0, levels.length - 1) * ROW_GAP + MAP_GRAPH_NODE_HEIGHT,
  };
}
