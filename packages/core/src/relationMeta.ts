export interface RelationBand {
  readonly max: number;
  readonly label: string;
}

export interface RelationDimension {
  readonly id: string;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly default: number;
  readonly bands: readonly RelationBand[];
}

export interface RelationPairMeta {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly initial: Readonly<Record<string, number>>;
  readonly notes: string;
}


/** 一次关系数值变化（供阅读器回顾“她是从哪一刻开始信的”）。 */
export interface RelationChange {
  beatId: string;
  from: string;
  to: string;
  field: string;
  before: number | null;
  after: number;
  delta: number;
  /** 本次增量被维度 min/max 截断 */
  clamped?: boolean;
}

export interface RelationsMeta {
  readonly version: 1;
  readonly dimensions: readonly RelationDimension[];
  readonly pairs: readonly RelationPairMeta[];
}

export const PLAYER_RELATION_REF = "player";

export function defaultRelationDimensions(): RelationDimension[] {
  return [
    {
      id: "closeness",
      label: "亲近",
      min: 0,
      max: 5,
      default: 1,
      bands: [
        { max: 1, label: "疏远" },
        { max: 3, label: "试探" },
        { max: 4, label: "信任" },
        { max: 5, label: "托付" },
      ],
    },
    {
      id: "trust",
      label: "信任",
      min: 0,
      max: 5,
      default: 0,
      bands: [
        { max: 1, label: "初识" },
        { max: 3, label: "留意" },
        { max: 4, label: "信赖" },
        { max: 5, label: "托付" },
      ],
    },
  ];
}

export function emptyRelationsMeta(): RelationsMeta {
  return { version: 1, dimensions: defaultRelationDimensions(), pairs: [] };
}

export function relationBandLabel(
  dimension: RelationDimension,
  value: number,
): string | null {
  let label: string | null = null;
  for (const band of [...dimension.bands].sort((a, b) => a.max - b.max)) {
    if (value <= band.max) {
      label = band.label;
      break;
    }
  }
  return label;
}

export function clampRelationValue(dimension: RelationDimension, value: number): number {
  return Math.min(dimension.max, Math.max(dimension.min, value));
}

export function relationsFromPlayMeta(
  playMeta: Record<string, unknown> | null | undefined,
): RelationsMeta | null {
  return normalizeRelationsMeta(
    isRecord(playMeta) ? playMeta.relations : undefined,
  ).relations;
}

export function initialRelationshipValues(
  relations: RelationsMeta,
): Record<string, Record<string, Record<string, number>>> {
  const out: Record<string, Record<string, Record<string, number>>> = {};
  for (const pair of relations.pairs) {
    const values: Record<string, number> = {};
    for (const dimension of relations.dimensions) {
      values[dimension.id] = pair.initial[dimension.id] ?? dimension.default;
    }
    out[pair.from] = { ...(out[pair.from] ?? {}), [pair.to]: values };
  }
  return out;
}

export function relationCompileContext(
  playMeta: Record<string, unknown> | null | undefined,
  nameToRef: ReadonlyMap<string, string>,
): {
  relations: RelationsMeta | null;
  narrative: <T extends Record<string, unknown>>(narrative: T) => T;
  edge: <T extends { condition?: unknown }>(edge: T) => T;
} {
  const relations = relationsFromPlayMeta(playMeta);
  if (!relations) {
    return { relations, narrative: (narrative) => narrative, edge: (edge) => edge };
  }
  const resolve = (part: string) => nameToRef.get(part) ?? part;
  return {
    relations,
    narrative: (narrative) => canonicalizeRelationshipKeys(narrative, resolve),
    edge: (edge) => ({
      ...edge,
      condition: canonicalizeRelationshipKeys(edge.condition, resolve),
    }),
  };
}

const PLAYER_ALIASES = new Set(["player", "玩家"]);

/**
 * 只改写带 `type: relationship` 的键，且只动前两段角色身份。
 * 没有关系注册表时不调用——旧作品与金样本里的显示名键必须原样保留。
 */
