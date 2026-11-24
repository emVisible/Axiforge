import type { Instruction } from "@axiforge/core";

import {
  AUDIO_AMBIENCE,
  AUDIO_GROUPS,
  AUDIO_ONE_SHOTS,
  ambienceTrack,
  audioGroupTrack,
} from "./audioCatalog";

export type AssetCategory = "sprite" | "background" | "item" | "audio" | "effect" | "brand";

export type CatalogInsert =
  | { kind: "bg"; value: string; layer?: "back" | "mid" | "front" | "cg" }
  | { kind: "sprite"; key: string; value: string }
  | { kind: "bgm"; value: string }
  | { kind: "ambience"; value: string }
  | { kind: "se"; value: string }
  | { kind: "instruction"; instruction: Instruction }
  | { kind: "copy"; value: string };

export interface CatalogAsset {
  id: string;
  category: AssetCategory;
  name: string;
  description: string;
  tags: string[];
  preview?: string;
  /** 透明叠层素材在浅色底上看不清，预览区改用暗底 */
  previewTone?: "dark";
  audio?: string;
  durationSec?: number;
  insert?: CatalogInsert;
  license: "original";
  attribution: "Axiforge Official";
  pack: string;
}

const SPRITES: [string, string, string][] = [
  ["neutral", "默认", "平静、目光柔和"],
  ["calm", "平静", "日常对话与观察"],
  ["smile", "浅笑", "放松、被逗到"],
  ["shy", "害羞", "被戳中、被靠近"],
  ["nervous", "紧张", "被追问、说谎前"],
  ["relieved", "释然", "和解、被接住"],
  ["disappointed", "失落", "期待落空"],
  ["sad", "难过", "剧情高潮"],
  ["full_body", "全身", "全身母版与参考"],
];

const spriteAssets: CatalogAsset[] = SPRITES.map(([key, name, description]) => ({
  id: `sprite:yansha/${key}`,
  category: "sprite",
  name: `晏纱 · ${name}`,
  description,
  tags: ["晏纱", "立绘", name],
  preview: `/media/characters/yansha/${key}.png`,
  insert: { kind: "sprite", key, value: `/media/characters/yansha/${key}.png` },
  license: "original",
  attribution: "Axiforge Official",
  pack: "yansha-v2",
}));

const BACKGROUNDS: [string, string, string, string, string[]][] = [
  ["exterior", "回声·门外雨停", "旧城区巷口，门边挂着黄铜铃", "/media/scenes/echo-shop-exterior.jpg", ["交汇港", "门外", "雨停"]],
  ["exterior-night", "回声·门外夜雨", "入夜后的巷口，积水映着店灯", "/media/scenes/echo-exterior-night.jpg", ["交汇港", "门外", "夜雨"]],
  ["interior", "回声·店内黄昏", "木柜、唱片与暖黄台灯", "/media/scenes/echo-shop-interior.jpg", ["交汇港", "室内", "黄昏"]],
  ["counter", "回声·柜台旧物", "三件旧物与修到一半的收音机", "/media/scenes/echo-shop-counter.jpg", ["交汇港", "柜台", "旧物"]],
  ["platform", "交汇港·雨夜站台", "三年前的雨夜与空站台", "/media/scenes/harbor-platform-rain.jpg", ["交汇港", "站台", "雨夜"]],
  ["memory-cg", "事件 CG · 站台对望", "回忆里隔着雨幕的两个人", "/media/scenes/echo-memory-cg.jpg", ["交汇港", "CG", "回忆"]],
];

const backgroundAssets: CatalogAsset[] = BACKGROUNDS.map(([key, name, description, src, tags]) => ({
  id: `bg:echo/${key}`,
  category: "background" as const,
  name,
  description,
  tags,
  preview: src,
  insert: {
    kind: "bg" as const,
    value: `bg:echo/${key}`,
    layer: key === "memory-cg" ? ("cg" as const) : ("back" as const),
  },
  license: "original" as const,
  attribution: "Axiforge Official" as const,
  pack: "echo-harbor-v1",
}));

