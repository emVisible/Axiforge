import { useState } from "react";

import { Badge, Button } from "@/shared/components/ui";
import ImageLightbox from "@/shared/components/ImageLightbox";
import { getImageUrl } from "@/shared/lib/imageUrl";
import type { Character, CharacterData } from "@/shared/types/character";

interface CharacterSpriteGalleryProps {
  character: Character;
  onEdit: () => void;
  onAdjustAvatar?: () => void;
}

/** 角色详情「立绘」页：默认立绘主视觉 + 稳定比例的差分网格 + 大图查看 */
export default function CharacterSpriteGallery({
  character,
  onEdit,
  onAdjustAvatar,
}: CharacterSpriteGalleryProps) {
  const sprites = ((character.character_data as CharacterData)?.sprites ?? {}) as Record<
    string,
    string
  >;
  const entries = Object.entries(sprites).filter(([, url]) => Boolean(url));
  const defaultKey = sprites.neutral ? "neutral" : entries[0]?.[0];
  const featured = entries.find(([key]) => key === defaultKey) ?? entries[0];
  const rest = entries.filter(([key]) => key !== featured?.[0]);
  const [preview, setPreview] = useState<{ key: string; url: string } | null>(null);
  const previewUrl = preview ? getImageUrl(preview.url) : null;

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">立绘管理</h2>
          <p className="mt-1 text-xs text-ink-muted">
            默认立绘用于卡片与详情；表情差分供演出切换。
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {onAdjustAvatar && (
            <Button size="sm" variant="ghost" onClick={onAdjustAvatar}>
              调整头像
            </Button>
          )}
          <Button size="sm" onClick={onEdit}>
            编辑立绘
          </Button>
        </div>
      </div>

      {entries.length === 0 ? (
        <p className="py-12 text-center text-sm text-ink-muted">
          暂无立绘差分。点击「编辑立绘」上传默认立绘与表情差分。
        </p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(240px,340px)_1fr]">
          {featured && (
            <button
              type="button"
              onClick={() =>
                getImageUrl(featured[1]) &&
                setPreview({ key: featured[0], url: featured[1] })
              }
              className="group self-start overflow-hidden rounded-2xl border border-border bg-canvas text-left transition-colors hover:border-brand/40"
              aria-label={`查看默认立绘「${featured[0]}」大图`}
            >
              <div className="aspect-[2/3] w-full overflow-hidden">
                <img
                  src={getImageUrl(featured[1]) || ""}
                  alt={`${character.name} 默认立绘`}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="h-full w-full object-contain p-3 transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-border bg-surface px-4 py-3">
                <span className="text-sm font-medium text-ink">默认立绘</span>
                <Badge variant="brand" size="sm">
                  默认 · {featured[0]}
                </Badge>
              </div>
            </button>
          )}

          <div className="min-w-0">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium text-ink">表情差分</h3>
              <span className="text-xs text-ink-muted">{rest.length} 档</span>
            </div>
            {rest.length === 0 ? (
              <div className="flex min-h-40 items-center justify-center rounded-xl border border-dashed border-border px-6 text-center text-xs text-ink-muted">
                只有默认立绘。去「编辑立绘」添加 calm、smile 等差分，演出时才能换表情。
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-4">
                {rest.map(([key, url]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      getImageUrl(url) && setPreview({ key, url })
                    }
                    className="group overflow-hidden rounded-xl border border-border bg-canvas text-left transition-colors hover:border-brand/40"
                    aria-label={`查看「${key}」立绘大图`}
                  >
                    <div className="aspect-[2/3] w-full overflow-hidden">
                      <img
                        src={getImageUrl(url) || ""}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        className="h-full w-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <span className="block border-t border-border bg-surface px-3 py-2 text-xs font-medium text-ink-muted">
                      {key}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {preview && (
        <ImageLightbox
          src={previewUrl}
          alt={`${character.name}「${preview.key}」立绘`}
          title={`${character.name} · ${preview.key}`}
          onClose={() => setPreview(null)}
        />
      )}
    </div>
  );
}