export function canonicalizeRelationshipKeys<T>(
  value: T,
  resolveRef: (nameOrRef: string) => string,
): T {
  const walk = (input: unknown): unknown => {
    if (Array.isArray(input)) return input.map(walk);
    if (!isRecord(input)) return input;
    if (
      input.type === "relationship" &&
      typeof input.key === "string" &&
      input.key.split(".").length >= 3
    ) {
      const parts = input.key.split(".");
      const segment = (part: string) =>
        PLAYER_ALIASES.has(part) ? PLAYER_RELATION_REF : resolveRef(part);
      return { ...input, key: [segment(parts[0]!), segment(parts[1]!), ...parts.slice(2)].join(".") };
    }
    return Object.fromEntries(Object.entries(input).map(([key, item]) => [key, walk(item)]));
  };
  return walk(value) as T;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function normalizeDimension(raw: unknown): RelationDimension | null {
  if (!isRecord(raw)) return null;
  const id = typeof raw.id === "string" ? raw.id.trim() : "";
  const label = typeof raw.label === "string" ? raw.label.trim() : "";
  if (!id || !label) return null;
  const min = finiteNumber(raw.min, 0);
  const max = finiteNumber(raw.max, 5);
  if (max <= min) return null;
  const def = clampRelationValue({ id, label, min, max, default: min, bands: [] }, finiteNumber(raw.default, min));
  const bands = Array.isArray(raw.bands)
    ? raw.bands.flatMap((band) => {
        if (!isRecord(band)) return [];
        const maxValue = finiteNumber(band.max, Number.NaN);
        const bandLabel = typeof band.label === "string" ? band.label.trim() : "";
        if (!Number.isFinite(maxValue) || !bandLabel) return [];
        return [{ max: Math.min(max, Math.max(min, maxValue)), label: bandLabel }];
      })
    : [];
  return { id, label, min, max, default: def, bands };
}

function normalizePair(
  raw: unknown,
  dimensions: ReadonlyMap<string, RelationDimension>,
): RelationPairMeta | null {
  if (!isRecord(raw)) return null;
  const from = typeof raw.from === "string" ? raw.from.trim() : "";
  const to = typeof raw.to === "string" ? raw.to.trim() : "";
  if (!from || !to || from === to) return null;
  const initial: Record<string, number> = {};
  if (isRecord(raw.initial)) {
    for (const [key, value] of Object.entries(raw.initial)) {
      const dim = dimensions.get(key);
      if (!dim || typeof value !== "number" || !Number.isFinite(value)) continue;
      initial[key] = clampRelationValue(dim, value);
    }
  }
  const id = typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : `${from}.${to}`;
  return {
    id,
    from,
    to,
    initial,
    notes: typeof raw.notes === "string" ? raw.notes : "",
  };
}

/**
 * 宽松解析：坏字段就地忽略并回一条 issue，不让一个旧包或手改文件把整部作品锁死。
 * 维度与 pair 的数量上限不在这里强制——体检会报，但运行时不拒绝作品。
 */
export function normalizeRelationsMeta(raw: unknown): {
  relations: RelationsMeta | null;
  issues: string[];
} {
  const issues: string[] = [];
  if (!isRecord(raw)) {
    if (raw != null) issues.push("关系文档不是对象");
    return { relations: null, issues };
  }
  const dimensions: RelationDimension[] = [];
  const seenDims = new Set<string>();
  if (Array.isArray(raw.dimensions)) {
    for (const item of raw.dimensions) {
      const dim = normalizeDimension(item);
      if (!dim) {
        issues.push("忽略了一条缺 id/label 或上下界非法的关系维度");
        continue;
      }
      if (seenDims.has(dim.id)) {
        issues.push(`关系维度 ${dim.id} 重复，忽略后一条`);
        continue;
      }
      seenDims.add(dim.id);
      dimensions.push(dim);
    }
  }
  if (dimensions.length === 0) {
    issues.push("关系文档没有可用维度，回退为默认两维");
    return { relations: emptyRelationsMeta(), issues };
  }
  if (dimensions.length > 3) {
    issues.push(`关系维度 ${dimensions.length} 个，v1 只推荐 2–3 个`);
  }
  const dimById = new Map(dimensions.map((d) => [d.id, d]));
  const pairs: RelationPairMeta[] = [];
  const seenPairs = new Set<string>();
  if (Array.isArray(raw.pairs)) {
    for (const item of raw.pairs) {
      const pair = normalizePair(item, dimById);
      if (!pair) {
        issues.push("忽略了一条缺 from/to 或首尾相同的关系对");
        continue;
      }
      if (seenPairs.has(pair.id)) {
        issues.push(`关系对 ${pair.id} 重复，忽略后一条`);
        continue;
      }
      seenPairs.add(pair.id);
      pairs.push(pair);
    }
  }
  return { relations: { version: 1, dimensions, pairs }, issues };
}
