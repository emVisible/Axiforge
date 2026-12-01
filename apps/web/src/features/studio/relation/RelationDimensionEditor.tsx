import { Plus, Trash2, X } from "lucide-react";
import type { RelationBand, RelationDimension } from "@axiforge/core";

interface RelationDimensionEditorProps {
  dimension: RelationDimension;
  onChange: (
    patch: Partial<
      Pick<RelationDimension, "label" | "min" | "max" | "default" | "bands">
    >,
  ) => void;
  onDelete: () => void;
  onClose: () => void;
}

function numeric(value: string, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export default function RelationDimensionEditor({
  dimension,
  onChange,
  onDelete,
  onClose,
}: RelationDimensionEditorProps) {
  const updateBand = (index: number, patch: Partial<RelationBand>) => {
    onChange({
      bands: dimension.bands.map((band, i) =>
        i === index ? { ...band, ...patch } : band,
      ),
    });
  };
  const removeBand = (index: number) => {
    onChange({ bands: dimension.bands.filter((_, i) => i !== index) });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={`编辑维度 ${dimension.label}`}
        className="w-full max-w-md rounded-2xl border border-border bg-panel shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-sm font-medium text-ink">编辑维度</h2>
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className="text-ink-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-4 p-4">
          <label className="block">
            <span className="mb-1 block text-3xs text-ink-muted">名称</span>
            <input
              aria-label="维度名称"
              value={dimension.label}
              onChange={(event) => onChange({ label: event.target.value })}
              className="w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-sm text-ink outline-none focus:border-accent/50"
            />
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ["min", "最小值"],
                ["max", "最大值"],
                ["default", "默认值"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="block">
                <span className="mb-1 block text-3xs text-ink-muted">{label}</span>
                <input
                  type="number"
                  aria-label={label}
                  value={dimension[key]}
                  onChange={(event) =>
                    onChange({ [key]: numeric(event.target.value, dimension[key]) })
                  }
                  className="w-full rounded-lg border border-border bg-canvas px-2 py-1.5 text-sm text-ink outline-none focus:border-accent/50"
                />
              </label>
            ))}
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-3xs text-ink-muted">定性带（上限 → 词）</span>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    bands: [
                      ...dimension.bands,
                      { max: dimension.max, label: "新状态" },
                    ],
                  })
                }
                className="flex items-center gap-1 text-3xs text-accent hover:text-accent/80"
              >
                <Plus className="h-3 w-3" />
                加一带
              </button>
            </div>
            <div className="space-y-2">
              {dimension.bands.length === 0 && (
                <p className="rounded-lg border border-dashed border-border px-3 py-2 text-3xs text-ink-muted">
                  没有定性带时，阅读器会显示数字。加一带才会显示词。
                </p>
              )}
              {dimension.bands.map((band, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="w-10 text-3xs text-ink-muted">≤</span>
                  <input
                    type="number"
                    aria-label={`定性带 ${index + 1} 上限`}
                    value={band.max}
                    onChange={(event) =>
                      updateBand(index, { max: numeric(event.target.value, band.max) })
                    }
                    className="w-16 rounded-lg border border-border bg-canvas px-2 py-1 text-xs text-ink outline-none focus:border-accent/50"
                  />
                  <input
                    aria-label={`定性带 ${index + 1} 名称`}
                    value={band.label}
                    onChange={(event) => updateBand(index, { label: event.target.value })}
                    className="min-w-0 flex-1 rounded-lg border border-border bg-canvas px-2 py-1 text-xs text-ink outline-none focus:border-accent/50"
                  />
                  <button
                    type="button"
                    aria-label={`删除定性带 ${index + 1}`}
                    onClick={() => removeBand(index)}
                    className="text-ink-muted/60 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-border px-4 py-3">
          <button
            type="button"
            onClick={onDelete}
            className="text-3xs text-ink-muted hover:text-rose-300"
          >
            删除这个维度
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-accent/40 bg-accent/10 px-3 py-1.5 text-xs text-accent hover:bg-accent/15"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
}
