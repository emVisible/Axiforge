import { useState } from "react";
import { Pencil } from "lucide-react";

import type { WorldDocumentV2, WorldMapV2 } from "@axiforge/core";

import { Badge, Button } from "@/shared/components/ui";
import WorldMapBreadcrumb from "./WorldMapBreadcrumb";
import WorldMapCanvas from "./WorldMapCanvas";
import WorldMapLensBar from "./WorldMapLensBar";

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
  const [lensId, setLensId] = useState(map.activeLensId);
  const previewMap = map.lenses.some((lens) => lens.id === lensId)
    ? { ...map, activeLensId: lensId }
    : map;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <Badge variant="emerald">读者预览</Badge>
          <WorldMapBreadcrumb world={world} map={map} onOpenMap={onOpenMap} />
          <span className="text-2xs text-ink-faint">只显示公开地点</span>
        </div>
        <Button
          size="sm"
          variant="secondary"
          icon={<Pencil className="h-3.5 w-3.5" />}
          onClick={onExit}
        >
          返回编辑
        </Button>
      </header>
      <WorldMapLensBar map={previewMap} onChange={setLensId} />
      <div className="min-h-0 flex-1 p-3">
        <WorldMapCanvas
          world={world}
          map={previewMap}
          tool="select"
          selectedPinId={null}
          connectFrom={null}
          readOnly
          readerView
          onAddPlace={() => {}}
          onSelectPin={() => {}}
          onConnectPin={() => {}}
          onMovePin={() => {}}
          onClear={() => {}}
          onOpenPinMap={onOpenMap}
        />
      </div>
    </div>
  );
}
