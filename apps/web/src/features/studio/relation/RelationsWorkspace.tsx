import { useEffect, useMemo, useState } from "react";
import { Activity, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { emptyRelationsMeta, type RelationsMeta } from "@axiforge/core";
import type { ProjectRoleOption } from "../flow/types";
import RelationGraph from "./RelationGraph";
import RelationInspector from "./RelationInspector";
import RelationDimensionEditor from "./RelationDimensionEditor";
import RelationMatrix from "./RelationMatrix";
import { inspectRelations } from "./relationHealth";
import {
  addDimension,
  createPair,
  findPair,
  relationNodes,
  removeDimension,
  removePair,
  setPairValue,
  updateDimension,
  updatePair,
} from "./relationDraft";

interface RelationsWorkspaceProps {
  relations: RelationsMeta | null;
  roles: readonly ProjectRoleOption[];
  axsSource: string;
  onSave: (relations: RelationsMeta) => Promise<boolean>;
}

const LEVEL_STYLE = {
  error: "border-rose-500/25 bg-rose-500/[0.06] text-rose-200",
  warning: "border-amber-500/25 bg-amber-500/[0.06] text-amber-200",
  info: "border-border bg-ink/[0.02] text-ink-muted",
} as const;

export default function RelationsWorkspace({
  relations,
  roles,
  axsSource,
  onSave,
}: RelationsWorkspaceProps) {
  const [draft, setDraft] = useState<RelationsMeta>(
    () => relations ?? emptyRelationsMeta(),
  );
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<{ from: string; to: string } | null>(
    null,
  );
  const [editingDimensionId, setEditingDimensionId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (!dirty) setDraft(relations ?? emptyRelationsMeta());
  }, [relations, dirty]);

  const nodes = useMemo(() => relationNodes(roles), [roles]);
  const selectedPair = selected
    ? findPair(draft, selected.from, selected.to)
    : null;
  const editingDimension = draft.dimensions.find(
    (dimension) => dimension.id === editingDimensionId,
  );
  const health = useMemo(
    () => inspectRelations(draft, nodes, axsSource),
    [draft, nodes, axsSource],
  );

  const mutate = (next: RelationsMeta) => {
    setDraft(next);
    setDirty(true);
  };

  const save = async () => {
    setSaving(true);
    const ok = await onSave(draft);
    setSaving(false);
    if (ok) setDirty(false);
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-canvas">
      <div className="mx-auto w-full max-w-6xl space-y-4 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-base font-medium text-ink">
              关系台
              <span className="rounded-full border border-border px-2 py-0.5 text-3xs text-ink-muted">
                RelationNovel
              </span>
            </h1>
            <p className="mt-1 text-2xs text-ink-muted">
              关系是叙事的第一结构。默认只看亲近与信任两维；每一格是一个方向，不是对称分数。
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-3xs text-ink-muted">
              {dirty ? "有未保存的改动" : "已保存"}
            </span>
            <button
              type="button"
              onClick={() => void save()}
              disabled={!dirty || saving}
              className="flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-xs text-accent hover:bg-accent/15 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "保存中..." : "保存关系"}
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {draft.dimensions.map((dimension) => (
            <div
              key={dimension.id}
              className="rounded-xl border border-border bg-surface p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  value={dimension.label}
                  aria-label="维度名称"
                  onChange={(event) =>
                    mutate(
                      updateDimension(draft, dimension.id, {
                        label: event.target.value,
                      }),
                    )
                  }
                  className="min-w-0 flex-1 border-b border-transparent bg-transparent pb-0.5 text-sm text-ink outline-none focus:border-border"
                />
                <button
                  type="button"
                  aria-label={`编辑维度 ${dimension.label}`}
                  title="编辑范围与定性带"
                  onClick={() => setEditingDimensionId(dimension.id)}
                  className="text-ink-muted/60 hover:text-accent"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                {draft.dimensions.length > 1 && (
                  <button
                    type="button"
                    aria-label={`删除维度 ${dimension.label}`}
                    title="删除维度"
                    onClick={() => mutate(removeDimension(draft, dimension.id))}
                    className="text-ink-muted/50 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div className="mt-2 flex items-center gap-2 text-3xs text-ink-muted">
                <span>{dimension.min}</span>
                <span className="h-px flex-1 bg-border" />
                <span>{dimension.max}</span>
                <label className="ml-2 flex items-center gap-1">
                  默认
                  <input
                    type="number"
                    min={dimension.min}
                    max={dimension.max}
                    value={dimension.default}
                    onChange={(event) =>
                      mutate(
                        updateDimension(draft, dimension.id, {
                          default: Number(event.target.value),
                        }),
                      )
                    }
                    className="w-12 rounded border border-border bg-canvas px-1 py-0.5 text-center text-ink outline-none"
                  />
                </label>
              </div>
              <p className="mt-2 truncate text-3xs text-ink-muted/60">
                {dimension.bands.length
                  ? dimension.bands.map((band) => band.label).join(" · ")
                  : "未设置定性词"}
              </p>
            </div>
          ))}
          {draft.dimensions.length < 3 && (
            <button
              type="button"
              onClick={() => mutate(addDimension(draft))}
              className="flex min-h-[92px] items-center justify-center gap-1.5 rounded-xl border border-dashed border-border text-xs text-ink-muted hover:border-accent/40 hover:text-accent"
            >
              <Plus className="h-3.5 w-3.5" />
              添加第三维（张力）
            </button>
          )}
        </div>

        {roles.length === 0 && (
          <p className="rounded-lg border border-border bg-surface px-3 py-2 text-2xs text-ink-muted">
            工程还没有挂角色。先在剪辑台挂上角色，关系台才会出现可连的边。
          </p>
        )}

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <RelationMatrix
            doc={draft}
            nodes={nodes}
            selected={selected}
            onSelect={(from, to) => setSelected({ from, to })}
          />
          <RelationInspector
            doc={draft}
            nodes={nodes}
            from={selected?.from ?? null}
            to={selected?.to ?? null}
            axsSource={axsSource}
            onCreate={() => {
              if (!selected) return;
              mutate(createPair(draft, selected.from, selected.to));
            }}
            onNotesChange={(notes) => {
              if (!selectedPair) return;
              mutate(updatePair(draft, selectedPair.id, { notes }));
            }}
            onValueChange={(dimensionId, value) => {
              if (!selectedPair) return;
              mutate(setPairValue(draft, selectedPair.id, dimensionId, value));
            }}
            onRemove={() => {
              if (!selectedPair) return;
              mutate(removePair(draft, selectedPair.id));
            }}
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <RelationGraph
            doc={draft}
            nodes={nodes}
            selected={selected}
            onSelect={(from, to) => setSelected({ from, to })}
          />
          <div className="rounded-xl border border-border bg-surface">
            <div className="flex items-center justify-between border-b border-border/60 px-3 py-2">
              <h3 className="flex items-center gap-1.5 text-2xs font-medium text-ink">
                <Activity className="h-3.5 w-3.5" />
                关系体检
              </h3>
              <span className="text-3xs text-ink-muted">{health.length} 条</span>
            </div>
            <div className="max-h-[300px] space-y-2 overflow-auto p-3">
              {health.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  没有发现断键或永远达不到的阈值。
                </p>
              ) : (
                health.map((issue, index) => (
                  <p
                    key={`${issue.level}-${index}`}
                    className={`rounded-lg border px-2.5 py-2 text-3xs ${LEVEL_STYLE[issue.level]}`}
                  >
                    {issue.message}
                  </p>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {editingDimension && (
        <RelationDimensionEditor
          dimension={editingDimension}
          onChange={(patch) =>
            mutate(updateDimension(draft, editingDimension.id, patch))
          }
          onDelete={() => {
            if (draft.dimensions.length <= 1) return;
            mutate(removeDimension(draft, editingDimension.id));
            setEditingDimensionId(null);
          }}
          onClose={() => setEditingDimensionId(null)}
        />
      )}
    </div>
  );
}
