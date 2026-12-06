import { useState } from "react";
import { ArrowLeft, Eye, GitFork } from "lucide-react";

import type { WorldDocumentV2, WorldMapV2 } from "@axiforge/core";

import {
  Badge,
  Button,
  WorkspaceHeader,
  WorkspaceToolbar,
} from "@/shared/components/ui";
import WorldMapBreadcrumb from "./WorldMapBreadcrumb";
import WorldMapCanvas from "./WorldMapCanvas";
import WorldMapLensBar from "./WorldMapLensBar";
import WorldMapReaderPreview from "./WorldMapReaderPreview";
import { WORLD_MAP_SCALE_LABELS } from "./worldDefaults";

/**
 * 官方世界的地图页：作者数据只读，但读者预览照常可用——
 * 只读保护的是世界文档，读者进度属于读层，官方世界同样可以记录。
 */
export default function WorldMapOfficialView({
  world,
  map,
  saveError,
  forking,
  onLeave,
  onFork,
  onOpenMap,
}: {
  world: WorldDocumentV2;
  map: WorldMapV2;
  saveError: string | null;
  forking: boolean;
  onLeave: () => void;
  onFork: () => void;
  onOpenMap: (mapId: string) => void;
}) {
  const [lensId, setLensId] = useState<string | null>(null);
  const [readerPreview, setReaderPreview] = useState(false);
  const previewMap = lensId && map.lenses.some((lens) => lens.id === lensId)
    ? { ...map, activeLensId: lensId }
    : map;

  if (readerPreview) {
    return (
      <WorldMapReaderPreview
        key={map.id}
        world={world}
        map={map}
        onExit={() => setReaderPreview(false)}
        onOpenMap={onOpenMap}
      />
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <WorkspaceHeader
        variant="dense"
        leading={
          <button type="button" onClick={onLeave} className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />世界
          </button>
        }
        title={
          <div className="flex min-w-0 items-center gap-2">
            <WorldMapBreadcrumb world={world} map={map} onOpenMap={onOpenMap} />
            <Badge variant="default">尺度 · {WORLD_MAP_SCALE_LABELS[map.scale]}</Badge>
            <Badge variant="amber">官方 · 只读</Badge>
          </div>
        }
        actions={
          <WorkspaceToolbar>
            <Button size="toolbar" variant="ghost" icon={<Eye className="h-3.5 w-3.5" />} onClick={() => setReaderPreview(true)}>
              读者预览
            </Button>
            <Button size="sm" variant="secondary" icon={<GitFork className="h-3.5 w-3.5" />} onClick={onFork} loading={forking}>
              Fork 为副本
            </Button>
          </WorkspaceToolbar>
        }
      />
      <p className="border-b border-border bg-panel px-4 py-2 text-xs text-ink-muted">
        官方地图只读；Fork 世界后才能编辑底图、地点与路线。
      </p>
      {saveError && <p role="alert" className="border-b border-danger/25 bg-danger/5 px-4 py-2 text-xs text-danger">{saveError}</p>}
      <WorldMapLensBar map={previewMap} onChange={setLensId} />
      <div className="min-h-0 flex-1 p-3">
        <WorldMapCanvas
          world={world}
          map={previewMap}
          tool="select"
          selectedPinId={null}
          connectFrom={null}
          readOnly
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
