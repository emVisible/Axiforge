import type { WorldDocument, WorldRoute } from "@axiforge/core";

export default function WorldRouteBar({
  doc,
  routes,
  selectedRouteId,
  onSelect,
}: {
  doc: WorldDocument;
  routes: readonly WorldRoute[];
  selectedRouteId: string | null;
  onSelect: (routeId: string) => void;
}) {
  const placeName = (id: string) =>
    doc.places.find((place) => place.id === id)?.name ?? id;
  return (
    <div className="flex flex-wrap items-center gap-1 px-1">
      <span className="text-3xs text-ink-muted">路线：</span>
      {routes.map((route) => (
        <button
          key={route.id}
          type="button"
          onClick={() => onSelect(route.id)}
          className={`rounded-full border px-2 py-0.5 text-3xs ${
            route.id === selectedRouteId
              ? "border-accent/50 text-accent"
              : "border-border text-ink-muted hover:text-ink"
          }`}
        >
          {route.label || `${placeName(route.from)} → ${placeName(route.to)}`}
        </button>
      ))}
    </div>
  );
}
