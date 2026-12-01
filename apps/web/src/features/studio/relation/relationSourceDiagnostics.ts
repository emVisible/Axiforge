import type { AxsDiagnostic, AxsDocument } from "@axiforge/axs";
import type { Condition } from "@axiforge/core";

function checkCondition(
  condition: Condition | null | undefined,
  dimensions: ReadonlySet<string>,
  line: number,
  out: AxsDiagnostic[],
): void {
  if (!condition) return;
  if ("conditions" in condition) {
    for (const item of condition.conditions) {
      checkCondition(item, dimensions, line, out);
    }
    return;
  }
  if (condition.type !== "relationship" || typeof condition.key !== "string") return;
  const field = condition.key.split(".")[2];
  if (field && !dimensions.has(field)) {
    out.push({
      line,
      severity: "warning",
      message: `关系维度「${field}」未注册；在「关系」页添加后再使用（旧剧本的数值仍会保留）。`,
    });
  }
}

/** 写作面提示：有关系注册表时，把未注册的维度指出来；不阻断保存或试玩。 */
export function relationSourceDiagnostics(
  doc: AxsDocument,
  dimensions: readonly string[] | undefined,
): AxsDiagnostic[] {
  if (!dimensions?.length) return [];
  const known = new Set(dimensions);
  const out: AxsDiagnostic[] = [];
  for (const beat of doc.beats) {
    for (const effect of beat.effects ?? []) {
      if (effect.type !== "relationship") continue;
      const field = effect.key.split(".")[2];
      if (field && !known.has(field)) {
        out.push({
          line: beat.line,
          severity: "warning",
          message: `关系维度「${field}」未注册；在「关系」页添加后再使用（旧剧本的数值仍会保留）。`,
        });
      }
    }
    checkCondition(beat.trigger, known, beat.line, out);
  }
  const seen = new Set<string>();
  return out.filter((item) => {
    const key = `${item.line}:${item.message}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
