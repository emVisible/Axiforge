import type { PlayerSettings } from "@/shared/lib/playerSettings";
import type { AudioBus } from "@/shared/storage/audioCatalog";

/** 语音起来时：音乐让位到 35%，环境只轻退到 70% */
export const DUCK_MUSIC = 0.35;
export const DUCK_AMBIENCE = 0.7;

/** 循环层最终增益 = 总线音量 × 语音 ducking；结果夹在 0..1 */
export function layerGain(
  bus: AudioBus,
  settings: PlayerSettings,
  ducked: boolean,
): number {
  const busVolume = bus === "music" ? settings.bgmVolume : settings.ambienceVolume;
  const duck = ducked ? (bus === "music" ? DUCK_MUSIC : DUCK_AMBIENCE) : 1;
  return Math.max(0, Math.min(1, busVolume * duck));
}
