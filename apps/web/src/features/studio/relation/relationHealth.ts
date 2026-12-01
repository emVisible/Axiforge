import type { RelationsMeta } from "@axiforge/core";
import type { RelationNode } from "./relationDraft";

export interface RelationHealthIssue {
  readonly level: "error" | "warning" | "info";
  readonly message: string;
}

interface ResolvedKey {
  from: string | null;
  to: string | null;
  field: string;
}

function resolveKey(
  key: string,
  nodes: readonly RelationNode[],
): ResolvedKey | null {
  const parts = key.split(".");
  if (parts.length !== 3) return null;
  const byName = new Map(nodes.map((node) => [node.name, node.ref]));
  const refs = new Set(nodes.map((node) => node.ref));
  const from = byName.get(parts[0]!) ?? (refs.has(parts[0]!) ? parts[0]! : null);
  const to = byName.get(parts[1]!) ?? (refs.has(parts[1]!) ? parts[1]! : null);
  return { from, to, field: parts[2]! };
}

function refLabel(ref: string, nodes: readonly RelationNode[]): string {
  return nodes.find((node) => node.ref === ref)?.name ?? ref;
}

function keyLabel(key: string, nodes: readonly RelationNode[]): string {
  const resolved = resolveKey(key, nodes);
  if (!resolved?.from || !resolved.to) return key;
  return `${refLabel(resolved.from, nodes)} → ${refLabel(resolved.to, nodes)}.${resolved.field}`;
}

export function inspectRelations(
  doc: RelationsMeta,
  nodes: readonly RelationNode[],
  axsSource: string,
): RelationHealthIssue[] {
  const issues: RelationHealthIssue[] = [];
  const dimensions = new Map(doc.dimensions.map((dim) => [dim.id, dim]));
  const pairs = new Map(doc.pairs.map((pair) => [`${pair.from}.${pair.to}`, pair]));
  const usedPairs = new Set<string>();
  const usedDimensions = new Set<string>();
  const knownRefs = new Set(nodes.map((node) => node.ref));

  if (doc.dimensions.length === 0) {
    issues.push({ level: "error", message: "关系文档没有维度，阅读器无法给出定性状态。" });
  }
  if (doc.dimensions.length > 3) {
    issues.push({ level: "warning", message: "维度超过 3 个：v1 建议保留 2–3 个，避免玩家看不懂。" });
  }
  if (doc.pairs.length === 0 && nodes.length > 1) {
    issues.push({ level: "info", message: "还没有定义任何关系对；矩阵里点一个空格可以开始。" });
  }
  for (const pair of doc.pairs) {
    const pairLabel = `${refLabel(pair.from, nodes)} → ${refLabel(pair.to, nodes)}`;
    if (!knownRefs.has(pair.from)) {
      issues.push({ level: "error", message: `关系对 ${pairLabel} 的起点 ${pair.from} 不在项目角色里。` });
    }
    if (!knownRefs.has(pair.to)) {
      issues.push({ level: "error", message: `关系对 ${pairLabel} 的终点 ${pair.to} 不在项目角色里。` });
    }
    for (const dimensionId of Object.keys(pair.initial)) {
      if (!dimensions.has(dimensionId)) {
        issues.push({ level: "warning", message: `关系对 ${pairLabel} 写了未注册的维度 ${dimensionId}。` });
      }
    }
  }

  if (axsSource.trim()) {
    const writeRe = /@(?:relation|relationship)\s+([^\s=+-]+)\s*(?:\+=|-=|=)/g;
    const conditionRe = /relationship\.([A-Za-z0-9_.\u4e00-\u9fa5-]+)\s*(>=|<=|>|<|==|!=)\s*(-?\d+(?:\.\d+)?)/g;
    for (const match of axsSource.matchAll(writeRe)) {
      const key = match[1]!;
      const resolved = resolveKey(key, nodes);
      if (!resolved?.from || !resolved.to) {
        issues.push({ level: "warning", message: `关系写入 ${key} 里的角色没有对应到项目角色。` });
        continue;
      }
      usedPairs.add(`${resolved.from}.${resolved.to}`);
      usedDimensions.add(resolved.field);
      if (!dimensions.has(resolved.field)) {
        issues.push({ level: "warning", message: `关系写入 ${key} 使用了未注册的维度。` });
      }
      if (!pairs.has(`${resolved.from}.${resolved.to}`)) {
        issues.push({ level: "warning", message: `关系写入 ${keyLabel(key, nodes)} 没有对应的关系对。` });
      }
    }
    for (const match of axsSource.matchAll(conditionRe)) {
      const key = match[1]!;
      const resolved = resolveKey(key, nodes);
      if (!resolved?.from || !resolved.to) {
        issues.push({ level: "warning", message: `关系条件 ${key} 里的角色没有对应到项目角色。` });
        continue;
      }
      usedPairs.add(`${resolved.from}.${resolved.to}`);
      usedDimensions.add(resolved.field);
      if (!dimensions.has(resolved.field)) {
        issues.push({ level: "warning", message: `关系条件 ${key} 使用了未注册的维度。` });
      }
      if (!pairs.has(`${resolved.from}.${resolved.to}`)) {
        issues.push({ level: "warning", message: `关系条件 ${keyLabel(key, nodes)} 没有对应的关系对。` });
      }
      const dimension = dimensions.get(resolved.field);
      const threshold = Number(match[3]);
      const operator = match[2];
      if (dimension && Number.isFinite(threshold)) {
        const impossible =
          (["gt", "gte", ">" , ">="].includes(operator!) && threshold > dimension.max) ||
          (["lt", "lte", "<", "<="].includes(operator!) && threshold < dimension.min);
        if (impossible) {
          issues.push({
            level: "warning",
            message: `${keyLabel(key, nodes)} 的阈值 ${operator} ${threshold} 永远达不到（当前范围 ${dimension.min}–${dimension.max}）。`,
          });
        }
      }
    }
  }

  for (const pair of doc.pairs) {
    if (axsSource.trim() && !usedPairs.has(`${pair.from}.${pair.to}`)) {
      issues.push({
        level: "info",
        message: `关系对 ${refLabel(pair.from, nodes)} → ${refLabel(pair.to, nodes)} 还没有被任何写入或条件引用。`,
      });
    }
  }
  for (const dim of doc.dimensions) {
    if (doc.pairs.length > 0 && !usedDimensions.has(dim.id)) {
      issues.push({ level: "info", message: `维度「${dim.label}」还没有被任何关系写入或条件引用。` });
    }
  }
  return issues;
}
