import { useState } from "react";
import { Link } from "react-router";
import type { WorldDocumentV2, WorldEntityV2, WorldMapScale, WorldMapV2 } from "@axiforge/core";

import { Badge, Button, Card, CardGrid, Input, Select } from "@/shared/components/ui";
import { routes } from "@/shared/lib/routes";
import {
  WORLD_ENTITY_KIND_LABELS,
  WORLD_MAP_SCALE_LABELS,
} from "@/features/studio/worldLibrary/worldDefaults";

const NEW_MAP_SCALES: readonly WorldMapScale[] = ["world", "region", "city", "site", "interior", "route"];

export function WorldMapsSection({
  worldId,
  maps,
  onCreateMap,
}: {
  worldId: string;
  maps: readonly WorldMapV2[];
  onCreateMap?: (input: { title: string; scale: WorldMapScale }) => void;
}) {
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [scale, setScale] = useState<WorldMapScale>("region");
  const create = () => {
    onCreateMap?.({ title: title.trim(), scale });
    setTitle("");
    setCreating(false);
  };

  return (
    <section className="mt-8">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-ink">地图</h2>
        {onCreateMap && !creating && (
          <Button variant="secondary" size="sm" onClick={() => setCreating(true)}>新建地图</Button>
        )}
      </div>
      {onCreateMap && creating && (
        <Card variant="muted" padding="sm" className="mb-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <Input
                label="地图名称"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="留空就用尺度名"
              />
            </div>
            <div className="min-w-0 sm:w-40">
              <Select
                label="尺度"
                value={scale}
                onChange={(event) => setScale(event.target.value as WorldMapScale)}
              >
                {NEW_MAP_SCALES.map((item) => (
                  <option key={item} value={item}>{WORLD_MAP_SCALE_LABELS[item]}</option>
                ))}
              </Select>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={create}>创建</Button>
              <Button size="sm" variant="ghost" onClick={() => setCreating(false)}>取消</Button>
            </div>
          </div>
        </Card>
      )}
      {maps.length === 0 ? (
        <Card variant="muted" padding="sm">
          <p className="text-sm text-ink-muted">还没有地图；新建一张，或从项目迁移、导入世界包。</p>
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