const overlayAssets: CatalogAsset[] = [
  {
    id: "overlay:vignette",
    category: "background",
    name: "前景 · 暗角",
    previewTone: "dark",
    description: "透明暗角叠层，压在立绘之上收拢视线",
    tags: ["前景", "暗角", "叠层"],
    preview: "/media/overlays/vignette.png",
    insert: { kind: "bg", value: "overlay:vignette", layer: "front" },
    license: "original",
    attribution: "Axiforge Official",
    pack: "core-visual-v1",
  },
  {
    id: "overlay:light-leak",
    category: "background",
    name: "前景 · 漏光",
    previewTone: "dark",
    description: "暖色漏光叠层，适合回忆与黄昏",
    tags: ["前景", "漏光", "暖色"],
    preview: "/media/overlays/light-leak.png",
    insert: { kind: "bg", value: "overlay:light-leak", layer: "front" },
    license: "original",
    attribution: "Axiforge Official",
    pack: "core-visual-v1",
  },
  {
    id: "overlay:fog",
    category: "background",
    name: "中景 · 低雾",
    previewTone: "dark",
    description: "贴地的冷色雾气，压住背景又托起立绘",
    tags: ["中景", "雾", "空气感"],
    preview: "/media/overlays/fog.png",
    insert: { kind: "bg", value: "overlay:fog", layer: "mid" },
    license: "original",
    attribution: "Axiforge Official",
    pack: "core-visual-v1",
  },
  {
    id: "overlay:rain",
    category: "background",
    name: "前景 · 雨幕",
    previewTone: "dark",
    description: "斜向雨丝叠层，配合雨声即可成场",
    tags: ["前景", "雨", "天气"],
    preview: "/media/overlays/rain.png",
    insert: { kind: "bg", value: "overlay:rain", layer: "front" },
    license: "original",
    attribution: "Axiforge Official",
    pack: "core-visual-v1",
  },
  {
    id: "overlay:dust",
    category: "background",
    name: "前景 · 浮尘",
    previewTone: "dark",
    description: "细碎暖尘颗粒，适合回忆与旧屋",
    tags: ["前景", "浮尘", "颗粒"],
    preview: "/media/overlays/dust.png",
    insert: { kind: "bg", value: "overlay:dust", layer: "front" },
    license: "original",
    attribution: "Axiforge Official",
    pack: "core-visual-v1",
  },
];

const itemAssets: CatalogAsset[] = [
  {
    id: "item:ticket",
    category: "item",
    name: "三年前的港口票根",
    description: "边角磨损的票根，背面写着再见",
    tags: ["道具", "记忆", "票根"],
    preview: "/media/items/ticket.png",
    insert: { kind: "copy", value: "/media/items/ticket.png" },
    license: "original",
    attribution: "Axiforge Official",
    pack: "echo-harbor-v1",
  },
  {
    id: "item:cassette",
    category: "item",
    name: "受潮的录音带",
    description: "声音断续的旧电台录音带",
    tags: ["道具", "声音", "录音带"],
    preview: "/media/items/cassette.png",
    insert: { kind: "copy", value: "/media/items/cassette.png" },
    license: "original",
    attribution: "Axiforge Official",
    pack: "echo-harbor-v1",
  },
  {
    id: "item:bell-key",
    category: "item",
    name: "黄铜铃与钥匙",
    description: "旧店门铃与钥匙，被仔细收在票夹旁",
    tags: ["道具", "旧店", "钥匙"],
    preview: "/media/items/bell-key.png",
    insert: { kind: "copy", value: "/media/items/bell-key.png" },
    license: "original",
    attribution: "Axiforge Official",
    pack: "echo-harbor-v1",
  },
];

const audioAssets: CatalogAsset[] = [
  ...AUDIO_GROUPS.map((group) => ({
    id: `audio-group:${group.id}`,
    category: "audio" as const,
    name: group.name,
    description: `${group.layers.map((layer) => layer.label).join(" + ")} · 预混组合`,
    tags: ["BGM", "组合", ...group.layers.map((layer) => layer.label)],
    audio: group.src,
    durationSec: group.durationSec,
    insert: { kind: "bgm" as const, value: audioGroupTrack(group) },
    license: "original" as const,
    attribution: "Axiforge Official" as const,
    pack: "core-audio-v1",
  })),
  ...AUDIO_ONE_SHOTS.map((shot) => ({
    id: `audio-se:${shot.id}`,
    category: "audio" as const,
    name: shot.name,
    description: shot.description,
    tags: ["音效", "SE"],
    audio: shot.src,
    insert: { kind: "se" as const, value: `audio-se:${shot.id}` },
    license: "original" as const,
    attribution: "Axiforge Official" as const,
    pack: "core-audio-v1",
  })),
  ...AUDIO_AMBIENCE.map((amb) => ({
    id: `audio-amb:${amb.id}`,
    category: "audio" as const,
    name: amb.name,
    description: amb.description,
    tags: ["环境声", "循环"],
    audio: amb.src,
    insert: { kind: "ambience" as const, value: ambienceTrack(amb) },
    license: "original" as const,
    attribution: "Axiforge Official" as const,
    pack: "core-audio-v1",
  })),
];

