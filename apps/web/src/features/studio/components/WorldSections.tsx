import { Link } from "react-router";
import type { WorldDocumentV2, WorldEntityV2, WorldMapV2 } from "@axiforge/core";

import { Badge, Card, CardGrid } from "@/shared/components/ui";
import { routes } from "@/shared/lib/routes";
import {
  WORLD_ENTITY_KIND_LABELS,
  WORLD_MAP_SCALE_LABELS,
} from "@/features/studio/worldLibrary/worldDefaults";

export function WorldMapsSection({ worldId, maps }: { worldId: string; maps: readonly WorldMapV2[] }) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-base font-semibold text-ink">地图</h2>
      {maps.length === 0 ? (
        <Card variant="muted" padding="sm">
          <p className="text-sm text-ink-muted">还没有地图；从项目迁移或导入世界包后会带过来。</p>
        </Card>
      ) : (
        <CardGrid density="compact">
          {maps.map((map) => (
            <Link
              key={map.id}
              to={routes.worldMap(worldId, map.id)}
              className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <Card variant="interactive" padding="sm" className="h-full">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-medium text-ink">{map.title}</h3>
                  <Badge variant="default">{WORLD_MAP_SCALE_LABELS[map.scale]}</Badge>
                </div>
                <p className="mt-2 text-xs text-ink-muted">
                  {map.pins.length} 个 pin · {map.routes.length} 条路线 · {map.lenses.length} 个透镜
                </p>
                <p className="mt-2 text-2xs text-brand">打开地图 →</p>
              </Card>
            </Link>
          ))}
        </CardGrid>
      )}
    </section>
  );
}

function pinCount(world: WorldDocumentV2, entityId: string): number {
  return world.maps.reduce(
    (total, map) => total + map.pins.filter((pin) => pin.entityId === entityId).length,
    0,
  );
}

export function WorldPlacesSection({
  world,
  places,
}: {
  world: WorldDocumentV2;
  places: readonly WorldEntityV2[];
}) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-base font-semibold text-ink">地点</h2>
      {places.length === 0 ? (
        <Card variant="muted" padding="sm">
          <p className="text-sm text-ink-muted">还没有地点。打开地图，放下第一个地点。</p>
        </Card>
      ) : (
        <Card padding="none">
          <ul className="divide-y divide-border">
            {places.map((place) => (
              <li key={place.id} className="flex items-start justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-ink">{place.name}</span>
                    <Badge variant="default">{WORLD_ENTITY_KIND_LABELS[place.kind]}</Badge>
                  </div>
                  <p className="mt-1 truncate text-xs text-ink-muted">{place.summary || "还没有摘要。"}</p>
                </div>
                <span className="shrink-0 text-xs text-ink-faint">{pinCount(world, place.id)} 个 pin</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </section>
  );
}