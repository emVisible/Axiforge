import type {
  CharacterRef,
  MapRuntimeState,
  SceneRef,
  WorldDocument,
  WorldPlace,
} from "@axiforge/core";
import { findMapPage } from "@axiforge/core";
import { useEffect, useRef, useState } from "react";
import { Map as MapIcon, Play, Square, X } from "lucide-react";
import { getImageUrl } from "@/shared/lib/imageUrl";
import { worldImageUrl } from "@/shared/lib/worldMapAssets";
import { resolveAssetRef } from "@/shared/storage/assetRefs";
import { resolveAudioGroup } from "@/shared/storage/audioCatalog";

interface PlayerMapPanelProps {
  world: WorldDocument;
  mapState: MapRuntimeState;
  characters: readonly CharacterRef[];
  scenes: readonly SceneRef[];
  /** @map open page:... 指定的页；缺省沿用运行时当前页 */
  focusPageId?: string | null;
  onClose: () => void;
}

function placeLabel(place: WorldPlace, unlocked: boolean): string {
  return unlocked ? place.name : "未发现";
}

export default function PlayerMapPanel({
  world,
  mapState,
  characters,
  scenes,
  focusPageId,
  onClose,
}: PlayerMapPanelProps) {
  const firstPageId = focusPageId ?? mapState.pageId ?? world.pages[0]?.id ?? null;
  const [pageId, setPageId] = useState(firstPageId);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [playing, setPlaying] = useState<"ambience" | "bgm" | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    if (!world.pages.some((page) => page.id === pageId)) {
      setPageId(focusPageId ?? mapState.pageId ?? world.pages[0]?.id ?? null);
    }
  }, [world.pages, pageId, focusPageId, mapState.pageId]);

  const page = findMapPage(world, pageId) ?? world.pages[0] ?? null;
  const places = page ? world.places.filter((place) => place.pageId === page.id) : [];
  const unlocked = new Set(mapState.unlockedPlaceIds);
  const currentId = mapState.currentPlaceId;
  const selected = places.find((place) => place.id === selectedId) ?? null;
  const routeSet = new Set(mapState.knownRouteIds);
  const placeById = new Map(places.map((place) => [place.id, place]));
  const regionName = (id: string) =>
    world.regions.find((region) => region.id === id)?.name ?? id;
  const characterName = (id: string) =>
    characters.find((character) => character.id === id)?.name ?? id;
  const sceneTitle = (id: string) =>
    scenes.find((scene) => scene.id === id)?.title ?? id;

  const stopAudio = () => {
    audioRef.current?.pause();
    audioRef.current = null;
    setPlaying(null);
  };
  const playPlaceAudio = (kind: "ambience" | "bgm", ref: string) => {
    if (playing === kind) {
      stopAudio();
      return;
    }
    stopAudio();
    const group = kind === "bgm" ? resolveAudioGroup(ref) : null;
    const src = group ? group.src : resolveAssetRef(ref);
    const url = getImageUrl(src ?? undefined);
    if (!url) return;
    const audio = new Audio(url);
    audio.volume = 0.55;
    audio.onended = () => setPlaying(null);
    audioRef.current = audio;
    setPlaying(kind);
    void audio.play().catch(() => {
      setPlaying(null);
      stopAudio();
    });
  };
  useEffect(() => () => {
    audioRef.current?.pause();
  }, []);

  return (
    <div
      className="absolute inset-0 z-50 flex animate-fade-in flex-col bg-black/95"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
        <div>
          <h2 className="flex items-center gap-2 text-sm tracking-wider text-white/70">
            <MapIcon className="h-4 w-4 text-white/40" />
            地图
          </h2>
          <p className="mt-1 text-2xs text-white/50">
            {page?.name ?? "世界志"} · 当前位置与已知地点
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭地图"
          className="flex items-center gap-1 text-sm text-white/50 hover:text-white/80"
        >
          <X className="h-4 w-4" />
          关闭
        </button>
      </div>

      <div className="flex min-h-0 flex-1 gap-4 p-4">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {world.pages.length > 1 && (
            <div className="flex flex-wrap gap-1">
              {world.pages.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setPageId(item.id);
                    setSelectedId(null);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-2xs ${
                    item.id === page?.id
                      ? "bg-white/15 text-white/85"
                      : "text-white/50 hover:bg-white/5 hover:text-white/70"
                  }`}
                >
                  {item.name}
                </button>
              ))}
            </div>
          )}
          <div className="relative min-h-[360px] flex-1 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
            {page?.image && (
              <img
                src={worldImageUrl(page.image) ?? undefined}
                alt=""
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-70"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20" />
            {!page?.image && (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xs text-white/50">这张地图还没有底图</span>
              </div>
            )}
            {page && (
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {world.routes
                  .filter((route) => {
                    const from = placeById.get(route.from);
                    const to = placeById.get(route.to);
                    return !!from && !!to && routeSet.has(route.id);
                  })
                  .map((route) => {
                    const from = placeById.get(route.from)!;
                    const to = placeById.get(route.to)!;
                    return (
                      <line
                        key={route.id}
                        x1={from.x * 100}
                        y1={from.y * 100}
                        x2={to.x * 100}
                        y2={to.y * 100}
                        vectorEffect="non-scaling-stroke"
                        stroke="#b9c4d0"
                        strokeWidth={1.1}
                        strokeDasharray={route.kind === "sea" ? "3 3" : undefined}
                        opacity={0.35}
                      />
                    );
                  })}
              </svg>
            )}
            {places.map((place) => {
              const known = unlocked.has(place.id);
              const current = currentId === place.id;
              return (
                <button
                  key={place.id}
                  type="button"
                  aria-label={known ? `地点 ${place.name}` : "未发现地点"}
                  disabled={!known}
                  onClick={() => setSelectedId(place.id)}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 text-left ${
                    known ? "cursor-pointer" : "cursor-default"
                  }`}
                  style={{ left: `${place.x * 100}%`, top: `${place.y * 100}%` }}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full border-2 text-3xs ${
                      current
                        ? "border-amber-200 bg-amber-300/90 text-black ring-2 ring-amber-200/50"
                        : known
                          ? "border-white/50 bg-white/25"
                          : "border-white/15 bg-black/60 text-white/40"
                    }`}
                  >
                    {current ? "●" : known ? "" : "?"}
                  </span>
                  <span className="mt-1 block max-w-[110px] -translate-x-1/2 whitespace-nowrap rounded bg-black/70 px-1.5 py-0.5 text-3xs text-white/75">
                    {placeLabel(place, known)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <aside className="w-64 shrink-0 overflow-y-auto rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          {selected && unlocked.has(selected.id) ? (
            <div className="space-y-3">
              <div>
                <p className="text-3xs uppercase tracking-wider text-white/40">地点</p>
                <h3 className="mt-1 text-base text-white/85">{selected.name}</h3>
                {selected.id === currentId && (
                  <span className="mt-1 inline-block rounded-full bg-amber-300/15 px-2 py-0.5 text-3xs text-amber-200">
                    当前位置
                  </span>
                )}
              </div>
              {selected.summary && (
                <p className="text-xs leading-relaxed text-white/60">{selected.summary}</p>
              )}
              {selected.regionIds.length > 0 && (
                <div>
                  <p className="mb-1 text-3xs text-white/40">区域</p>
                  <p className="text-xs text-white/65">
                    {selected.regionIds.map(regionName).join(" · ")}
                  </p>
                </div>
              )}
              {selected.characterRefs.length > 0 && (
                <div>
                  <p className="mb-1 text-3xs text-white/40">在这里</p>
                  <p className="text-xs text-white/65">
                    {selected.characterRefs.map(characterName).join(" · ")}
                  </p>
                </div>
              )}
              {selected.sceneRefs.length > 0 && (
                <div>
                  <p className="mb-1 text-3xs text-white/40">相关场景</p>
                  <p className="text-xs text-white/65">
                    {selected.sceneRefs.map(sceneTitle).join(" · ")}
                  </p>
                </div>
              )}
              {(selected.ambience || selected.bgm) && (
                <div className="space-y-1.5 border-t border-white/10 pt-3">
                  <p className="text-3xs text-white/40">声音</p>
                  {selected.ambience && (
                    <AudioRow
                      label="环境声"
                      playing={playing === "ambience"}
                      onClick={() => playPlaceAudio("ambience", selected.ambience!)}
                    />
                  )}
                  {selected.bgm && (
                    <AudioRow
                      label="BGM"
                      playing={playing === "bgm"}
                      onClick={() => playPlaceAudio("bgm", selected.bgm!)}
                    />
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="py-12 text-center">
              <p className="text-xs leading-relaxed text-white/50">
                点一个已发现的地点，查看它和谁在这里。
              </p>
              <p className="mt-3 text-3xs text-white/50">
                地图只展示作者定义的地点；未发现的地点保留为问号。
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function AudioRow({
  label,
  playing,
  onClick,
}: {
  label: string;
  playing: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between rounded-lg bg-white/[0.04] px-2.5 py-1.5 text-xs text-white/70 hover:bg-white/[0.08]"
    >
      <span>{label}</span>
      {playing ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
    </button>
  );
}
