import { ArrowRight, Plus, Trash2 } from "lucide-react";
import type { RelationDimension, RelationsMeta } from "@axiforge/core";
import {
  findPair,
  pairBand,
  pairValue,
  type RelationNode,
} from "./relationDraft";

interface RelationInspectorProps {
  doc: RelationsMeta;
  nodes: readonly RelationNode[];
  from: string | null;
  to: string | null;
  axsSource: string;
  onCreate: () => void;
  onNotesChange: (notes: string) => void;
  onValueChange: (dimensionId: string, value: number) => void;
  onRemove: () => void;
}

function refsForPair(
  axsSource: string,
  dimensions: readonly RelationDimension[],
  from: string,
  to: string,
  nodes: readonly RelationNode[],
): { line: number; text: string }[] {
  const nameOf = (ref: string) => nodes.find((node) => node.ref === ref)?.name ?? ref;
  const fromTokens = new Set([from, nameOf(from)]);
  const toTokens = new Set([to, nameOf(to)]);
  const dimensionIds = new Set(dimensions.map((dim) => dim.id));
  return axsSource
    .split("\n")
    .map((text, i) => ({ line: i + 1, text: text.trim() }))
    .filter(({ text }) => {
      const relation = text.match(/@(?:relation|relationship)\s+([^\s=+-]+)/);
      const condition = text.match(/relationship\.([A-Za-z0-9_.\u4e00-\u9fa5-]+)/);
      const key = relation?.[1] ?? condition?.[1];
      if (!key) return false;
      const parts = key.split(".");
      if (parts.length !== 3 || !dimensionIds.has(parts[2]!)) return false;
      return fromTokens.has(parts[0]!) && toTokens.has(parts[1]!);
    });
}

export default function RelationInspector({
  doc,
  nodes,
  from,
  to,
  axsSource,
  onCreate,
  onNotesChange,
  onValueChange,
  onRemove,
}: RelationInspectorProps) {
  const fromNode = nodes.find((node) => node.ref === from);
  const toNode = nodes.find((node) => node.ref === to);
  if (!from || !to || !fromNode || !toNode) {
    return (
      <div className="rounded-xl border border-border bg-surface p-5 text-sm text-ink-muted">
        在矩阵里点一个格子，查看或建立这一对的关系。
      </div>
    );
  }
  const pair = findPair(doc, from, to);
  const refs = pair ? refsForPair(axsSource, doc.dimensions, from, to, nodes) : [];

  return (
    <div className="self-start rounded-xl border border-border bg-surface">
      <div className="border-b border-border/60 px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-medium text-ink">
          <span>{fromNode.name}</span>
          <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
          <span>{toNode.name}</span>
        </div>
        <p className="mt-1 text-3xs text-ink-muted">
          {pair ? "这条关系是单向的；反向由另一条独立关系表示。" : "这两个角色还没有关系。"}
        </p>
      </div>
      {!pair ? (
        <div className="p-4">
          <button
            type="button"
            onClick={onCreate}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-xs text-accent hover:bg-accent/15"
          >
            <Plus className="h-3.5 w-3.5" />
            建立关系
          </button>
        </div>
      ) : (
        <div className="space-y-4 p-4">
          <label className="block">
            <span className="mb-1.5 block text-3xs uppercase tracking-wider text-ink-muted">
              备注
            </span>
            <textarea
              value={pair.notes}
              onChange={(event) => onNotesChange(event.target.value)}
              rows={2}
              placeholder="她为什么这样想？"
              className="w-full resize-none rounded-lg border border-border bg-canvas px-2.5 py-2 text-xs text-ink outline-none placeholder:text-ink-muted/50 focus:border-accent/50"
            />
          </label>
          <div className="space-y-3">
            {doc.dimensions.map((dimension) => {
              const value = pairValue(pair, dimension);
              const band = pairBand(pair, dimension);
              return (
                <div key={dimension.id}>
                  <div className="mb-1 flex items-center justify-between text-2xs">
                    <span className="text-ink-muted">{dimension.label}</span>
                    <span className="text-ink">
                      {band ?? "未分带"}{" "}
                      <span className="text-ink-muted/60">{value}</span>
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label={`${fromNode.name} 对 ${toNode.name} 的${dimension.label}`}
                    min={dimension.min}
                    max={dimension.max}
                    step={1}
                    value={value}
                    onChange={(event) =>
                      onValueChange(dimension.id, Number(event.target.value))
                    }
                    className="w-full accent-[#e8c07a]"
                  />
                </div>
              );
            })}
          </div>
          <div>
            <p className="mb-1.5 text-3xs uppercase tracking-wider text-ink-muted">
              剧本引用 ({refs.length})
            </p>
            {refs.length === 0 ? (
              <p className="text-3xs text-ink-muted/60">
                还没有 @relation 或 relationship 条件引用这一对。
              </p>
            ) : (
              <div className="max-h-28 space-y-1 overflow-auto">
                {refs.slice(0, 8).map((ref) => (
                  <p key={`${ref.line}-${ref.text}`} className="truncate text-3xs text-ink-muted">
                    <span className="mr-1.5 text-ink-muted/40">L{ref.line}</span>
                    {ref.text}
                  </p>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onRemove}
            className="flex items-center gap-1.5 rounded-md px-1 py-1 text-3xs text-ink-muted hover:text-rose-300"
          >
            <Trash2 className="h-3 w-3" />
            删除这条关系
          </button>
        </div>
      )}
    </div>
  );
}
