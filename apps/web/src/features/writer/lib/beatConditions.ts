import type { AxsBeat } from "@axiforge/axs";

/**
 * 把 Beat 的进入条件写回轴文本：
 * - 有标题：替换/追加 `[if: ...]`；
 * - 无标题（隐式「开始」）：在正文前补一行标题。
 */
export function setBeatCondition(
  source: string,
  beat: AxsBeat,
  condition: string | null,
): string {
  const lines = source.split(/\r?\n/);
  const index = Math.max(0, Math.min(beat.line - 1, lines.length - 1));
  const line = lines[index] ?? "";
  const hasHeading = /^#{1,2}\s/.test(line.trim());

  if (!hasHeading) {
    if (!condition) return source;
    lines.splice(index, 0, `# ${beat.title || "开始"} [if: ${condition}]`);
    return lines.join("\n");
  }

  const next = line
    .replace(/\s*\[if:[^\]]*\]/g, "")
    .trimEnd() + (condition ? ` [if: ${condition}]` : "");
  lines[index] = next;
  return lines.join("\n");
}

/** 写回 `[chapter: ...]`；无标题的隐式 Beat 需要先补标题 */
export function setBeatChapter(
  source: string,
  beat: AxsBeat,
  chapter: string | null,
): string {
  const lines = source.split(/\r?\n/);
  const index = Math.max(0, Math.min(beat.line - 1, lines.length - 1));
  const line = lines[index] ?? "";
  const hasHeading = /^#{1,2}\s/.test(line.trim());

  if (!hasHeading) {
    if (!chapter) return source;
    lines.splice(index, 0, `# ${beat.title || "开始"} [chapter: ${chapter}]`);
    return lines.join("\n");
  }

  const next =
    line.replace(/\s*\[chapter:[^\]]*\]/gi, "").trimEnd() +
    (chapter ? ` [chapter: ${chapter}]` : "");
  lines[index] = next;
  return lines.join("\n");
}
