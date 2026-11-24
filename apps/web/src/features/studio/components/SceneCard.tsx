import { MapPin } from "lucide-react";

import { Badge, Button, CardIcon, SuperCard } from "@/shared/components/ui";
import { getImageUrl } from "@/shared/lib/imageUrl";
import type { AssetSceneResponse } from "@/shared/types/asset";

export default function SceneCard({
  scene,
  onDelete,
  official = false,
  onFork,
  forking = false,
}: {
  scene: AssetSceneResponse;
  onDelete: () => void;
  official?: boolean;
  onFork?: () => void;
  forking?: boolean;
}) {
  const image = getImageUrl(scene.image_path);
  const meta = [
    scene.location && `地点 · ${scene.location}`,
    scene.era && `时代 · ${scene.era}`,
    scene.atmosphere && `氛围 · ${scene.atmosphere}`,
    scene.states?.length ? `${scene.states.length} 个状态` : null,
    scene.ref_count ? `${scene.ref_count} 个剧本引用` : null,
  ]
    .filter(Boolean)
    .join("  ");

  return (
    <SuperCard
      to={`/studio/scenes/${scene.id}`}
      onDelete={official ? undefined : onDelete}
      cover={
        image ? (
          <img
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            className="h-full w-full object-cover"
          />
        ) : undefined
      }
      leading={
        image ? undefined : (
          <CardIcon>
            <MapPin className="h-5 w-5" strokeWidth={1.75} />
          </CardIcon>
        )
      }
      title={scene.name}
      description={scene.description || scene.world_setting || "暂无描述"}
      meta={meta || undefined}
      badges={
        <>
          {official && (
            <Badge variant="brand" size="sm">
              官方
            </Badge>
          )}
          <Badge variant={scene.is_public ? "emerald" : "default"} size="sm">
            {scene.is_public ? "公开" : "私有"}
          </Badge>
          {scene.tags.slice(0, 3).map((t) => (
            <Badge key={t} variant="brand" size="sm">
              {t}
            </Badge>
          ))}
        </>
      }
      footer={
        official && onFork ? (
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="secondary"
              loading={forking}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onFork();
              }}
            >
              Fork 为我的副本
            </Button>
          </div>
        ) : undefined
      }
    />
  );
}
