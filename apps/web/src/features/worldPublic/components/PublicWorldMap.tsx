import { useEffect, useState } from "react";

import {
  emptyWorldReaderState,
  knownPinsOf,
  readerPinsOf,
  revealPin,
  startPinOf,
  withKnownPins,
  type WorldDocumentV2,
  type WorldMapV2,
} from "@axiforge/core";

import { Badge, Button } from "@/shared/components/ui";
import {
  useClearWorldReaderState,
  useSaveWorldReaderState,
  useWorldReaderState,
} from "@/shared/hooks/useWorlds";
import WorldMapCanvas from "@/features/studio/worldLibrary/WorldMapCanvas";
import WorldMapLensBar from "@/features/studio/worldLibrary/WorldMapLensBar";
import WorldMapReaderPlaceCard from "@/features/studio/worldLibrary/WorldMapReaderPlaceCard";
import { WORLD_MAP_SCALE_LABELS } from "@/features/studio/worldLibrary/worldDefaults";

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * 公开世界页的地图（读者视角）。
 *
 * 与工作台的读者预览共用同一套规则：只画公开 pin 与公开路线；发现模式下来发现的地点
 * 不画标记只留迷雾；点开一个地点就顺着公开路线揭示相邻地点。已知集合存在世界的读层里
 * （按地图分桶），刷新/换地图不会丢，也不写进世界文档。
 */
export default function PublicWorldMap({
  world,
  map,
  onOpenMap,
}: {
  world: WorldDocumentV2;
  map: WorldMapV2;
  onOpenMap: (mapId: string) => void;
}) {
  const readerState = useWorldReaderState(world.id);
  const saveState = useSaveWorldReaderState();
  const clearState = useClearWorldReaderState();
  const [lensId, setLensId] = useState(map.activeLensId);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  /** null = 全部公开地点可见（未开启发现模式）；集合 = 这张图上已发现的地点 */
  const [knownPinIds, setKnownPinIds] = useState<Set<string> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const previewMap = map.lenses.some((lens) => lens.id === lensId)
    ? { ...map, activeLensId: lensId }
    : map;
  const startPin = startPinOf(previewMap);
  const selectedPin = previewMap.pins.find((pin) => pin.id === selectedPinId);
  const selectedEntity = world.entities.find((entity) => entity.id === selectedPin?.entityId);
  const childMap = selectedPin?.opensMapId
    ? world.maps.find((item) => item.id === selectedPin.opensMapId)
    : undefined;
  const readerPinCount = readerPinsOf(previewMap).length;
  const discovered = knownPinIds
    ? previewMap.pins.filter((pin) => knownPinIds.has(pin.id)).length
    : null;

  useEffect(() => {
    const stored = readerState.data;
    if (stored === undefined) return;
    if (!stored) {
      setKnownPinIds(null);
      return;
    }
    const ids = knownPinsOf(stored, map.id);
    const seed = startPinOf(map);
    setKnownPinIds(new Set(ids.length ? ids : seed ? [seed.id] : []));
  }, [readerState.data, map]);

  const persist = (next: Set<string>) => {
    const onMap = new Set(map.pins.map((pin) => pin.id));
    const ids = [...next].filter((id) => onMap.has(id));
    setError(null);
    saveState.mutate(
      withKnownPins(readerState.data ?? emptyWorldReaderState(world.id), map.id, ids),
      { onError: (cause) => setError(messageOf(cause)) },
    );
  };

  const changeLens = (next: string) => {
    const nextMap = map.lenses.some((lens) => lens.id === next)
      ? { ...map, activeLensId: next }
      : map;
    setLensId(next);
    setSelectedPinId(null);
    if (!knownPinIds) return;
    if (readerPinsOf(nextMap).some((pin) => knownPinIds.has(pin.id))) return;
    const seed = startPinOf(nextMap);
    if (!seed) return;
    const revealed = revealPin(nextMap, knownPinIds, seed.id);
    setKnownPinIds(revealed);
    persist(revealed);
  };

  const toggleDiscovery = () => {
    setSelectedPinId(null);
    setError(null);
    if (knownPinIds) {
      setKnownPinIds(null);
      clearState.mutate(world.id, { onError: (cause) => setError(messageOf(cause)) });
      return;
    }
    if (!startPin) return;
    const next = new Set([startPin.id]);
    setKnownPinIds(next);
    persist(next);
  };

  const selectPin = (pinId: string) => {
    setSelectedPinId(pinId);
    if (!knownPinIds) return;
    const next = revealPin(previewMap, knownPinIds, pinId);
    if (next.size === knownPinIds.size) return;
    setKnownPinIds(next);
    persist(next);
  };

  return (
    <div className="mt-3 overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h3 className="truncate text-sm font-medium text-ink">{map.title}</h3>
          <Badge variant="default">尺度 · {WORLD_MAP_SCALE_LABELS[map.scale]}</Badge>
          {discovered !== null && <Badge variant="default">已发现 {discovered} 处</Badge>}
        </div>
        <Button
          size="sm"
          variant={knownPinIds ? "secondary" : "primary"}
          disabled={!knownPinIds && !startPin}
          onClick={toggleDiscovery}
        >
          {knownPinIds ? "显示全部地点" : "从起点探索"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="border-b border-danger/25 bg-danger/5 px-4 py-2 text-xs text-danger">
          {error}
        </p>
      )}
      <WorldMapLensBar map={previewMap} onChange={changeLens} />
      {readerPinCount === 0 ? (
        <p className="grid h-[320px] place-items-center text-sm text-ink-faint">
          这个视角下还没有公开的地点。
        </p>
      ) : readerState.data === undefined ? (
        <p className="grid h-[320px] place-items-center text-sm text-ink-muted">
          正在读取探索记录…
        </p>
      ) : (
        <div className="relative h-[52vh] min-h-[320px] max-h-[560px] p-3">
          <WorldMapCanvas
            world={world}
            map={previewMap}
            tool="select"
            selectedPinId={selectedPinId}
            connectFrom={null}
            readOnly
            readerView
            knownPinIds={knownPinIds ?? undefined}
            startPinId={knownPinIds ? startPin?.id : null}
            onAddPlace={() => {}}
            onSelectPin={selectPin}
            onConnectPin={() => {}}
            onMovePin={() => {}}
            onClear={() => setSelectedPinId(null)}
            onOpenPinMap={onOpenMap}
          />
          {selectedEntity && (
            <WorldMapReaderPlaceCard
              entity={selectedEntity}
              childMap={childMap}
              onClose={() => setSelectedPinId(null)}
              onOpenMap={onOpenMap}
            />
          )}
        </div>
      )}
    </div>
  );
}
