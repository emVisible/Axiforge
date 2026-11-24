import { useState } from "react";
import {
  AlignLeft,
  GitBranch,
  Library,
  MessageSquare,
  Play,
  Timer,
  UserRound,
} from "lucide-react";
import AssetLibraryDialog from "@/features/studio/components/AssetLibraryDialog";
import type { CatalogAsset } from "@/shared/storage/assetCatalog";

export type QuickInsertKind = "say" | "narration" | "choice" | "show" | "wait";

interface CutInsertBarProps {
  canInsertShow: boolean;
  onInsert: (kind: QuickInsertKind) => void;
  onPreviewBeat: () => void;
  onInsertCatalogAsset: (asset: CatalogAsset) => void;
}

const ITEMS: {
  kind: QuickInsertKind;
  label: string;
  title: string;
  icon: typeof MessageSquare;
}[] = [
  { kind: "say", label: "对白", title: "在选中片段之后插入一句对白", icon: MessageSquare },
  { kind: "narration", label: "旁白", title: "插入一段旁白", icon: AlignLeft },
  { kind: "choice", label: "选项", title: "插入一组两个选项", icon: GitBranch },
  { kind: "show", label: "立绘", title: "让第一位角色进场（可再改表情）", icon: UserRound },
  { kind: "wait", label: "停顿", title: "插入 500ms 停顿", icon: Timer },
];

/** 剪辑台顶部的快速插入条：选中一条之后即可继续往下写，不必先开检查器。 */
export default function CutInsertBar({
  canInsertShow,
  onInsert,
  onPreviewBeat,
  onInsertCatalogAsset,
}: CutInsertBarProps) {
  const [assetOpen, setAssetOpen] = useState(false);
  return (
    <div className="flex h-10 shrink-0 items-center gap-2 border-b border-border bg-surface px-3">
      <span className="text-3xs font-medium uppercase tracking-wider text-ink-faint">
        插入
      </span>
      <div className="flex items-center gap-0.5">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const disabled = item.kind === "show" && !canInsertShow;
          return (
            <button
              key={item.kind}
              type="button"
              title={disabled ? "先在素材库绑定角色，才能插入立绘" : item.title}
              disabled={disabled}
              onClick={() => onInsert(item.kind)}
              className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-2xs text-ink-muted transition-colors hover:bg-panel hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
              {item.label}
            </button>
          );
        })}
      </div>
      <span className="ml-1 hidden text-3xs text-ink-faint sm:inline">
        选中片段后插入到它后面 · <kbd className="font-mono">Space</kbd> 播放/暂停
      </span>
      <button
        type="button"
        onClick={() => setAssetOpen(true)}
        className="ml-auto flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-2xs text-ink-muted transition-colors hover:border-brand/40 hover:text-brand"
      >
        <Library className="h-3 w-3" strokeWidth={1.75} />
        素材库
      </button>
      <button
        type="button"
        onClick={onPreviewBeat}
        className="flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-2xs text-ink-muted transition-colors hover:border-brand/40 hover:text-brand"
      >
        <Play className="h-3 w-3" fill="currentColor" />
        试玩此拍
      </button>

      <AssetLibraryDialog
        open={assetOpen}
        onClose={() => setAssetOpen(false)}
        rolesCount={canInsertShow ? 1 : 0}
        onInsert={(asset) => {
          onInsertCatalogAsset(asset);
          setAssetOpen(false);
        }}
      />
    </div>
  );
}