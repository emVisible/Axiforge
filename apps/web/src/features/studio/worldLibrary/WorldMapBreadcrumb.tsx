import type { WorldDocumentV2, WorldMapV2 } from "@axiforge/core";

import { mapTrail } from "./worldMapDraft";

export default function WorldMapBreadcrumb({
  world,
  map,
  onOpenMap,
}: {
  world: WorldDocumentV2;
  map: WorldMapV2;
  onOpenMap: (mapId: string) => void;
}) {
  const trail = mapTrail(world, map.id);
  if (trail.length === 0) return <span className="truncate">{map.title}</span>;

  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <span className="shrink-0 text-ink-faint">{world.title}</span>
      {trail.map((item, index) => {
        const current = index === trail.length - 1;
        return (
          <span key={item.id} className="flex min-w-0 items-center gap-1.5">
            <span className="text-ink-faint">/</span>
            {current ? (
              <span className="max-w-[12rem] truncate text-ink">{item.title}</span>
            ) : (
              <button
                type="button"
                className="max-w-[10rem] truncate text-ink-muted hover:text-brand"
                onClick={() => onOpenMap(item.id)}
              >
                {item.title}
              </button>
            )}
          </span>
        );
      })}
    </div>
  );
}
