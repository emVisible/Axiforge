import {
  PLAYER_RELATION_REF,
  clampRelationValue,
  relationBandLabel,
  type RelationDimension,
  type RelationPairMeta,
  type RelationsMeta,
} from "@axiforge/core";
import type { ProjectRoleOption } from "../flow/types";

export interface RelationNode {
  readonly ref: string;
  readonly name: string;
  readonly isPlayer: boolean;
}

export function relationNodes(roles: readonly ProjectRoleOption[]): RelationNode[] {
  return [
    ...roles.map((role) => ({
      ref: role.characterRefId,
      name: role.name,
      isPlayer: false,
    })),
    { ref: PLAYER_RELATION_REF, name: "玩家", isPlayer: true },
  ];
}

function pairIdOf(from: string, to: string): string {
  return `${from}.${to}`;
}

export function findPair(
  doc: RelationsMeta,
  from: string,
  to: string,
): RelationPairMeta | null {
  return doc.pairs.find((pair) => pair.from === from && pair.to === to) ?? null;
}

export function createPair(
  doc: RelationsMeta,
  from: string,
  to: string,
  notes = "",
): RelationsMeta {
  if (from === to || findPair(doc, from, to)) return doc;
  const initial = Object.fromEntries(
    doc.dimensions.map((dim) => [dim.id, dim.default]),
  );
  return {
    ...doc,
    pairs: [
      ...doc.pairs,
      { id: pairIdOf(from, to), from, to, initial, notes },
    ],
  };
}

export function updatePair(
  doc: RelationsMeta,
  pairId: string,
  patch: Partial<Pick<RelationPairMeta, "notes" | "initial">>,
): RelationsMeta {
  return {
    ...doc,
    pairs: doc.pairs.map((pair) =>
      pair.id === pairId ? { ...pair, ...patch } : pair,
    ),
  };
}

export function removePair(doc: RelationsMeta, pairId: string): RelationsMeta {
  return { ...doc, pairs: doc.pairs.filter((pair) => pair.id !== pairId) };
}

export function setPairValue(
  doc: RelationsMeta,
  pairId: string,
  dimensionId: string,
  value: number,
): RelationsMeta {
  const dimension = doc.dimensions.find((dim) => dim.id === dimensionId);
  if (!dimension) return doc;
  const pair = doc.pairs.find((item) => item.id === pairId);
  if (!pair) return doc;
  return updatePair(doc, pairId, {
    initial: { ...pair.initial, [dimensionId]: clampRelationValue(dimension, value) },
  });
}

export function pairValue(
  pair: RelationPairMeta | null,
  dimension: RelationDimension,
): number {
  if (!pair) return dimension.default;
  return pair.initial[dimension.id] ?? dimension.default;
}

export function pairBand(
  pair: RelationPairMeta | null,
  dimension: RelationDimension,
): string | null {
  if (!pair) return null;
  return relationBandLabel(dimension, pair.initial[dimension.id] ?? dimension.default);
}

export function updateDimension(
  doc: RelationsMeta,
  dimensionId: string,
  patch: Partial<
    Pick<RelationDimension, "label" | "min" | "max" | "default" | "bands">
  >,
): RelationsMeta {
  return {
    ...doc,
    dimensions: doc.dimensions.map((dim) => {
      if (dim.id !== dimensionId) return dim;
      const next = { ...dim, ...patch };
      const max = Math.max(next.min + 1, next.max);
      const bands = (next.bands ?? [])
        .map((band) => ({
          max: Math.min(max, Math.max(next.min, band.max)),
          label: band.label,
        }))
        .sort((a, b) => a.max - b.max);
      return {
        ...next,
        max,
        default: Math.min(max, Math.max(next.min, next.default)),
        bands,
      };
    }),
  };
}

export function addDimension(doc: RelationsMeta): RelationsMeta {
  if (doc.dimensions.length >= 3) return doc;
  const existing = new Set(doc.dimensions.map((dim) => dim.id));
  const id = existing.has("tension") ? `dimension_${doc.dimensions.length + 1}` : "tension";
  const dimension: RelationDimension = {
    id,
    label: id === "tension" ? "张力" : `维度 ${doc.dimensions.length + 1}`,
    min: 0,
    max: 5,
    default: 0,
    bands: [
      { max: 1, label: "平静" },
      { max: 3, label: "暗涌" },
      { max: 4, label: "紧绷" },
      { max: 5, label: "一触即发" },
    ],
  };
  return { ...doc, dimensions: [...doc.dimensions, dimension] };
}

export function removeDimension(doc: RelationsMeta, dimensionId: string): RelationsMeta {
  return {
    ...doc,
    dimensions: doc.dimensions.filter((dim) => dim.id !== dimensionId),
    pairs: doc.pairs.map((pair) => {
      const initial = { ...pair.initial };
      delete initial[dimensionId];
      return { ...pair, initial };
    }),
  };
}
