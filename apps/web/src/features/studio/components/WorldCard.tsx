import { Globe2 } from "lucide-react";

import { isOfficialWorldId, type WorldSummary } from "@axiforge/editor-core";
import { Badge, CardIcon, SuperCard } from "@/shared/components/ui";
import { routes } from "@/shared/lib/routes";
import {
  WORLD_ACCESS_LABELS,
  WORLD_CANON_LABELS,
} from "@/features/studio/worldLibrary/worldDefaults";

export default function WorldCard({ world }: { world: WorldSummary }) {
  return (
    <SuperCard
      to={routes.world(world.id)}
      leading={
        <CardIcon>
          <Globe2 className="h-5 w-5" strokeWidth={1.75} />
        </CardIcon>
      }
      title={world.title}
      description={world.logline || "还没有一句话。"}
      badges={
        <>
          {isOfficialWorldId(world.id) && (
            <Badge variant="amber" size="sm">官方 · 只读</Badge>
          )}
          <Badge
            variant={world.access === "public" ? "emerald" : world.access === "unlisted" ? "amber" : "default"}
            size="sm"
          >
            {WORLD_ACCESS_LABELS[world.access]}
          </Badge>
          <Badge variant={world.canonStatus === "canon" ? "brand" : "default"} size="sm">
            {WORLD_CANON_LABELS[world.canonStatus]}
          </Badge>
        </>
      }
      meta={`${world.mapCount} 地图 · ${world.entityCount} 实体`}
    />
  );
}