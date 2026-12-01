import { parseAxs } from "@axiforge/axs";

/**
 * 在源码里上下移动一整拍：只换文本块，不改任何 `-> 目标` 文字，
 * 因此选项目标仍指向同一 Beat。
 */
export function moveBeat(source: string, index: number, direction: -1 | 1): string {
  const doc = parseAxs(source);
  const target = index + direction;
  if (index < 0 || index >= doc.beats.length) return source;
  if (target < 0 || target >= doc.beats.length) return source;

  const lines = source.split(/\r?\n/);
  const starts = doc.beats.map((beat) => beat.line - 1);
  const prefix = lines.slice(0, starts[0] ?? 0).join("\n").trim();
  const blocks = doc.beats.map((_, i) => {
    const start = starts[i]!;
    const end = i + 1 < starts.length ? starts[i + 1]! : lines.length;
    return lines.slice(start, end).join("\n").trim();
  });

  [blocks[index], blocks[target]] = [blocks[target]!, blocks[index]!];
  return `${[prefix, ...blocks].filter(Boolean).join("\n\n")}\n`;
}

/** 大纲搜索：标题、锚点、舞台名；够定位，不把正文塞进结果 */
export function beatMatchesQuery(
  beat: { title: string; key?: string | null; stage?: string | null },
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [beat.title, beat.key ?? "", beat.stage ?? ""].some((value) =>
    value.toLowerCase().includes(q),
  );
}

export interface BeatGroup<T extends { chapter?: string | null }> {
  chapter: string | null;
  beats: T[];
}

/** 按 [chapter:] 分组；未分章的 Beat 归到 null，保持原始顺序 */
export function groupBeatsByChapter<T extends { chapter?: string | null }>(
  beats: readonly T[],
): BeatGroup<T>[] {
  const groups: BeatGroup<T>[] = [];
  for (const beat of beats) {
    const chapter = beat.chapter ?? null;
    const last = groups[groups.length - 1];
    if (last?.chapter === chapter) last.beats.push(beat);
    else groups.push({ chapter, beats: [beat] });
  }
  return groups;
}
