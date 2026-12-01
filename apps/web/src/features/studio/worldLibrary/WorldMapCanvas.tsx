import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import type { WorldDocumentV2, WorldMapV2 } from "@axiforge/core";

import { getImageUrl } from "@/shared/lib/imageUrl";

type MapTool = "select" | "place" | "connect";

interface ImageSize {
  width: number;
  height: number;
}

interface OuterSize {
  width: number;
  height: number;
}

export default function WorldMapCanvas({
  world,
  map,
  tool,
  selectedPinId,
  connectFrom,
  onAddPlace,
  onSelectPin,
  onConnectPin,
  onMovePin,
  onClear,
  onOpenPinMap,
  readOnly = false,
  readerView = false,
}: {
  world: WorldDocumentV2;
  map: WorldMapV2;
  tool: MapTool;
  selectedPinId: string | null;
  connectFrom: string | null;
  onAddPlace: (x: number, y: number) => void;
  onSelectPin: (pinId: string) => void;
  onConnectPin: (pinId: string) => void;
  onMovePin: (pinId: string, x: number, y: number) => void;
  onClear: () => void;
  onOpenPinMap?: (mapId: string) => void;
  readOnly?: boolean;
  readerView?: boolean;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const dragging = useRef<string | null>(null);
  const [imageSize, setImageSize] = useState<ImageSize | null>(null);
  const [outerSize, setOuterSize] = useState<OuterSize>({ width: 0, height: 0 });
  const imageUrl = getImageUrl(map.image);
  const entityById = new Map(world.entities.map((entity) => [entity.id, entity]));
  const activeLens = map.lenses.find((lens) => lens.id === map.activeLensId) ?? map.lenses[0];
  const baseLayer = activeLens?.layers.find((layer) => layer.id === "layer:base");
  const showImage = Boolean(imageUrl) && (baseLayer?.visible ?? true);
  const visibleLayerIds = new Set(
    activeLens?.layers.filter((layer) => layer.visible).map((layer) => layer.id) ?? [],
  );
  const visiblePins = map.pins.filter((pin) => {
    if (readerView && pin.visibility !== "reader") return false;
    if (activeLens && pin.lensId && pin.lensId !== activeLens.id) return false;
    if (activeLens && pin.layerId && !visibleLayerIds.has(pin.layerId)) return false;
    return true;
  });
  const visiblePinIds = new Set(visiblePins.map((pin) => pin.id));

  useEffect(() => {
    setImageSize(null);
  }, [imageUrl]);

  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      setOuterSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(outer);
    return () => observer.disconnect();
  }, []);

  const pointOf = (event: PointerEvent | MouseEvent) => {
    const surface = surfaceRef.current;
    if (!surface) return { x: 0, y: 0 };
    const rect = surface.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    };
  };

  const imageRatio = imageSize ? imageSize.width / imageSize.height : 16 / 9;
  const fit = showImage && imageSize && outerSize.width > 0 && outerSize.height > 0
    ? outerSize.width / outerSize.height > imageRatio
      ? { width: outerSize.height * imageRatio, height: outerSize.height }
      : { width: outerSize.width, height: outerSize.width / imageRatio }
    : { width: "100%", height: "100%" };

  return (
    <div
      ref={outerRef}
      role="application"
      aria-label="世界地图画布"
      aria-readonly={readOnly || undefined}
      className="flex h-full min-h-0 items-center justify-center overflow-hidden rounded-xl bg-panel p-2"
    >
      <div
        ref={surfaceRef}
        className="relative overflow-hidden rounded-lg border border-border bg-canvas"
        style={{
          ...fit,
          backgroundImage: showImage
            ? undefined
            : "linear-gradient(to right, var(--ax-border) 1px, transparent 1px), linear-gradient(to bottom, var(--ax-border) 1px, transparent 1px)",
          backgroundSize: showImage ? undefined : "34px 34px",
        }}
        onClick={(event) => {
          if (readOnly) return;
          if (event.target !== event.currentTarget) return;
          if (tool === "place") {
            const point = pointOf(event);
            onAddPlace(point.x, point.y);
          } else {
            onClear();
          }
        }}
        onPointerMove={(event) => {
          if (readOnly || !dragging.current) return;
          const point = pointOf(event);
          onMovePin(dragging.current, point.x, point.y);
        }}
        onPointerUp={() => { dragging.current = null; }}
        onPointerLeave={() => { dragging.current = null; }}
      >
        {showImage && imageUrl && (
          <img
            src={imageUrl}
            alt=""
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            onLoad={(event) => setImageSize({
              width: event.currentTarget.naturalWidth,
              height: event.currentTarget.naturalHeight,
            })}
          />
        )}
        <svg className="pointer-events-none absolute inset-0 h-full w-full text-ink-muted" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
          {map.routes.map((route) => {
            if (!visiblePinIds.has(route.fromPinId) || !visiblePinIds.has(route.toPinId)) return null;
            const from = visiblePins.find((pin) => pin.id === route.fromPinId);
            const to = visiblePins.find((pin) => pin.id === route.toPinId);
            if (!from || !to) return null;
            return (
              <line
                key={route.id}
                x1={from.x * 1000}
                y1={from.y * 1000}
                x2={to.x * 1000}
                y2={to.y * 1000}
                stroke="currentColor"
                strokeWidth="1.4"
                vectorEffect="non-scaling-stroke"
                opacity="0.5"
              />
            );
          })}
        </svg>

        {visiblePins.map((pin) => {
          const entity = entityById.get(pin.entityId);
          const name = entity?.name || "未知地点";
          const selected = pin.id === selectedPinId;
          const connecting = pin.id === connectFrom;
          return (
            <button
              key={pin.id}
              type="button"
              aria-label={`地点 ${name}`}
              title={readOnly && pin.opensMapId ? "打开子地图" : undefined}
              style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              onClick={(event) => {
                event.stopPropagation();
                if (readOnly) {
                  if (pin.opensMapId && onOpenPinMap) onOpenPinMap(pin.opensMapId);
                  return;
                }
                if (tool === "connect") onConnectPin(pin.id);
                else onSelectPin(pin.id);
              }}
              onPointerDown={(event) => {
                if (readOnly || tool !== "select") return;
                event.stopPropagation();
                onSelectPin(pin.id);
                dragging.current = pin.id;
              }}
            >
              <span
                className={[
                  "block h-3.5 w-3.5 rounded-full border-2 shadow-sm",
                  pin.visibility === "secret"
                    ? "border-dashed border-ink-muted bg-transparent"
                    : selected ? "border-surface bg-brand" : "border-surface bg-ink",
                  selected ? "ring-4 ring-brand/20" : "",
                  connecting ? "ring-4 ring-brand/30" : "",
                ].join(" ")}
              />
              <span
                className={[
                  "absolute left-1/2 top-4 -translate-x-1/2 whitespace-nowrap rounded border px-1.5 py-0.5 text-2xs",
                  pin.visibility === "secret"
                    ? "border-dashed border-border bg-surface/90 text-ink-muted"
                    : "border-border bg-surface/90 text-ink",
                ].join(" ")}
              >
                {name}
              </span>
            </button>
          );
        })}

        {visiblePins.length === 0 && (
          <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-ink-faint">
            {map.pins.length > 0 ? "这个透镜还没有 pin" : "点「放地点」，在图上放下第一个地点"}
          </p>
        )}
      </div>
    </div>
  );
}