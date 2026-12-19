import { useEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import type { WorldDocumentV2, WorldMapV2, WorldPinV2 } from "@axiforge/core";

import { getImageUrl } from "@/shared/lib/imageUrl";
import MapEmptyHint from "./MapEmptyHint";
import WorldMapFog from "./WorldMapFog";
import WorldMapPinButton from "./WorldMapPinButton";
import WorldMapZoomControls from "./WorldMapZoomControls";
import { pinsInActiveLens } from "./worldMapDraft";
import { readerPinsOf, readerRoutesOf } from "./worldReaderDiscovery";
import { useFocusPin } from "./useFocusPin";
import {
  IDENTITY_VIEWPORT,
  PIN_RENDER_BUDGET,
  clampPan,
  clusterPins,
  fitRect,
  pinsInView,
  showsPinLabels,
  visibleRect,
  zoomAt,
  type MapViewport,
} from "./worldMapViewport";

type MapTool = "select" | "place" | "connect";

interface ImageSize {
  width: number;
  height: number;
}

interface OuterSize {
  width: number;
  height: number;
}

/** 拖动超过这个距离才算平移，否则仍是一次普通点击（放地点/取消选中）。 */
const PAN_THRESHOLD = 6;
const ZOOM_STEP = 1.25;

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
  knownPinIds,
  startPinId,
  focusPinId,
  pinFilter,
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
  knownPinIds?: ReadonlySet<string>;
  startPinId?: string | null;
  /** 要挪到视口中心的地点（搜索命中 / `?pin=` 分享链接） */
  focusPinId?: string | null;
  /** 只画通过过滤的地点（作者端的可见性筛选） */
  pinFilter?: (pin: WorldPinV2) => boolean;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragging = useRef<string | null>(null);
  const panStart = useRef<{ x: number; y: number; panX: number; panY: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [imageSize, setImageSize] = useState<ImageSize | null>(null);
  const [outerSize, setOuterSize] = useState<OuterSize>({ width: 0, height: 0 });
  const [surfaceSize, setSurfaceSize] = useState<OuterSize>({ width: 0, height: 0 });
  const [viewport, setViewport] = useState<MapViewport>(IDENTITY_VIEWPORT);
  const imageUrl = getImageUrl(map.image);
  const entityById = useMemo(
    () => new Map(world.entities.map((entity) => [entity.id, entity])),
    [world.entities],
  );
  const activeLens = map.lenses.find((lens) => lens.id === map.activeLensId) ?? map.lenses[0];
  const baseLayer = activeLens?.layers.find((layer) => layer.id === "layer:base");
  const showImage = Boolean(imageUrl) && (baseLayer?.visible ?? true);
  const fogged = readerView && knownPinIds !== undefined;
  const readerPins = readerView ? readerPinsOf(map) : pinsInActiveLens(map);
  const filteredPins = pinFilter ? readerPins.filter(pinFilter) : readerPins;
  const visiblePins = fogged
    ? filteredPins.filter((pin) => knownPinIds.has(pin.id))
    : filteredPins;
  const visiblePinIds = new Set(visiblePins.map((pin) => pin.id));
  const visibleRoutes = (readerView ? readerRoutesOf(map) : map.routes).filter(
    (route) => visiblePinIds.has(route.fromPinId) && visiblePinIds.has(route.toPinId),
  );
  const pinById = useMemo(
    () => new Map(visiblePins.map((pin) => [pin.id, pin])),
    [visiblePins],
  );

  const imageRatio = imageSize ? imageSize.width / imageSize.height : 16 / 9;
  const fitted = showImage && imageSize !== null && outerSize.width > 0 && outerSize.height > 0;
  const wide = outerSize.width / Math.max(1, outerSize.height) > imageRatio;
  const baseWidth = fitted ? (wide ? outerSize.height * imageRatio : outerSize.width) : surfaceSize.width;
  const baseHeight = fitted ? (wide ? outerSize.height : outerSize.width / imageRatio) : surfaceSize.height;
  const rect = visibleRect(viewport, baseWidth, baseHeight);
  const inViewPins = pinsInView(visiblePins, rect);
  const inViewIds = new Set(inViewPins.map((pin) => pin.id));
  const inViewRoutes = visibleRoutes.filter(
    (route) => inViewIds.has(route.fromPinId) || inViewIds.has(route.toPinId),
  );
  // 超预算时改画聚合点：选中与起点仍单独画，否则一放大就找不到自己在哪。
  const soloPins = inViewPins.filter((pin) => pin.id === selectedPinId || pin.id === startPinId);
  const soloIds = new Set(soloPins.map((pin) => pin.id));
  const clustered = inViewPins.length > PIN_RENDER_BUDGET;
  const clusters = clustered
    ? clusterPins(inViewPins.filter((pin) => !soloIds.has(pin.id)), rect)
    : [];
  const drawnPins = clustered ? soloPins : inViewPins;
  const drawnRoutes = clustered ? [] : inViewRoutes;
  const showLabels = showsPinLabels(inViewPins.length);

  useEffect(() => {
    setImageSize(null);
  }, [imageUrl]);

  useEffect(() => {
    setViewport(IDENTITY_VIEWPORT);
  }, [map.id]);

  // 定位到某个地点：把它挪到视口中心
  useFocusPin({ map, focusPinId: focusPinId ?? null, baseWidth, baseHeight, setViewport });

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

  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      setSurfaceSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(surface);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;
    const onWheel = (event: WheelEvent) => {
      // 只接管 Ctrl/Cmd+滚轮（含触控板捏合），普通滚轮留给页面滚动
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const box = surface.getBoundingClientRect();
      const factor = event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP;
      setViewport((current) => zoomAt(
        current,
        factor,
        event.clientX - box.left,
        event.clientY - box.top,
        baseWidth,
        baseHeight,
      ));
    };
    surface.addEventListener("wheel", onWheel, { passive: false });
    return () => surface.removeEventListener("wheel", onWheel);
  }, [baseWidth, baseHeight]);

  const pointOf = (event: PointerEvent | MouseEvent) => {
    const stage = stageRef.current;
    if (!stage) return { x: 0, y: 0 };
    const box = stage.getBoundingClientRect();
    if (box.width <= 0 || box.height <= 0) return { x: 0, y: 0 };
    return {
      x: Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)),
      y: Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)),
    };
  };

  const zoomBy = (factor: number) => setViewport((current) =>
    zoomAt(current, factor, baseWidth / 2, baseHeight / 2, baseWidth, baseHeight));

  return (
    <div
      ref={outerRef}
      role="application"
      aria-label="世界地图画布"
      aria-readonly={readOnly || undefined}
      tabIndex={0}
      className="relative flex h-full min-h-0 items-center justify-center overflow-hidden rounded-xl bg-panel p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      onKeyDown={(event) => {
        if (event.key === "+" || event.key === "=") zoomBy(ZOOM_STEP);
        else if (event.key === "-" || event.key === "_") zoomBy(1 / ZOOM_STEP);
        else if (event.key === "0" || event.key.toLowerCase() === "f") setViewport(IDENTITY_VIEWPORT);
        else return;
        event.preventDefault();
      }}
    >
      <div
        ref={surfaceRef}
        className="relative overflow-hidden rounded-lg border border-border bg-canvas"
        style={fitted ? { width: baseWidth, height: baseHeight } : { width: "100%", height: "100%" }}
        onClick={(event) => {
          if (suppressClick.current) {
            suppressClick.current = false;
            return;
          }
          if (readOnly) return;
          if ((event.target as Element).closest("button")) return;
          if (tool === "place") {
            const point = pointOf(event);
            onAddPlace(point.x, point.y);
          } else {
            onClear();
          }
        }}
        onPointerDown={(event) => {
          if ((event.target as Element).closest("button")) return;
          suppressClick.current = false;
          panStart.current = {
            x: event.clientX,
            y: event.clientY,
            panX: viewport.panX,
            panY: viewport.panY,
            moved: false,
          };
        }}
        onPointerMove={(event) => {
          if (dragging.current) {
            if (readOnly) return;
            const point = pointOf(event);
            onMovePin(dragging.current, point.x, point.y);
            return;
          }
          const start = panStart.current;
          if (!start) return;
          const dx = event.clientX - start.x;
          const dy = event.clientY - start.y;
          if (!start.moved && Math.hypot(dx, dy) < PAN_THRESHOLD) return;
          start.moved = true;
          setViewport((current) => clampPan({
            zoom: current.zoom,
            panX: start.panX - dx,
            panY: start.panY - dy,
          }, baseWidth, baseHeight));
        }}
        onPointerUp={() => {
          if (panStart.current?.moved) suppressClick.current = true;
          panStart.current = null;
          dragging.current = null;
        }}
        onPointerLeave={() => {
          if (panStart.current?.moved) suppressClick.current = true;
          panStart.current = null;
          dragging.current = null;
        }}
      >
        <div
          ref={stageRef}
          className="absolute left-0 top-0"
          style={{
            width: baseWidth,
            height: baseHeight,
            transform: `translate(${-viewport.panX}px, ${-viewport.panY}px) scale(${viewport.zoom})`,
            transformOrigin: "0 0",
            backgroundImage: showImage
              ? undefined
              : "linear-gradient(to right, var(--ax-border) 1px, transparent 1px), linear-gradient(to bottom, var(--ax-border) 1px, transparent 1px)",
            backgroundSize: showImage ? undefined : "34px 34px",
          }}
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
          {fogged && (
            <WorldMapFog
              width={baseWidth}
              height={baseHeight}
              pins={inViewPins}
              routes={inViewRoutes}
              pinById={pinById}
            />
          )}
          <svg className="pointer-events-none absolute inset-0 h-full w-full text-ink-muted" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
            {drawnRoutes.map((route) => {
              const from = pinById.get(route.fromPinId);
              const to = pinById.get(route.toPinId);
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

          {drawnPins.map((pin) => (
            <WorldMapPinButton
              key={pin.id}
              pin={pin}
              name={entityById.get(pin.entityId)?.name || "未知地点"}
              selected={pin.id === selectedPinId}
              connecting={pin.id === connectFrom}
              starting={pin.id === startPinId}
              showLabel={showLabels || pin.id === selectedPinId || pin.id === startPinId}
              readOnly={readOnly}
              zoom={viewport.zoom}
              onActivate={() => {
                if (readOnly) {
                  if (readerView) onSelectPin(pin.id);
                  else if (pin.opensMapId && onOpenPinMap) onOpenPinMap(pin.opensMapId);
                  return;
                }
                if (tool === "connect") onConnectPin(pin.id);
                else onSelectPin(pin.id);
              }}
              onGrab={() => {
                if (tool !== "select") return;
                onSelectPin(pin.id);
                dragging.current = pin.id;
              }}
            />
          ))}

          {clusters.map((cluster) => (
            <button
              key={cluster.key}
              type="button"
              aria-label={`聚合 ${cluster.count} 个地点`}
              style={{
                left: `${cluster.x * 100}%`,
                top: `${cluster.y * 100}%`,
                transform: `translate(-50%, -50%) scale(${1 / viewport.zoom})`,
              }}
              className="absolute rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              onClick={(event) => {
                event.stopPropagation();
                setViewport(fitRect(cluster.bounds, baseWidth, baseHeight));
              }}
            >
              <span className="grid h-7 min-w-7 place-items-center rounded-full border-2 border-surface bg-brand px-1 text-2xs font-medium text-on-brand shadow-sm">
                {cluster.count}
              </span>
            </button>
          ))}
        </div>

        {visiblePins.length === 0 && (
          <MapEmptyHint fogged={fogged} filtered={Boolean(pinFilter)} hasPins={map.pins.length > 0} />
        )}
      </div>

      <WorldMapZoomControls
        zoom={viewport.zoom}
        onZoomIn={() => zoomBy(ZOOM_STEP)}
        onZoomOut={() => zoomBy(1 / ZOOM_STEP)}
        onFit={() => setViewport(IDENTITY_VIEWPORT)}
      />
    </div>
  );
}
