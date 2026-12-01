import { formatAxs, type EverydayContext } from "@axiforge/axs";

import { ASSET_CATALOG } from "@/shared/storage/assetCatalog";
import { AUDIO_AMBIENCE, AUDIO_GROUPS } from "@/shared/storage/audioCatalog";
import { EXPRESSION_LABELS } from "./expressions";

function shortName(name: string): string {
  return name.replace(/^(回声|前景|中景|事件 CG)\s*·\s*/, "");
}

const bg: NonNullable<EverydayContext["bg"]> = {};
for (const asset of ASSET_CATALOG) {
  if (asset.category !== "background" || asset.insert?.kind !== "bg") continue;
  const entry = { ref: asset.insert.value, layer: asset.insert.layer ?? "back" };
  bg[asset.name] = entry;
  const short = shortName(asset.name);
  if (short !== asset.name && !bg[short]) bg[short] = entry;
}

const bgm: NonNullable<EverydayContext["bgm"]> = {};
for (const group of AUDIO_GROUPS) bgm[group.name] = `group:${group.id}`;

const ambience: NonNullable<EverydayContext["ambience"]> = {};
for (const amb of AUDIO_AMBIENCE) ambience[amb.name] = `audio-amb:${amb.id}`;

const expressions = Object.fromEntries(
  Object.entries(EXPRESSION_LABELS).map(([key, label]) => [label, key]),
);

/** `/背景`、`/音乐`、`/环境`、`/立绘` 的解析表：显示名 → 规范引用 */
export const EVERYDAY_CONTEXT: EverydayContext = {
  bg,
  bgm,
  ambience,
  expressions,
};

/** 保存时归一：把 `/背景` 等日常写法变成规范 AXS */
export function formatEverydayAxs(
  source: string,
  roles: Record<string, string>,
): string {
  return formatAxs(source, { roles, everyday: EVERYDAY_CONTEXT });
}

/** 编辑器补全用的名字列表（保留别名，作者按记住的名字写） */
export const EVERYDAY_CHOICES = {
  bg: Object.keys(bg).sort(),
  bgm: Object.keys(bgm),
  ambience: Object.keys(ambience),
} as const;
