import type { WorldLensKind, WorldMapV2 } from "@axiforge/core";

import { WORLD_LENS_KIND_LABELS, WORLD_LENS_PRESET_KINDS } from "./worldDefaults";

export default function WorldMapLensBar({
  map,
  onChange,
  onAddLens,
  onToggleLayer,
}: {
  map: WorldMapV2;
  onChange: (lensId: string) => void;
  onAddLens?: (kind: WorldLensKind) => void;
  onToggleLayer?: (layerId: string, visible: boolean) => void;
}) {
  if (map.lenses.length <= 1 && !onAddLens) return null;
  const activeLens = map.lenses.find((lens) => lens.id === map.activeLensId) ?? map.lenses[0];
  const missing = onAddLens
    ? WORLD_LENS_PRESET_KINDS.filter((kind) => !map.lenses.some((lens) => lens.kind === kind))
    : [];

  return (
    <div className="border-b border-border bg-surface">
      <div
        role="tablist"
        aria-label="地图透镜"
        className="flex flex-wrap items-center gap-1.5 px-4 py-2"
      >
        <span className="mr-1 text-2xs font-medium text-ink-faint">透镜</span>
        {map.lenses.map((lens) => {
          const active = lens.id === map.activeLensId;
          return (
            <button
              key={lens.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={[
                "rounded-full border px-2.5 py-1 text-2xs transition-colors",
                active
                  ? "border-brand bg-brand/10 text-brand"
                  : "border-border text-ink-muted hover:border-brand/40 hover:text-ink",
              ].join(" ")}
              onClick={() => onChange(lens.id)}
            >
              {lens.name}
            </button>
          );
        })}
        {onAddLens && missing.length > 0 && (
          <select
            aria-label="新增透镜"
            defaultValue=""
            className="rounded-full border border-dashed border-border bg-transparent px-2 py-1 text-2xs text-ink-muted hover:border-brand/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            onChange={(event) => {
              const kind = event.target.value as WorldLensKind;
              event.currentTarget.value = "";
              if (kind) onAddLens(kind);
            }}
          >
            <option value="">新增透镜…</option>
            {missing.map((kind) => (
              <option key={kind} value={kind}>{WORLD_LENS_KIND_LABELS[kind]}</option>
            ))}
          </select>
        )}
      </div>
      {onToggleLayer && activeLens && (
        <div className="flex flex-wrap items-center gap-2 px-4 pb-2 text-2xs text-ink-muted">
          <span className="font-medium text-ink-faint">图层</span>
          {activeLens.layers.map((layer) => (
            <label
              key={layer.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5"
            >
              <input
                type="checkbox"
                className="h-3 w-3"
                checked={layer.visible}
                onChange={(event) => onToggleLayer(layer.id, event.target.checked)}
              />
              <span>{layer.name}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
