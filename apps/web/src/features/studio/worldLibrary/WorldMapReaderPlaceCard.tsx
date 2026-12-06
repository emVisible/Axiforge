import type { WorldEntityV2, WorldMapV2 } from "@axiforge/core";

import { Badge, Button } from "@/shared/components/ui";
import { WORLD_ENTITY_KIND_LABELS } from "./worldDefaults";

export default function WorldMapReaderPlaceCard({
  entity,
  childMap,
  onClose,
  onOpenMap,
}: {
  entity: WorldEntityV2;
  childMap?: WorldMapV2;
  onClose: () => void;
  onOpenMap: (mapId: string) => void;
}) {
  return (
    <aside
      aria-label="地点卡"
      className="absolute bottom-4 left-4 z-10 w-80 max-w-[calc(100%-2rem)] rounded-xl border border-border bg-surface/95 p-4 shadow-lg backdrop-blur"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Badge variant="default">{WORLD_ENTITY_KIND_LABELS[entity.kind]}</Badge>
          <h2 className="mt-2 truncate text-base font-semibold text-ink">{entity.name}</h2>
        </div>
        <button
          type="button"
          aria-label="关闭地点卡"
          className="rounded p-1 text-ink-muted hover:bg-panel hover:text-ink"
          onClick={onClose}
        >
          ×
        </button>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
        {entity.summary || "作者还没有补充这里的简介。"}
      </p>
      {childMap && (
        <Button
          size="sm"
          variant="secondary"
          className="mt-3"
          onClick={() => onOpenMap(childMap.id)}
        >
          进入子地图 · {childMap.title}
        </Button>
      )}
    </aside>
  );
}
