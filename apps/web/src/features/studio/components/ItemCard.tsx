import { Package } from "lucide-react";

import { Badge, Button, CardIcon, SuperCard } from "@/shared/components/ui";
import { getImageUrl } from "@/shared/lib/imageUrl";
import type { AssetItemResponse } from "@/shared/types/asset";

const rarityVariant = (rarity: string) => {
  if (rarity === "传说") return "amber" as const;
  if (rarity === "稀有") return "blue" as const;
  return "default" as const;
};

export default function ItemCard({
  item,
  onDelete,
  official = false,
  onFork,
  forking = false,
}: {
  item: AssetItemResponse;
  onDelete: () => void;
  official?: boolean;
  onFork?: () => void;
  forking?: boolean;
}) {
  const image = getImageUrl(item.image_path);
  return (
    <SuperCard
      to={`/studio/items/${item.id}`}
      onDelete={official ? undefined : onDelete}
      cover={
        image ? (
          <img
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            className="h-full w-full object-contain p-3"
          />
        ) : undefined
      }
      leading={
        image ? undefined : (
          <CardIcon>
            <Package className="h-5 w-5" strokeWidth={1.75} />
          </CardIcon>
        )
      }
      title={item.name}
      description={item.description || "暂无描述"}
      meta={item.ref_count ? `${item.ref_count} 个剧本引用` : undefined}
      badges={
        <>
          {official && (
            <Badge variant="brand" size="sm">
              官方
            </Badge>
          )}
          <Badge variant="default" size="sm">
            {item.category}
          </Badge>
          <Badge variant={rarityVariant(item.rarity)} size="sm">
            {item.rarity}
          </Badge>
          {item.mechanism_tags?.slice(0, 2).map((t) => (
            <Badge key={t} variant="amber" size="sm">
              {t}
            </Badge>
          ))}
          <Badge variant={item.is_public ? "emerald" : "default"} size="sm">
            {item.is_public ? "公开" : "私有"}
          </Badge>
          {item.effects.slice(0, 2).map((e) => (
            <Badge key={e} variant="brand" size="sm">
              {e}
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
