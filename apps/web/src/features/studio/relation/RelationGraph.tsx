import { useMemo, useRef, useState } from "react";
import type { RelationsMeta } from "@axiforge/core";
import { pairBand, type RelationNode } from "./relationDraft";

interface RelationGraphProps {
  doc: RelationsMeta;
  nodes: readonly RelationNode[];
  selected: { from: string; to: string } | null;
  onSelect: (from: string, to: string) => void;
}

const WIDTH = 520;
const HEIGHT = 300;
const CENTER = { x: WIDTH / 2, y: HEIGHT / 2 };
const RADIUS = 100;

const EDGE_COLORS = ["#7b8494", "#38bdf8", "#f59e0b", "#fb7185", "#34d399"];

function positions(nodes: readonly RelationNode[]) {
  return nodes.map((node, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / Math.max(nodes.length, 1);
    return {
      node,
      x: CENTER.x + Math.cos(angle) * RADIUS,
      y: CENTER.y + Math.sin(angle) * RADIUS,
    };
  });
}

export default function RelationGraph({
  doc,
  nodes,
  selected,
  onSelect,
}: RelationGraphProps) {
  const primary = doc.dimensions[0];
  const defaultPoints = useMemo(() => positions(nodes), [nodes]);
  const [overrides, setOverrides] = useState<Record<string, { x: number; y: number }>>({});
  const [dragging, setDragging] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<string | null>(null);
  const points = defaultPoints.map((point) => ({
    ...point,
    ...overrides[point.node.ref],
  }));
  const byRef = new Map(points.map((point) => [point.node.ref, point]));

  const moveNode = (clientX: number, clientY: number) => {
    const ref = dragRef.current;
    const svg = svgRef.current;
    if (!ref || !svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * WIDTH;
    const y = ((clientY - rect.top) / rect.height) * HEIGHT;
    setOverrides((prev) => ({
      ...prev,
      [ref]: {
        x: Math.min(WIDTH - 26, Math.max(26, x)),
        y: Math.min(HEIGHT - 26, Math.max(26, y)),
      },
    }));
  };

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border/60 px-3 py-2">
        <h3 className="text-2xs font-medium text-ink">关系图</h3>
        <div className="flex items-center gap-2">
          <span className="text-3xs text-ink-muted">可拖拽节点 · 只显示已定义的关系对</span>
          {Object.keys(overrides).length > 0 && (
            <button
              type="button"
              onClick={() => setOverrides({})}
              className="text-3xs text-ink-muted hover:text-accent"
            >
              重置布局
            </button>
          )}
        </div>
      </div>
      {nodes.length <= 1 ? (
        <p className="px-3 py-16 text-center text-sm text-ink-muted">
          工程还没有角色；先在剪辑台挂一个角色。
        </p>
      ) : (
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-[300px] w-full touch-none select-none"
          role="img"
          aria-label="关系图"
          onPointerMove={(event) => moveNode(event.clientX, event.clientY)}
          onPointerUp={() => {
            dragRef.current = null;
            setDragging(null);
          }}
        >
          <defs>
            <marker
              id="relation-arrow"
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#9aa4b2" />
            </marker>
          </defs>
          {doc.pairs.map((pair) => {
            const from = byRef.get(pair.from);
            const to = byRef.get(pair.to);
            if (!from || !to) return null;
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const length = Math.hypot(dx, dy) || 1;
            const offset = pair.from < pair.to ? 14 : -14;
            const cx = (from.x + to.x) / 2 - (dy / length) * offset;
            const cy = (from.y + to.y) / 2 + (dx / length) * offset;
            const band = pairBand(pair, primary);
            const bandIndex = primary
              ? Math.min(
                  EDGE_COLORS.length - 1,
                  Math.max(0, primary.bands.findIndex((b) => b.label === band) + 1),
                )
              : 0;
            const active = selected?.from === pair.from && selected.to === pair.to;
            return (
              <g
                key={pair.id}
                className="cursor-pointer"
                onClick={() => onSelect(pair.from, pair.to)}
              >
                <path
                  d={`M ${from.x} ${from.y} Q ${cx} ${cy} ${to.x} ${to.y}`}
                  fill="none"
                  stroke={active ? "#e8c07a" : EDGE_COLORS[bandIndex]}
                  strokeWidth={active ? 2.2 : 1.4}
                  opacity={active ? 1 : 0.7}
                  markerEnd="url(#relation-arrow)"
                />
                <text
                  x={cx}
                  y={cy - 4}
                  textAnchor="middle"
                  className="fill-ink-muted text-3xs"
                >
                  {band ?? primary?.label}
                </text>
              </g>
            );
          })}
          {points.map(({ node, x, y }) => {
            const labelX = x < CENTER.x - 4 ? x - 16 : x > CENTER.x + 4 ? x + 16 : x;
            const anchor = x < CENTER.x - 4 ? "end" : x > CENTER.x + 4 ? "start" : "middle";
            return (
              <g
                key={node.ref}
                aria-label={`拖拽节点 ${node.name}`}
                className={dragging === node.ref ? "cursor-grabbing" : "cursor-grab"}
                onPointerDown={(event) => {
                  event.stopPropagation();
                  dragRef.current = node.ref;
                  setDragging(node.ref);
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
              >
                <circle cx={x} cy={y} r={30} fill="transparent" />
                <circle
                  cx={x}
                  cy={y}
                  r={node.isPlayer ? 20 : 17}
                  className={node.isPlayer ? "fill-accent/20" : "fill-ink/[0.06]"}
                  stroke={node.isPlayer ? "#e8c07a" : "#5b6474"}
                  strokeWidth="1.2"
                />
                <text x={x} y={y + 4} textAnchor="middle" className="fill-ink text-3xs">
                  {node.name.slice(0, 1)}
                </text>
                <text x={labelX} y={y + 4} textAnchor={anchor} className="fill-ink-muted text-3xs">
                  {node.name}
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
}
