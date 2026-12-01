import { cloneVariables } from "./conditions";
import { emptyVariables, type RuntimeVariables, type StoryPackage } from "./ir";
import type { RelationChange } from "./relationMeta";
import { initialRelationshipValues, normalizeRelationsMeta } from "./relationMeta";

/** 开局变量：关系对把注册表里的初值写进运行时，后续 += / -= 才有基准。 */
export function startingVariables(pkg: StoryPackage): RuntimeVariables {
  const vars = emptyVariables();
  const relations = normalizeRelationsMeta(pkg.relations).relations;
  if (relations) vars.relationships = initialRelationshipValues(relations);
  return vars;
}

/** 增量越界按注册表截断；键是编译期规范过的 ref。 */
export function clampRelationshipValues(
  vars: RuntimeVariables,
  rawRelations: unknown,
): RuntimeVariables {
  const relations = normalizeRelationsMeta(rawRelations).relations;
  if (!relations) return vars;
  const next = cloneVariables(vars);
  for (const pair of relations.pairs) {
    const bucket = next.relationships[pair.from]?.[pair.to];
    if (!bucket) continue;
    for (const dimension of relations.dimensions) {
      const value = bucket[dimension.id];
      if (typeof value !== "number") continue;
      bucket[dimension.id] = Math.min(dimension.max, Math.max(dimension.min, value));
    }
  }
  return next;
}

/** 比较前后两份关系桶，只记数值变化；最多保留 200 条，避免长线作品无限增长存档。 */
export function recordRelationChanges(
  before: RuntimeVariables["relationships"],
  after: RuntimeVariables["relationships"],
  beatId: string,
  existing: readonly RelationChange[] = [],
  raw: RuntimeVariables["relationships"] = after,
): RelationChange[] {
  const events = [...existing];
  for (const [from, targets] of Object.entries(after)) {
    for (const [to, fields] of Object.entries(targets)) {
      for (const [field, value] of Object.entries(fields)) {
        if (typeof value !== "number") continue;
        const previous = before[from]?.[to]?.[field];
        if (typeof previous === "number" && previous === value) continue;
        const rawValue = raw[from]?.[to]?.[field];
        events.push({
          beatId,
          from,
          to,
          field,
          before: typeof previous === "number" ? previous : null,
          after: value,
          delta: value - (typeof previous === "number" ? previous : 0),
          ...(typeof rawValue === "number" && rawValue !== value ? { clamped: true } : {}),
        });
      }
    }
  }
  return events.slice(-200);
}
