import type { ItemSoundBindings, ItemSoundEvent } from "@axiforge/core";

import { AUDIO_ONE_SHOTS } from "./audioCatalog";
import { loadCustomAudio, type CustomAudioAsset } from "./customAudio";
import { resolveAssetRef } from "./assetRefs";

export const ITEM_SOUND_EVENTS: readonly {
  key: ItemSoundEvent;
  label: string;
  description: string;
}[] = [
  { key: "pickup", label: "拾取", description: "拿起来、装进背包时" },
  { key: "use", label: "使用", description: "打开、使用、触发时" },
  { key: "inspect", label: "查看", description: "查看物品详情时" },
  { key: "drop", label: "放下", description: "放下、放回、丢弃时" },
];

export interface ItemSoundOption {
  value: string;
  label: string;
  kind: "official" | "custom";
}

export function itemSoundOptions(
  custom: readonly CustomAudioAsset[] = loadCustomAudio(),
): ItemSoundOption[] {
  return [
    ...AUDIO_ONE_SHOTS.map((shot) => ({
      value: `audio-se:${shot.id}`,
      label: shot.name,
      kind: "official" as const,
    })),
    ...custom.map((asset) => ({
      value: asset.ref,
      label: asset.name,
      kind: "custom" as const,
    })),
  ];
}

export function itemSoundLabel(ref: string | null | undefined, options: readonly ItemSoundOption[]): string {
  if (!ref) return "无";
  return options.find((option) => option.value === ref)?.label ?? ref;
}

export function itemSoundCount(bindings: ItemSoundBindings | null | undefined): number {
  return bindings ? Object.values(bindings).filter(Boolean).length : 0;
}

export function itemSoundSrc(ref: string): string | null {
  return resolveAssetRef(ref);
}
