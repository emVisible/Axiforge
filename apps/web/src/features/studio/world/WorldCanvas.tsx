import { useEffect, useRef, useState } from "react";
import type { WorldPage, WorldPlace, WorldRegion, WorldRoute } from "@axiforge/core";
import { LocateFixed, Minus, Plus } from "lucide-react";
import { worldImageUrl } from "@/shared/lib/worldMapAssets";

interface WorldCanvasProps {
  page: WorldPage;
  places: readonly WorldPlace[];
  routes: readonly WorldRoute[];
  regions: readonly WorldRegion[];
  selectedPlaceId: string | null;
  selectedRouteId: string | null;
  tool: "select" | "place" | "route";
  routeFrom: string | null;
  onAddPlace: (x: number, y: number) => void;
  onSelectPlace: (placeId: string) => void;
  onMovePlaceStart: () => void;
  onMovePlace: (placeId: string, x: number, y: number) => void;
  onMovePlaceEnd: () => void;
  onRouteTo: (placeId: string) => void;
  onClearSelection: () => void;
}

const MIN_ZOOM = 0.6;
const MAX_ZOOM = 2.6;

export default function WorldCanvas({
  page,
  places,
  routes,
  regions,
  selectedPlaceId,
  selectedRouteId,
  tool,
  routeFrom,
  onAddPlace,
  onSelectPlace,
  onMovePlaceStart,
  onMovePlace,
  onMovePlaceEnd,
  onRouteTo,
  onClearSelection,
}: WorldCanvasProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(page.defaultZoom || 1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [draggingPan, setDraggingPan] = useState(false);
  const panStart = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const dragged = useRef(false);
  const dragPlace = useRef<string | null>(null);
  const movedPlace = useRef(false);

  useEffect(() => {
    setZoom(page.defaultZoom || 1);
    setPan({ x: 0, y: 0 });
  }, [page.id, page.defaultZoom]);

  const imageSrc = worldImageUrl(page.image);
  const placeById = new Map(places.map((place) => [place.id, place]));
  const regionColors = new Map(
    regions.map((region) => [region.id, region.color ?? "#8b9eaa"]),
  );
  const markerColor = (place: WorldPlace) =>
    regionColors.get(place.regionIds[0] ?? "") ?? "#c9a86a";

  const pointFromEvent = (clientX: number, clientY: number) => {
    const rect = layerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0.5, y: 0.5 };
    return {
      x: Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (clientY - rect.top) / rect.height)),
    };
  };

  const zoomBy = (delta: number) => {
    setZoom((prev) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prev + delta)));
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border/60 px-3 py-2">
        <div className="min-w-0">
          <h2 className="truncate text-xs font-medium text-ink">{page.name}</h2>
          <p className="text-3xs text-ink-muted">
            {places.length} 地点 · {routes.length} 路线
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="缩小地图"
            onClick={() => zoomBy(-0.15)}
            className="rounded p-1 text-ink-muted hover:bg-ink/[0.05] hover:text-ink"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-10 text-center text-3xs tabular-nums text-ink-muted">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            aria-label="放大地图"
            onClick={() => zoomBy(0.15)}
            className="rounded p-1 text-ink-muted hover:bg-ink/[0.05] hover:text-ink"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="适配视图"
            title="适配视图"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            className="ml-1 rounded p-1 text-ink-muted hover:bg-ink/[0.05] hover:text-ink"
          >
            <LocateFixed className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <div
        role="application"
        aria-label="世界地图画布"
        className={`relative min-h-[420px] flex-1 touch-none overflow-hidden bg-canvas ${
          tool === "select" ? "cursor-grab" : "cursor-crosshair"
        } ${draggingPan ? "cursor-grabbing" : ""}`}
        onWheel={(event) => {
          event.preventDefault();
          zoomBy(event.deltaY > 0 ? -0.08 : 0.08);
        }}
        onPointerDown={(event) => {
          if (tool !== "select" || event.button !== 0) return;
          panStart.current = { x: event.clientX, y: event.clientY, px: pan.x, py: pan.y };
          dragged.current = false;
          setDraggingPan(true);
        }}
        onPointerMove={(event) => {
          if (!panStart.current) return;
          const dx = event.clientX - panStart.current.x;
          const dy = event.clientY - panStart.current.y;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragged.current = true;
          setPan({ x: panStart.current.px + dx, y: panStart.current.py + dy });
        }}
        onPointerUp={() => {
          panStart.current = null;
          setDraggingPan(false);
          if (tool === "select" && !dragged.current) onClearSelection();
          dragged.current = false;
        }}
        onPointerLeave={() => {
          panStart.current = null;
          setDraggingPan(false);
        }}
      >
        <div
          ref={layerRef}
          className="absolute inset-0 origin-center"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
          onClick={(event) => {
            if (tool !== "place" || dragged.current) return;
            const point = pointFromEvent(event.clientX, event.clientY);
            onAddPlace(point.x, point.y);
          }}
        >
          {imageSrc ? (
            <img
              src={imageSrc}
              alt=""
              draggable={false}
              className="pointer-events-none h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[linear-gradient(135deg,var(--ax-canvas)_25%,transparent_25%,transparent_50%,var(--ax-canvas)_50%,var(--ax-canvas)_75%,transparent_75%)] bg-[length:24px_24px]">
              <p className="rounded-lg bg-surface/80 px-3 py-2 text-xs text-ink-muted">
                还没有底图。右侧「页设置」可选一张背景图。
              </p>
            </div>
          )}

          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            {routes.map((route) => {
              const from = placeById.get(route.from);
              const to = placeById.get(route.to);
              if (!from || !to) return null;
              const active = route.id === selectedRouteId;
              return (
                <line
                  key={route.id}
                  x1={from.x * 100}
                  y1={from.y * 100}
                  x2={to.x * 100}
                  y2={to.y * 100}
                  vectorEffect="non-scaling-stroke"
                  stroke={active ? "#e8c07a" : "#74808f"}
                  strokeWidth={active ? 2.2 : 1.4}
                  strokeDasharray={route.kind === "sea" ? "4 3" : undefined}
                  opacity={active ? 1 : 0.65}
                />
              );
            })}
          </svg>

          {places.map((place) => {
            const active = place.id === selectedPlaceId;
            const routeSource = place.id === routeFrom;
            return (
              <button
                key={place.id}
                type="button"
                aria-label={`地点 ${place.name}`}
                className="absolute -translate-x-1/2 -translate-y-1/2 text-left"
                style={{ left: `${place.x * 100}%`, top: `${place.y * 100}%` }}
                onClick={(event) => {
                  event.stopPropagation();
                  if (tool === "route") {
                    onRouteTo(place.id);
                    return;
                  }
                  onSelectPlace(place.id);
                }}
                onPointerDown={(event) => {
                  if (tool !== "select" || event.button !== 0) return;
                  event.stopPropagation();
                  dragPlace.current = place.id;
                  movedPlace.current = false;
                  onMovePlaceStart();
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  if (dragPlace.current !== place.id) return;
                  const point = pointFromEvent(event.clientX, event.clientY);
                  movedPlace.current = true;
                  onMovePlace(place.id, point.x, point.y);
                }}
                onPointerUp={(event) => {
                  event.stopPropagation();
                  if (dragPlace.current !== place.id) return;
                  dragPlace.current = null;
                  onMovePlaceEnd();
                  if (!movedPlace.current) onSelectPlace(place.id);
                }}
              >
                <span
                  className={`block h-3.5 w-3.5 rounded-full border-2 shadow-sm ${
                    active || routeSource ? "ring-2 ring-accent/50" : ""
                  }`}
                  style={{
                    backgroundColor: markerColor(place),
                    borderColor: active ? "#e8c07a" : "#14181f",
                  }}
                />
                <span className="mt-1 block max-w-[120px] -translate-x-1/2 whitespace-nowrap rounded bg-canvas/85 px-1.5 py-0.5 text-3xs text-ink shadow-sm">
                  {place.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
