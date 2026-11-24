import { useEffect, useRef, useState } from "react";
import {
  Copy,
  Music2,
  Pause,
  Play,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";

import { Badge, Button, FilterChip } from "@/shared/components/ui";
import { getImageUrl } from "@/shared/lib/imageUrl";
import { copyText } from "@/shared/lib/clipboard";
import {
  ASSET_CATALOG,
  ASSET_CATEGORY_LABEL,
  type AssetCategory,
  type CatalogAsset,
} from "@/shared/storage/assetCatalog";

const FILTERS: (AssetCategory | "all")[] = [
  "all",
  "sprite",
  "background",
  "audio",
  "effect",
  "item",
  "brand",
];

export default function AssetLibraryDialog({
  open,
  onClose,
  rolesCount,
  onInsert,
}: {
  open: boolean;
  onClose: () => void;
  rolesCount: number;
  onInsert: (asset: CatalogAsset) => void;
}) {
  const [category, setCategory] = useState<AssetCategory | "all">("all");
  const [query, setQuery] = useState("");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const previewRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!open) {
      previewRef.current?.pause();
      previewRef.current = null;
      setPlayingId(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const visible = ASSET_CATALOG.filter((asset) => {
    if (category !== "all" && asset.category !== category) return false;
    if (!q) return true;
    return (
      asset.name.toLowerCase().includes(q) ||
      asset.description.toLowerCase().includes(q) ||
      asset.tags.some((tag) => tag.toLowerCase().includes(q))
    );
  });

  const togglePreview = (asset: CatalogAsset) => {
    previewRef.current?.pause();
    previewRef.current = null;
    if (playingId === asset.id || !asset.audio) {
      setPlayingId(null);
      return;
    }
    const url = getImageUrl(asset.audio);
    if (!url) return;
    const audio = new Audio(url);
    audio.volume = 0.8;
    void audio.play().catch(() => {});
    audio.onended = () => setPlayingId(null);
    previewRef.current = audio;
    setPlayingId(asset.id);
  };

  const copyRef = async (asset: CatalogAsset) => {
    if (asset.insert?.kind !== "copy") return;
    await copyText(asset.insert.value);
    setCopiedId(asset.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6">
      <div
        className="animate-overlay-in fixed inset-0 bg-ink/45 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="素材库"
        className="animate-modal-in relative flex h-[min(86vh,calc(100dvh-1.5rem))] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
      >
        <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-border px-4 py-3 sm:px-5">
          <div className="mr-auto flex items-center gap-2">
            <span className="text-sm font-semibold text-ink">素材库</span>
            <Badge variant="brand" size="sm">
              官方 · {ASSET_CATALOG.length}
            </Badge>
          </div>
          <label className="flex min-w-48 flex-1 items-center gap-2 rounded-lg border border-border bg-canvas px-2.5 py-1.5 sm:max-w-sm">
            <Search className="h-3.5 w-3.5 text-ink-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索立绘 / 背景 / 音频 / 效果…"
              className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink-faint"
            />
          </label>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-panel hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            aria-label="关闭素材库"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex shrink-0 flex-wrap gap-1.5 border-b border-border/60 px-4 py-2 sm:px-5">
          {FILTERS.map((key) => (
            <FilterChip
              key={key}
              label={key === "all" ? "全部" : ASSET_CATEGORY_LABEL[key]}
              active={category === key}
              onClick={() => setCategory(key)}
            />
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5">
          {visible.length === 0 ? (
            <p className="py-16 text-center text-sm text-ink-muted">没有匹配素材</p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visible.map((asset) => {
                const isAudio = asset.category === "audio";
                const spriteDisabled =
                  asset.insert?.kind === "sprite" && rolesCount === 0;
                return (
                  <div
                    key={asset.id}
                    className="flex flex-col overflow-hidden rounded-xl border border-border bg-canvas/50 transition-colors hover:border-brand/40"
                  >
                    <div
                      className={`relative flex h-32 items-center justify-center overflow-hidden ${asset.previewTone === "dark" ? "bg-ink" : "bg-canvas"}`}
                    >
                      {asset.preview ? (
                        <img
                          src={getImageUrl(asset.preview) || ""}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className={
                            asset.previewTone === "dark"
                              ? "h-full w-full object-cover"
                              : "h-full w-full object-contain p-2"
                          }
                        />
                      ) : isAudio ? (
                        <Music2 className="h-8 w-8 text-ink-faint" strokeWidth={1.4} />
                      ) : (
                        <Sparkles className="h-8 w-8 text-ink-faint" strokeWidth={1.4} />
                      )}
                      <span className="absolute left-2 top-2 rounded bg-black/45 px-1.5 py-0.5 text-3xs text-ink-on-scrim">
                        {ASSET_CATEGORY_LABEL[asset.category]}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-3">
                      <h3 className="truncate text-sm font-medium text-ink">{asset.name}</h3>
                      <p className="mt-1 line-clamp-2 flex-1 text-xs text-ink-muted">
                        {asset.description}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {asset.tags.slice(0, 3).map((tag) => (
                          <Badge key={tag} variant="default" size="sm">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                      <div className="mt-3 flex items-center justify-end gap-1.5">
                        {isAudio && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => togglePreview(asset)}
                            aria-label={playingId === asset.id ? "停止试听" : "试听"}
                          >
                            {playingId === asset.id ? (
                              <Pause className="h-3.5 w-3.5" />
                            ) : (
                              <Play className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        )}
                        {asset.insert?.kind === "copy" ? (
                          <Button size="sm" variant="secondary" onClick={() => void copyRef(asset)}>
                            <Copy className="mr-1 h-3.5 w-3.5" />
                            {copiedId === asset.id ? "已复制" : "复制路径"}
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={spriteDisabled}
                            title={spriteDisabled ? "先在项目里绑定角色" : undefined}
                            onClick={() => onInsert(asset)}
                          >
                            <Plus className="mr-1 h-3.5 w-3.5" />
                            {spriteDisabled ? "先绑定角色" : "插入"}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}