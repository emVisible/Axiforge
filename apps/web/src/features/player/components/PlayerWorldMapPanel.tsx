import { useMemo, useState } from "react";
import { MapPin, X } from "lucide-react";
import type { WorldDocumentV2, WorldReaderState } from "@axiforge/core";
import { worldImageUrl } from "@/shared/lib/worldMapAssets";
import {
  knownPinsOf,
  knownRoutesOf,
  pickReaderMap,
} from "../lib/worldMapPanelModel";

interface PlayerWorldMapPanelProps {
  world: WorldDocumentV2;
  readerState: WorldReaderState;
  /** `@map open <目标>`：命中地图 id 或标题就切过去 */
  focusMapId?: string | null;
  onClose: () => void;
}

/**
 * 阅读器里的世界地图（V2 世界，读者视角）。取数规则在 `lib/worldMapPanelModel.ts`。
 *
 * 与作者编辑器/读者预览共用同一条底线：**未发现的 pin 根本不渲染**，不做「画个问号再藏起来」
 * 那种假遮挡。迷雾、秘密、未发现三档在这里只剩一件事可做——不画。
 */
export default function PlayerWorldMapPanel({
  world,
  readerState,
  focusMapId,
  onClose,
}: PlayerWorldMapPanelProps) {
  const map = useMemo(
    () => pickReaderMap(world, readerState, focusMapId),
    [world, readerState, focusMapId],
  );
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);

  /*
   * pin 的 `label` 通常是 null（作者没起别名），显示 id 等于把 `ent:cb3f…` 甩到玩家脸上。
   * 读者认的是实体名，所以先查实体，再退回 label/id。
   */
  const entityById = useMemo(
    () => new Map(world.entities.map((item) => [item.id, item])),
    [world],
  );
  const labelOf = (pinId: string, entityId: string, label: string | null | undefined) =>
    entityById.get(entityId)?.name ?? label ?? pinId;

  const pins = useMemo(
    () => (map ? knownPinsOf(map, readerState) : []),
    [map, readerState],
  );
  const routes = useMemo(() => (map ? knownRoutesOf(map, pins) : []), [map, pins]);

  const selected = pins.find((pin) => pin.id === selectedPinId) ?? null;
  const entity = selected ? (entityById.get(selected.entityId) ?? null) : null;
  const background = map ? worldImageUrl(map.image) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="flex h-full max-h-[760px] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-2xl">
        <header className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
              <MapPin className="h-4 w-4" strokeWidth={1.75} />
              {map?.title ?? "世界地图"}
            </p>
            <p className="mt-0.5 truncate text-2xs text-ink-muted">
              {world.title} · 走过的地方会点亮
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
            aria-label="关闭地图"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="relative min-h-0 flex-1 overflow-hidden bg-canvas">
          {!map ? (
            <div className="flex h-full items-center justify-center px-6 text-center text-sm text-ink-muted">
              这个世界还没有地图。
            </div>
          ) : (
            <>
              {background && (
                <img
                  src={background}
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80"
                />
              )}
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden
              >
                {routes.map((route) => {
                  const from = pins.find((pin) => pin.id === route.fromPinId);
                  const to = pins.find((pin) => pin.id === route.toPinId);
                  if (!from || !to) return null;
                  return (
                    <line
                      key={route.id}
                      x1={from.x * 100}
                      y1={from.y * 100}
                      x2={to.x * 100}
                      y2={to.y * 100}
                      className="stroke-brand/50"
                      strokeWidth={0.35}
                      strokeDasharray="1.2 1"
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                })}
              </svg>
              {pins.map((pin) => (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => setSelectedPinId(pin.id === selectedPinId ? null : pin.id)}
                  style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border px-2 py-1 text-2xs transition-transform hover:scale-110 ${
                    pin.id === selectedPinId
                      ? "border-brand bg-brand text-white"
                      : "border-border bg-surface/95 text-ink"
                  }`}
                >
                  {labelOf(pin.id, pin.entityId, pin.label)}
                </button>
              ))}
              {pins.length === 0 && (
                <div className="absolute inset-x-6 bottom-6 rounded-lg border border-border bg-surface/95 px-4 py-3 text-xs text-ink-muted">
                  还没有发现任何地点。故事里走到的地方会在这里点亮。
                </div>
              )}
            </>
          )}
        </div>

        {selected && (
          <footer className="border-t border-border px-4 py-3">
            <p className="text-sm font-medium text-ink">
              {entity?.name ?? selected.label ?? "未知地点"}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
              {entity?.summary || "还没有写这个地点的摘要。"}
            </p>
          </footer>
        )}
      </div>
    </div>
  );
}
