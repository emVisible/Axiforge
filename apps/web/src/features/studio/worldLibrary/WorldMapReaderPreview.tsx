import { useEffect, useState } from "react";
import { Pencil } from "lucide-react";

import {
  emptyWorldReaderState,
  knownPinsOf,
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
import WorldMapBreadcrumb from "./WorldMapBreadcrumb";
import WorldMapCanvas from "./WorldMapCanvas";
import WorldMapLensBar from "./WorldMapLensBar";
import WorldMapReaderPlaceCard from "./WorldMapReaderPlaceCard";
import { readerPinsOf, revealPin, startPinOf } from "./worldReaderDiscovery";

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * 读者预览：只画公开 pin 与公开路线；发现模式下未发现的地点不画标记，只留迷雾。
 * 已知集合存在世界的读层里（按地图分桶），刷新、进子地图都不会丢。
 */
export default function WorldMapReaderPreview({
  world,
  map,
  onExit,
  onOpenMap,
}: {
  world: WorldDocumentV2;
  map: WorldMapV2;
  onExit: () => void;
  onOpenMap: (mapId: string) => void;
}) {
  const readerState = useWorldReaderState(world.id);
  const saveState = useSaveWorldReaderState();
  const clearState = useClearWorldReaderState();
  const [lensId, setLensId] = useState(map.activeLensId);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  /** null = 全部已知（没在发现模式）；集合 = 这张图上已发现的 pin */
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
  const discovered = knownPinIds
    ? map.pins.filter((pin) => knownPinIds.has(pin.id)).length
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

  if (readerState.data === undefined) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-ink-muted">
        读取读者发现记录...
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Badge variant="emerald">读者预览</Badge>
          <WorldMapBreadcrumb world={world} map={map} onOpenMap={onOpenMap} />
          <span className="whitespace-nowrap text-2xs text-ink-faint">只显示公开地点</span>
          {discovered !== null && <Badge variant="default">已发现 {discovered} 处</Badge>}
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={knownPinIds ? "secondary" : "primary"}
            disabled={!knownPinIds && !startPin}
            onClick={toggleDiscovery}
          >
            {knownPinIds ? "恢复全部已知" : "从起点预览"}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            icon={<Pencil className="h-3.5 w-3.5" />}
            onClick={onExit}
          >
            返回编辑
          </Button>
        </div>
      </header>
      {error && (
        <p role="alert" className="border-b border-danger/25 bg-danger/5 px-4 py-2 text-xs text-danger">
          {error}
        </p>
      )}
      <WorldMapLensBar map={previewMap} onChange={changeLens} />
      <div className="relative min-h-0 flex-1 p-3">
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
    </div>
  );
}
