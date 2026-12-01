/** 循环层走音乐或环境总线；音效与语音是独立的一次性通路 */
export type AudioBus = "music" | "ambience";

export interface AudioLayer {
  label: string;
  src: string;
  volume: number;
  bus: AudioBus;
  fadeInMs?: number;
}

export interface AudioGroup {
  id: string;
  name: string;
  description: string;
  /** 可独立调音量的循环层；运行时按层混音 */
  layers: AudioLayer[];
  /** 兼容旧剧本的预混文件 */
  src: string;
  durationSec: number;
}

export interface AudioOneShot {
  id: string;
  name: string;
  description: string;
  src: string;
}

/** 官方音频组：每层走音乐/环境总线，运行时按层与总线混音 */
export const AUDIO_GROUPS: readonly AudioGroup[] = [
  {
    id: "rain-night",
    name: "雨夜·旧港",
    description: "雨声 + 低频铺底 + 远处汽笛",
    layers: [
      { label: "雨声", src: "/media/audio/layers-rain.mp3", volume: 0.62, bus: "ambience", fadeInMs: 600 },
      { label: "低频铺底", src: "/media/audio/layers-rain-pad.mp3", volume: 0.34, bus: "music" },
      { label: "远处汽笛", src: "/media/audio/layers-horn.mp3", volume: 0.24, bus: "ambience" },
    ],
    src: "/media/audio/rain-night.mp3",
    durationSec: 30,
  },
  {
    id: "rain-piano",
    name: "雨夜·轻钢琴",
    description: "雨声 + 轻钢琴，推门时配一声黄铜铃",
    layers: [
      { label: "雨声", src: "/media/audio/layers-rain.mp3", volume: 0.46, bus: "ambience", fadeInMs: 600 },
      { label: "轻钢琴", src: "/media/audio/layers-piano.mp3", volume: 0.52, bus: "music", fadeInMs: 900 },
    ],
    src: "/media/audio/rain-piano.mp3",
    durationSec: 30,
  },
  {
    id: "shop-warm",
    name: "旧店·暖灯",
    description: "室内底噪 + 钟摆 + 暖色铺底",
    layers: [
      { label: "室内底噪", src: "/media/audio/layers-room.mp3", volume: 0.5, bus: "ambience" },
      { label: "钟摆", src: "/media/audio/layers-clock.mp3", volume: 0.22, bus: "ambience" },
      { label: "暖色铺底", src: "/media/audio/layers-shop-pad.mp3", volume: 0.3, bus: "music" },
    ],
    src: "/media/audio/shop-warm.mp3",
    durationSec: 30,
  },
  {
    id: "memory-static",
    name: "旧录音带",
    description: "黑胶底噪 + 断续静电 + 暖垫",
    layers: [
      { label: "黑胶底噪", src: "/media/audio/layers-vinyl.mp3", volume: 0.4, bus: "ambience" },
      { label: "断续静电", src: "/media/audio/layers-hiss.mp3", volume: 0.3, bus: "ambience" },
      { label: "暖垫", src: "/media/audio/layers-memory-pad.mp3", volume: 0.34, bus: "music" },
    ],
    src: "/media/audio/memory-static.mp3",
    durationSec: 24,
  },
];

export function audioGroupTrack(group: AudioGroup): string {
  return `group:${group.id}`;
}

/** 逐层音量覆盖的稳定键：组 + 层源文件（顺序变化不影响） */
export function audioLayerKey(group: AudioGroup, layer: AudioLayer): string {
  return `${group.id}#${layer.src}`;
}

/** `group:<id>` → 可混音官方组；普通路径/自定义 ref 返回 null */
export function resolveAudioGroup(track: string | null | undefined): AudioGroup | null {
  if (!track?.startsWith("group:")) return null;
  const id = track.slice("group:".length);
  return AUDIO_GROUPS.find((group) => group.id === id) ?? null;
}

export interface AudioAmbience {
  id: string;
  name: string;
  description: string;
  src: string;
}

/** 独立环境声：可与任意 BGM 并行循环，走环境总线 */
export const AUDIO_AMBIENCE: readonly AudioAmbience[] = [
  {
    id: "rain",
    name: "雨幕",
    description: "持续的雨声底噪",
    src: "/media/audio/layers-rain.mp3",
  },
  {
    id: "room",
    name: "室内底噪",
    description: "旧屋的安静空气",
    src: "/media/audio/layers-room.mp3",
  },
  {
    id: "vinyl",
    name: "黑胶底噪",
    description: "唱针划过旧唱片的细响",
    src: "/media/audio/layers-vinyl.mp3",
  },
];

export function ambienceTrack(ambience: AudioAmbience): string {
  return `audio-amb:${ambience.id}`;
}

export const AUDIO_ONE_SHOTS: readonly AudioOneShot[] = [
  {
    id: "brass-bell",
    name: "黄铜铃",
    description: "推门时的一声轻响",
    src: "/media/audio/bell.mp3",
  },
];