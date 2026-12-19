import { useMemo } from "react";

import type { WorldDocumentV2 } from "@axiforge/core";

import { Badge, Button, Card } from "@/shared/components/ui";
import { routes } from "@/shared/lib/routes";
import { WORLD_ENTITY_KIND_LABELS } from "@/features/studio/worldLibrary/worldDefaults";
import { groupPublicEntities } from "../lib/publicWorldModel";

/**
 * 公开世界页的词条目录与故事目录。
 * 传进来的 world 已经是 `toPublicWorld` 之后的公开视图：秘密实体根本不在这里。
 */
export default function PublicWorldDirectory({ world }: { world: WorldDocumentV2 }) {
  const groups = useMemo(() => groupPublicEntities(world.entities), [world.entities]);

  return (
    <>
      <section className="mt-10" aria-labelledby="public-world-entities">
        <div className="flex items-end justify-between gap-3">
          <h2 id="public-world-entities" className="text-lg font-semibold text-ink">
            词条
          </h2>
          <span className="text-xs text-ink-faint">{world.entities.length} 条</span>
        </div>
        {groups.length === 0 ? (
          <p className="mt-3 text-sm text-ink-muted">这个世界还没有公开的词条。</p>
        ) : (
          <div className="mt-3 space-y-6">
            {groups.map((group) => (
              <div key={group.kind}>
                <h3 className="text-xs font-medium uppercase tracking-wider text-ink-faint">
                  {WORLD_ENTITY_KIND_LABELS[group.kind]}
                </h3>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {group.entities.map((entity) => (
                    <Card key={entity.id} padding="sm">
                      <h4 className="font-medium text-ink">{entity.name}</h4>
                      <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                        {entity.summary || "作者还没有补充简介。"}
                      </p>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {world.stories.length > 0 && (
        <section className="mt-10" aria-labelledby="public-world-stories">
          <div className="flex items-end justify-between gap-3">
            <h2 id="public-world-stories" className="text-lg font-semibold text-ink">
              故事
            </h2>
            <span className="text-xs text-ink-faint">{world.stories.length} 个</span>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {world.stories.map((story) => (
              <Card key={story.projectId} padding="sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-medium text-ink">{story.title}</h3>
                    {story.era && (
                      <Badge variant="default" size="sm">
                        {story.era}
                      </Badge>
                    )}
                  </div>
                  <Button
                    as="link"
                    to={routes.play(story.projectId)}
                    size="sm"
                    variant="secondary"
                    className="shrink-0"
                  >
                    开始阅读
                  </Button>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {story.summary || "作者还没有写这个故事的一句话。"}
                </p>
              </Card>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
