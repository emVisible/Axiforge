import { useEffect, useMemo, useState } from "react";
import { Image as ImageIcon, Music2, Volume2, X } from "lucide-react";

import { Badge } from "@/shared/components/ui";
import { getImageUrl } from "@/shared/lib/imageUrl";
import {
  ASSET_CATALOG,
  type AssetCategory,
  type CatalogAsset,
} from "@/shared/storage/assetCatalog";

type Kind = "bg" | "bgm" | "ambience" | "se";

const TABS: { key: Kind; label: string; category: AssetCategory }[] = [
  { key: "bg", label: "背景", category: "background" },
  { key: "bgm", label: "音乐", category: "audio" },
  { key: "ambience", label: "环境", category: "audio" },
  { key: "se", label: "音效", category: "audio" },
];

const PRESETS: { name: string; hint: string; lines: string }[] = [
  {
    name: "雨夜门外",
    hint: "夜巷 + 雨幕 + 轻钢琴",
    lines:
      "@bg bg:echo/exterior-night\n@ambience audio-amb:rain\n@bgm group:rain-piano loop\n",
  },
  {
    name: "旧店黄昏",
    hint: "店内 + 底噪 + 暖灯",
    lines:
      "@bg bg:echo/interior\n@ambience audio-amb:room\n@bgm group:shop-warm loop\n",
  },
];

/** 素材 → 一行规范 AXS；写作面只插入规范形式 */
function assetInsertLine(asset: CatalogAsset): string | null {
  const insert = asset.insert;
  if (!insert) return null;
  if (insert.kind === "bg") {
    const layer = insert.layer && insert.layer !== "back" ? ` layer=${insert.layer}` : "";
    return `@bg ${insert.value}${layer}`;
  }
  if (insert.kind === "bgm") return `@bgm ${insert.value} loop`;
  if (insert.kind === "ambience") return `@ambience ${insert.value}`;
  if (insert.kind === "se") return `@se ${insert.value}`;
  return null;
}

function kindOf(asset: CatalogAsset): Kind | null {
  if (asset.insert?.kind === "bg") return "bg";
  if (asset.insert?.kind === "bgm") return "bgm";
  if (asset.insert?.kind === "ambience") return "ambience";
  if (asset.insert?.kind === "se") return "se";
  return null;
}

/** 写作面的素材选择器：背景/音乐/环境/音效，按名字搜索，插入规范 AXS。 */
export default function WriterAssetPicker({
  open,
  onClose,
  onInsert,
}: {
  open: boolean;
  onClose: () => void;
  onInsert: (text: string) => void;
}) {
  const [tab, setTab] = useState<Kind>("bg");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ASSET_CATALOG.filter((asset) => {
      if (kindOf(asset) !== tab) return false;
      if (!q) return true;
      return (
        asset.name.toLowerCase().includes(q) ||
        asset.description.toLowerCase().includes(q) ||
        asset.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [tab, query]);

  if (!open) return null;

  const insert = (text: string) => {
    onInsert(text);
    onClose();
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
        aria-label="写作素材"
        className="animate-modal-in relative flex h-[min(78vh,720px)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
      >
        <div className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3">
          <span className="text-sm font-semibold text-ink">素材</span>
          <Badge variant="brand" size="sm">
            插入规范 AXS
          </Badge>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索背景 / 音乐 / 环境 / 音效…"
            className="ml-auto w-52 rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none placeholder:text-ink-faint"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭写作素材"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-panel hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-border/60 px-4 py-2">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`rounded-full px-2.5 py-1 text-xs ${
                tab === item.key
                  ? "bg-brand text-on-brand"
                  : "bg-canvas text-ink-muted hover:bg-panel"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <div className="mb-3">
            <p className="mb-1.5 text-2xs font-medium uppercase tracking-wider text-ink-faint">
              成套场景
            </p>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => insert(preset.lines)}
                  className="rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-left hover:border-brand/40"
                >
                  <span className="block text-xs text-ink">{preset.name}</span>
                  <span className="block text-2xs text-ink-faint">{preset.hint}</span>
                </button>
              ))}
            </div>
          </div>

          {items.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-muted">没有匹配素材</p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {items.map((asset) => {
                const line = assetInsertLine(asset);
                if (!line) return null;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => insert(`${line}\n`)}
                    className="flex items-center gap-2.5 rounded-lg border border-border bg-canvas/50 p-2 text-left hover:border-brand/40"
                  >
                    <span
                      className={`flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md ${
                        asset.previewTone === "dark" ? "bg-ink" : "bg-panel"
                      }`}
                    >
                      {asset.preview ? (
                        <img
                          src={getImageUrl(asset.preview) || ""}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : tab === "bg" ? (
                        <ImageIcon className="h-4 w-4 text-ink-faint" />
                      ) : tab === "bgm" ? (
                        <Music2 className="h-4 w-4 text-ink-faint" />
                      ) : (
                        <Volume2 className="h-4 w-4 text-ink-faint" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-medium text-ink">
                        {asset.name}
                      </span>
                      <span className="block truncate text-2xs text-ink-faint">
                        {asset.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
