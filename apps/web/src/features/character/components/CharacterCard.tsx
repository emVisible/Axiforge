import { Eye } from "lucide-react";

import { Badge, Button, SuperCard } from "@/shared/components/ui";
import { routes } from "@/shared/lib/routes";
import { getImageUrl } from "@/shared/lib/imageUrl";
import { resolvePortraitRef } from "./CharacterAvatar";
import type { Character } from "@/shared/types/character";

interface CharacterCardProps {
  character: Character;
  showStatus?: boolean;
  detailTo?: string;
  official?: boolean;
  onFork?: () => void;
  forking?: boolean;
}

function formatViews(n: number): string {
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export default function CharacterCard({
  character,
  showStatus = false,
  detailTo,
  official = false,
  onFork,
  forking = false,
}: CharacterCardProps) {
  const { anchor, demeanor, contour } = character.character_data;
  const displayName = character.name || anchor?.name || "未命名角色";
  const portrait = getImageUrl(resolvePortraitRef(character));

  return (
    <SuperCard
      to={detailTo ?? routes.characters.detail(character.id)}
      coverAspect="portrait"
      cover={
        portrait ? (
          <img
            src={portrait}
            alt={`${displayName} 立绘`}
            loading="lazy"
            decoding="async"
            draggable={false}
            className="h-full w-full object-contain p-2"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand/25 via-canvas to-brand/10 text-5xl font-semibold text-brand/50">
            {displayName[0] ?? "?"}
          </div>
        )
      }
      title={displayName}
      subtitle={anchor?.essence || "等待定义..."}
      description={
        anchor?.summary ||
        demeanor?.speech_style ||
        contour?.first_impression ||
        "还没有设定描述"
      }
      badges={
        <>
          {official && (
            <Badge variant="brand" size="sm">
              官方
            </Badge>
          )}
          {showStatus && (
            <Badge variant={character.is_public ? "emerald" : "default"} size="sm">
              {character.is_public ? "公开" : "私有"}
            </Badge>
          )}
          {(character.view_count ?? 0) > 0 && (
            <Badge variant="default" size="sm">
              <Eye className="mr-0.5 h-3 w-3" strokeWidth={1.75} />
              {formatViews(character.view_count ?? 0)}
            </Badge>
          )}
          {character.tags.slice(0, 3).map((tag) => (
            <span
              key={tag.id}
              className="rounded-full border px-2 py-0.5 text-2xs font-medium"
              style={{
                color: tag.color,
                borderColor: tag.color + "40",
                backgroundColor: tag.color + "10",
              }}
            >
              {tag.name}
            </span>
          ))}
          {character.tags.length > 3 && (
            <Badge variant="default" size="sm">
              +{character.tags.length - 3}
            </Badge>
          )}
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