const effectAssets: CatalogAsset[] = [
  {
    id: "fx:transition-dissolve",
    category: "effect",
    name: "Dissolve 转场",
    description: "柔和溶接，适合普通换场",
    tags: ["转场", "柔和"],
    insert: { kind: "instruction", instruction: { op: "transition", kind: "dissolve", ms: 500 } },
    license: "original",
    attribution: "Axiforge Official",
    pack: "core-fx-v1",
  },
  {
    id: "fx:transition-iris",
    category: "effect",
    name: "Iris 圆形遮罩",
    description: "圆形收束/展开，适合强调",
    tags: ["转场", "遮罩"],
    insert: { kind: "instruction", instruction: { op: "transition", kind: "iris", ms: 700 } },
    license: "original",
    attribution: "Axiforge Official",
    pack: "core-fx-v1",
  },
  {
    id: "fx:transition-wipe",
    category: "effect",
    name: "Wipe 擦除",
    description: "横向擦除，适合快节奏",
    tags: ["转场", "快速"],
    insert: { kind: "instruction", instruction: { op: "transition", kind: "wipe", ms: 450 } },
    license: "original",
    attribution: "Axiforge Official",
    pack: "core-fx-v1",
  },
  {
    id: "fx:flash",
    category: "effect",
    name: "闪白",
    description: "揭示、回忆或强光瞬间",
    tags: ["特效", "闪白"],
    insert: { kind: "instruction", instruction: { op: "fx", effect: "flash", ms: 280 } },
    license: "original",
    attribution: "Axiforge Official",
    pack: "core-fx-v1",
  },
  {
    id: "fx:flash-black",
    category: "effect",
    name: "闪黑",
    description: "黑场强调或段落切换",
    tags: ["特效", "黑场"],
    insert: { kind: "instruction", instruction: { op: "fx", effect: "flash_black", ms: 200 } },
    license: "original",
    attribution: "Axiforge Official",
    pack: "core-fx-v1",
  },
  {
    id: "fx:letterbox",
    category: "effect",
    name: "电影黑边",
    description: "收起上下黑边；用 @fx none 收回",
    tags: ["特效", "黑边"],
    insert: { kind: "instruction", instruction: { op: "fx", effect: "letterbox", ms: 0 } },
    license: "original",
    attribution: "Axiforge Official",
    pack: "core-fx-v1",
  },
  {
    id: "fx:shake",
    category: "effect",
    name: "镜头震动",
    description: "短促震屏，适合冲击",
    tags: ["镜头", "震动"],
    insert: { kind: "instruction", instruction: { op: "camera", action: "shake", intensity: 6 } },
    license: "original",
    attribution: "Axiforge Official",
    pack: "core-fx-v1",
  },
  {
    id: "fx:zoom-in",
    category: "effect",
    name: "镜头推近",
    description: "缓慢推近，适合情绪聚焦",
    tags: ["镜头", "推近"],
    insert: { kind: "instruction", instruction: { op: "camera", action: "zoom", scale: 1.06 } },
    license: "original",
    attribution: "Axiforge Official",
    pack: "core-fx-v1",
  },
];

const brandAssets: CatalogAsset[] = [
  {
    id: "brand:thread-a",
    category: "brand",
    name: "淡紫丝线 A",
    description: "Axiforge / 晏纱品牌符号，透明 PNG",
    tags: ["品牌", "符号"],
    preview: "/media/characters/yansha/yansha_symbol.png",
    insert: { kind: "copy", value: "/media/characters/yansha/yansha_symbol.png" },
    license: "original",
    attribution: "Axiforge Official",
    pack: "yansha-v2",
  },
];

export const ASSET_CATALOG: readonly CatalogAsset[] = [
  ...spriteAssets,
  ...backgroundAssets,
  ...overlayAssets,
  ...itemAssets,
  ...audioAssets,
  ...effectAssets,
  ...brandAssets,
];

export const ASSET_CATEGORY_LABEL: Record<AssetCategory, string> = {
  sprite: "立绘",
  background: "背景",
  item: "道具",
  audio: "音频",
  effect: "效果",
  brand: "品牌",
};