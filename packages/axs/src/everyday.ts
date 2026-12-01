import type { AxsDiagnostic, ParseOptions } from "./types";

const EVERYDAY_RE = /^\/(背景|音乐|环境|立绘|等待|选项)\s*(.*)$/;

/** `/背景 巷口夜` → `@bg bg:echo/...`；只做确定性别名，不猜名字 */
export function normalizeEverydayLine(
  raw: string,
  options: ParseOptions,
  lineNo: number,
  diagnostics: AxsDiagnostic[],
): string {
  const m = raw.match(EVERYDAY_RE);
  if (!m) return raw;
  const [, command, restRaw] = m;
  const rest = restRaw!.trim();
  const ctx = options.everyday;

  if (command === "背景") {
    const asset = rest ? ctx?.bg?.[rest] : undefined;
    if (!asset) {
      diagnostics.push({
        line: lineNo,
        message: `找不到背景「${rest || "（空）"}」；可先在素材库确认名字，或直接写 @bg`,
        severity: "warning",
      });
      return raw;
    }
    const layer = asset.layer && asset.layer !== "back" ? ` layer=${asset.layer}` : "";
    return `@bg ${asset.ref}${layer}`;
  }
  if (command === "音乐") {
    const track = rest ? ctx?.bgm?.[rest] : undefined;
    if (!track) {
      diagnostics.push({
        line: lineNo,
        message: `找不到音乐组「${rest || "（空）"}」；可先在音频区确认组名`,
        severity: "warning",
      });
      return raw;
    }
    return `@bgm ${track} loop`;
  }
  if (command === "环境") {
    const track = rest ? ctx?.ambience?.[rest] : undefined;
    if (!track) {
      diagnostics.push({
        line: lineNo,
        message: `找不到环境声「${rest || "（空）"}」；可先在音频区确认名字`,
        severity: "warning",
      });
      return raw;
    }
    return `@ambience ${track}`;
  }
  if (command === "等待") {
    return `@wait ${rest}`;
  }
  if (command === "选项") {
    return `> ${rest}`;
  }

  // 立绘：角色 [表情] [位置]
  const [roleName, expressionRaw, positionRaw] = rest.split(/\s+/).filter(Boolean);
  if (!roleName) {
    diagnostics.push({
      line: lineNo,
      message: "`/立绘` 缺少角色名",
      severity: "warning",
    });
    return raw;
  }
  const expression = expressionRaw
    ? (ctx?.expressions?.[expressionRaw] ?? expressionRaw)
    : "";
  const positionMap: Record<string, string> = { 左: "left", 中: "center", 右: "right" };
  const position = positionRaw
    ? (positionMap[positionRaw] ?? positionRaw)
    : "";
  return `@show ${[roleName, expression, position].filter(Boolean).join(" ")}`;
}
