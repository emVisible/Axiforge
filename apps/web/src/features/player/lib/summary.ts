import type { StoryView } from "@axiforge/core";
import { stripRich } from "./richText";

/** 从视图构造存档摘要（列表页/续玩提示用）。 */
export function buildSummary(v: StoryView | null): string {
  if (!v) return "";
  if (v.waiting === "say" && v.line?.text) {
    const t = stripRich(v.line.text);
    const s = v.line.speaker ? `${v.line.speaker}：${t}` : t;
    return s.slice(0, 120);
  }
  if (v.waiting === "choice") return "（等待选择）";
  if (v.waiting === "end") return "（已结束）";
  return "";
}
