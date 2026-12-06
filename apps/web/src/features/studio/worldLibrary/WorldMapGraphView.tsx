import { useMemo } from "react";
import type { WorldDocumentV2 } from "@axiforge/core";

import { WORLD_MAP_SCALE_LABELS } from "./worldDefaults";
import {
  MAP_GRAPH_NODE_HEIGHT,
  MAP_GRAPH_NODE_WIDTH,
  buildMapGraph,
} from "./worldMapGraph";

/** 世界级地图图：只读总览，节点=地图，边=子图关系；点节点进入那张地图。 */
export default function WorldMapGraph({
  world,
  currentMapId = null,
  onOpenMap,
}: {
  world: WorldDocumentV2;
  currentMapId?: string | null;
  onOpenMap: (mapId: string) => void;
}) {
  const graph = useMemo(() => buildMapGraph(world), [world]);
  if (graph.nodes.length === 0) return null;
  const nodeById = new Map(graph.nodes.map((node) => [node.id, node]));

  return (
    <div
      role="group"
      aria-label="地图图"
      className="w-fit max-w-full overflow-x-auto rounded-xl border border-border bg-panel p-3"
    >
      <div className="relative" style={{ width: graph.width, height: graph.height }}>
        <svg
          className="pointer-events-none absolute inset-0 text-ink-faint"
          width={graph.width}
          height={graph.height}
          aria-hidden="true"
        >
          {graph.edges.map((edge) => {
            const from = nodeById.get(edge.from);
            const to = nodeById.get(edge.to);
            if (!from || !to) return null;
            return (
              <line
                key={`${edge.from}->${edge.to}`}
                x1={from.x + MAP_GRAPH_NODE_WIDTH / 2}
                y1={from.y + MAP_GRAPH_NODE_HEIGHT}
                x2={to.x + MAP_GRAPH_NODE_WIDTH / 2}
                y2={to.y}
                stroke="currentColor"
                strokeWidth="1.5"
              />
            );
          })}
        </svg>
        {graph.nodes.map((node) => (
          <button
            key={node.id}
            type="button"
            aria-label={`打开地图 ${node.title}`}
            aria-current={node.id === currentMapId ? "true" : undefined}
            style={{ left: node.x, top: node.y, width: MAP_GRAPH_NODE_WIDTH, height: MAP_GRAPH_NODE_HEIGHT }}
            className="absolute flex flex-col justify-center rounded-lg border border-border bg-surface px-3 text-left transition-colors hover:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            onClick={() => onOpenMap(node.id)}
          >
            <span className="truncate text-sm font-medium text-ink">{node.title}</span>
            <span className="truncate text-2xs text-ink-muted">
              {WORLD_MAP_SCALE_LABELS[node.scale]} · {node.pinCount} 个 pin
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
