export interface CustomAudioAsset {
  id: string;
  name: string;
  ref: string;
}

const KEY = "axiforge.audio.custom.v1";

export function loadCustomAudio(): CustomAudioAsset[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CustomAudioAsset =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as CustomAudioAsset).id === "string" &&
        typeof (item as CustomAudioAsset).name === "string" &&
        typeof (item as CustomAudioAsset).ref === "string",
    );
  } catch {
    return [];
  }
}

export function addCustomAudio(asset: CustomAudioAsset): CustomAudioAsset[] {
  const next = [...loadCustomAudio().filter((item) => item.ref !== asset.ref), asset];
  if (typeof window !== "undefined") {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  }
  return next;
}

export function removeCustomAudio(id: string): CustomAudioAsset[] {
  const next = loadCustomAudio().filter((item) => item.id !== id);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  }
  return next;
}