import type { BgLayer } from "@axiforge/core";

import { ASSET_CATALOG } from "./assetCatalog";
import { AUDIO_AMBIENCE, AUDIO_GROUPS, AUDIO_ONE_SHOTS } from "./audioCatalog";

/**
 * AXS 资产语义：官方目录 id 在运行时解析成媒体路径 / 运行时取值。
 * 旧剧本里的 `/media/...`、`group:<id>`、本地 `assets/...` 原样返回。
 */
const ASSET_BY_ID = new Map(ASSET_CATALOG.map((asset) => [asset.id, asset]));

function resolveAudioRef(ref: string): string | null {
  if (ref.startsWith("audio-group:")) {
    const id = ref.slice("audio-group:".length);
    return AUDIO_GROUPS.some((group) => group.id === id) ? `group:${id}` : null;
  }
  if (ref.startsWith("audio-se:")) {
    const id = ref.slice("audio-se:".length);
    return AUDIO_ONE_SHOTS.find((shot) => shot.id === id)?.src ?? null;
  }
  if (ref.startsWith("audio-amb:")) {
    const id = ref.slice("audio-amb:".length);
    return AUDIO_AMBIENCE.find((amb) => amb.id === id)?.src ?? null;
  }
  return null;
}

export function resolveAssetRef(
  ref: string | null | undefined,
): string | null {
  if (!ref) return null;
  const asset = ASSET_BY_ID.get(ref);
  if (asset?.category === "background" && asset.preview) return asset.preview;
  return resolveAudioRef(ref) ?? ref;
}

/** 目录背景自带的默认图层（含叠层）；未知 id 返回 null，调用方保持旧行为 */
export function catalogLayerFor(
  ref: string | null | undefined,
): BgLayer | null {
  if (!ref) return null;
  const asset = ASSET_BY_ID.get(ref);
  if (asset?.insert?.kind !== "bg") return null;
  return asset.insert.layer ?? "back";
}
