import { ArrowRight } from "lucide-react";
import type { RelationsMeta } from "@axiforge/core";
import { findPair, pairBand, type RelationNode } from "./relationDraft";

interface RelationMatrixProps {
  doc: RelationsMeta;
  nodes: readonly RelationNode[];
  selected: { from: string; to: string } | null;
  onSelect: (from: string, to: string) => void;
}

const BAND_STYLES = [
  "bg-ink/[0.03] text-ink-muted",
  "bg-sky-500/10 text-sky-300",
  "bg-amber-500/10 text-amber-300",
  "bg-rose-500/10 text-rose-300",
  "bg-emerald-500/10 text-emerald-300",
];

export default function RelationMatrix({
  doc,
  nodes,
  selected,
  onSelect,
}: RelationMatrixProps) {
  const primary = doc.dimensions[0];
  if (!primary) {
    return (
      <p className="rounded-xl border border-border bg-surface px-4 py-8 text-center text-sm text-ink-muted">
        先在维度注册表里保留至少一个维度。
      </p>
    );
  }
  return (
    <div className="self-start overflow-auto rounded-xl border border-border bg-surface">
      <table className="w-full min-w-[420px] border-collapse text-left">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 min-w-[88px] bg-surface px-3 py-2 text-3xs font-medium uppercase tracking-wider text-ink-muted">
              从 ↓ / 到 →
            </th>
            {nodes.map((node) => (
              <th
                key={node.ref}
                className="min-w-[76px] px-2 py-2 text-center text-3xs font-medium text-ink-muted"
              >
                <span className={node.isPlayer ? "text-accent" : ""}>{node.name}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {nodes.map((from) => (
            <tr key={from.ref} className="border-t border-border/60">
              <th className="sticky left-0 z-10 bg-surface px-3 py-2 text-2xs font-medium text-ink">
                {from.name}
              </th>
              {nodes.map((to) => {
                if (from.ref === to.ref) {
                  return (
                    <td key={to.ref} className="px-1.5 py-1.5">
                      <div className="h-9 rounded-md bg-ink/[0.025]" />
                    </td>
                  );
                }
                const pair = findPair(doc, from.ref, to.ref);
                const band = pairBand(pair, primary);
                const active = selected?.from === from.ref && selected.to === to.ref;
                const bandIndex = pair
                  ? Math.min(
                      BAND_STYLES.length - 1,
                      Math.max(0, primary.bands.findIndex((b) => b.label === band) + 1),
                    )
                  : 0;
                return (
                  <td key={to.ref} className="px-1.5 py-1.5">
                    <button
                      type="button"
                      onClick={() => onSelect(from.ref, to.ref)}
                      title={
                        pair
                          ? `${from.name} → ${to.name}：${band ?? "未分带"}`
                          : `建立 ${from.name} → ${to.name}`
                      }
                      className={`flex h-9 w-full items-center justify-center gap-1 rounded-md border text-2xs transition-colors ${
                        active
                          ? "border-accent/60 ring-1 ring-accent/30"
                          : "border-transparent hover:border-border"
                      } ${BAND_STYLES[bandIndex]}`}
                    >
                      {pair ? (
                        <>
                          <span className="max-w-[64px] truncate">{band ?? primary.label}</span>
                          <ArrowRight className="h-3 w-3 opacity-40" />
                        </>
                      ) : (
                        <span className="text-ink-muted/30">+</span>
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-border/60 px-3 py-2 text-3xs text-ink-muted">
        每一格只表示一个方向；A → B 与 B → A 是两条边。
      </p>
    </div>
  );
}
