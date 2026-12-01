import { Trash2 } from "lucide-react";
import type { WorldDocument, WorldRoute, WorldRouteKind } from "@axiforge/core";
import { FIELD, LABEL, Section } from "./worldInspectorUi";
import { ROUTE_KIND_LABEL } from "./worldDraft";

export default function WorldRouteInspector({
  doc,
  route,
  onUpdate,
  onDelete,
}: {
  doc: WorldDocument;
  route: WorldRoute;
  onUpdate: (patch: Partial<Omit<WorldRoute, "id">>) => void;
  onDelete: () => void;
}) {
  const placeName = (id: string) => doc.places.find((place) => place.id === id)?.name ?? id;
  return (
    <>
      <div className="px-4 py-3">
        <p className="text-3xs text-ink-muted">路线</p>
        <h2 className="truncate text-sm font-medium text-ink">
          {placeName(route.from)} → {placeName(route.to)}
        </h2>
      </div>
      <Section title="路线">
        <label className="block">
          <span className={LABEL}>名称</span>
          <input
            aria-label="路线名称"
            value={route.label}
            onChange={(event) => onUpdate({ label: event.target.value })}
            placeholder="沿石阶下到站台"
            className={FIELD}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className={LABEL}>方式</span>
            <select
              aria-label="路线方式"
              value={route.kind}
              onChange={(event) => onUpdate({ kind: event.target.value as WorldRouteKind })}
              className={FIELD}
            >
              {(Object.entries(ROUTE_KIND_LABEL) as [WorldRouteKind, string][]).map(
                ([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ),
              )}
            </select>
          </label>
          <label className="block">
            <span className={LABEL}>分钟</span>
            <input
              aria-label="路线时长"
              type="number"
              min={0}
              value={route.minutes ?? ""}
              onChange={(event) =>
                onUpdate({ minutes: event.target.value === "" ? null : Number(event.target.value) })
              }
              className={FIELD}
            />
          </label>
        </div>
        <button
          type="button"
          onClick={onDelete}
          className="flex items-center gap-1 text-3xs text-ink-muted hover:text-rose-300"
        >
          <Trash2 className="h-3 w-3" />
          删除路线
        </button>
      </Section>
    </>
  );
}
