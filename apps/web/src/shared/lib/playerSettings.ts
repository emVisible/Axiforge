/** Player 设置（v1.4 桥6）——按作品存 localStorage */

export interface PlayerSettings {
  textSpeedMs: number;
  autoDelayMs: number;
  bgmVolume: number;
  ambienceVolume: number;
  voiceVolume: number;
  seVolume: number;
  skipRead: boolean;
}

export const DEFAULT_PLAYER_SETTINGS: PlayerSettings = {
  textSpeedMs: 35,
  autoDelayMs: 2000,
  bgmVolume: 0.5,
  ambienceVolume: 0.6,
  voiceVolume: 0.9,
  seVolume: 0.8,
  skipRead: false,
};

/** 四条总线；音乐/环境走循环层，音效/语音是一次性通路 */
export const MIX_BUSES = [
  { key: "bgmVolume", label: "音乐" },
  { key: "ambienceVolume", label: "环境" },
  { key: "seVolume", label: "音效" },
  { key: "voiceVolume", label: "语音" },
] as const satisfies readonly { key: keyof PlayerSettings; label: string }[];

const KEY = (projectId: string) => `axiforge:player-settings:${projectId}`;

export function loadPlayerSettings(projectId: string): PlayerSettings {
  try {
    const raw = localStorage.getItem(KEY(projectId));
    if (!raw) return { ...DEFAULT_PLAYER_SETTINGS };
    return { ...DEFAULT_PLAYER_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PLAYER_SETTINGS };
  }
}

export function savePlayerSettings(
  projectId: string,
  settings: PlayerSettings,
): void {
  localStorage.setItem(KEY(projectId), JSON.stringify(settings));
}
