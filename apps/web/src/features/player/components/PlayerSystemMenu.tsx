import {
  BookOpen,
  Clock,
  GitBranch,
  HeartHandshake,
  Image as ImageIcon,
  Map,
  Save,
  ScrollText,
  Settings,
} from "lucide-react";

export type PlayerMenuOverlay =
  | "load"
  | "save"
  | "settings"
  | "backlog"
  | "gallery"
  | "codex"
  | "relation"
  | "map"
  | "route"
  | "timeline";

export default function PlayerSystemMenu({
  onOpen,
  onClose,
}: {
  onOpen: (overlay: PlayerMenuOverlay) => void;
  onClose: () => void;
}) {
  return (
    <div
      className="absolute inset-0 z-50 flex animate-fade-in items-center justify-center bg-black/80 backdrop-blur-sm"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="grid w-full max-w-sm grid-cols-2 gap-3 p-8">
        {(
          [
            ["load", "读档", Save],
            ["save", "存档", Save],
            ["settings", "设置", Settings],
            ["backlog", "回顾", ScrollText],
            ["gallery", "鉴赏", ImageIcon],
            ["codex", "档案", BookOpen],
            ["relation", "关系", HeartHandshake],
            ["map", "地图", Map],
            ["route", "回想", GitBranch],
            ["timeline", "时间线", Clock],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => onOpen(key)}
            className="flex flex-col items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] py-5 text-sm text-white/60 hover:bg-white/[0.06] hover:text-white/80"
          >
            <Icon className="h-5 w-5" strokeWidth={1.5} />
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={onClose}
          className="col-span-2 rounded-xl py-2 text-xs text-white/50 hover:text-white/70"
        >
          关闭 (Esc)
        </button>
      </div>
    </div>
  );
}
