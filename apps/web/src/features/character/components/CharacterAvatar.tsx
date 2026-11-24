import { cn } from "@/shared/components/ui";
import { getImageUrl } from "@/shared/lib/imageUrl";
import type { Character, CharacterAvatar as CharacterAvatarCrop } from "@/shared/types/character";

/** 头像取材：显式选择的差分 → 主立绘 → neutral 差分 → 任一已上传差分 */
export function resolveAvatarRef(character: Character): string | null {
  const data = character.character_data;
  const sprites = data?.sprites ?? {};
  const avatar = data?.avatar;
  if (avatar?.source === "sprite" && avatar.key && sprites[avatar.key]) {
    return sprites[avatar.key]!;
  }
  if (character.image_path) return character.image_path;
  if (sprites.neutral) return sprites.neutral;
  return Object.values(sprites).find((value) => Boolean(value)) ?? null;
}

/** 角色卡的默认立绘：neutral 优先，其次主图、任一分差；不跟随头像裁剪 */
export function resolvePortraitRef(character: Character): string | null {
  const data = character.character_data;
  const sprites = data?.sprites ?? {};
  return (
    sprites.neutral ??
    character.image_path ??
    Object.values(sprites).find((value) => Boolean(value)) ??
    null
  );
}

export function avatarImageStyle(avatar?: CharacterAvatarCrop): {
  objectPosition: string;
  transform: string;
  transformOrigin: string;
} {
  const x = avatar?.x ?? 50;
  const y = avatar?.y ?? 50;
  const zoom = avatar?.zoom ?? 1;
  return {
    objectPosition: `${x}% ${y}%`,
    transform: `scale(${zoom})`,
    transformOrigin: `${x}% ${y}%`,
  };
}

interface CharacterAvatarProps {
  character: Character;
  className?: string;
  fallbackClassName?: string;
}

/** 角色卡/详情共用头像：修复本地素材 ref 的空图，并应用手动裁剪焦点 */
export default function CharacterAvatar({
  character,
  className,
  fallbackClassName,
}: CharacterAvatarProps) {
  const ref = resolveAvatarRef(character);
  const url = getImageUrl(ref);
  if (!url) {
    return (
      <div
        aria-hidden
        className={cn(
          "flex items-center justify-center rounded-xl bg-gradient-to-br from-brand/80 to-brand font-bold text-white",
          className,
          fallbackClassName,
        )}
      >
        {character.name?.[0] || "?"}
      </div>
    );
  }
  return (
    <div className={cn("overflow-hidden", className)}>
      <img
        src={url}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        className="h-full w-full object-cover"
        style={avatarImageStyle(character.character_data?.avatar)}
      />
    </div>
  );
}
