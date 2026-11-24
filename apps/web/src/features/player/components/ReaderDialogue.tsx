import { type ReactNode } from "react";
import {
  ChevronDown,
  FastForward,
  Pause,
  Play,
  Save,
  ScrollText,
} from "lucide-react";

import { expressionLabel } from "@/shared/lib/expressions";

interface ReaderDialogueProps {
  speaker: string;
  expression?: string | null;
  children: ReactNode;
  isTyping: boolean;
  textComplete: boolean;
  autoMode: boolean;
  skipMode: boolean;
  onAdvance: () => void;
  onToggleAuto: () => void;
  onToggleSkip: () => void;
  onOpenBacklog: () => void;
  onOpenSave: () => void;
}

function ReaderControl({
  label,
  active = false,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`flex items-center gap-1 rounded-lg px-1.5 py-1 text-3xs transition-colors ${
        active
          ? "bg-brand/25 text-white"
          : "text-white/60 hover:bg-white/10 hover:text-white/80"
      }`}
    >
      {children}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

/** 玩家阅读层的对话框：姓名牌 + 正文 + 继续提示 + 阅读控制。 */
export default function ReaderDialogue({
  speaker,
  expression,
  children,
  isTyping,
  textComplete,
  autoMode,
  skipMode,
  onAdvance,
  onToggleAuto,
  onToggleSkip,
  onOpenBacklog,
  onOpenSave,
}: ReaderDialogueProps) {
  return (
    <div
      className="relative z-40 mx-auto w-full max-w-[min(56rem,calc(100vw-2rem))] px-4 sm:px-6"
      style={{ marginBottom: "max(2.5rem, env(safe-area-inset-bottom))" }}
      onClick={(e) => {
        e.stopPropagation();
        onAdvance();
      }}
    >
      <div className="relative rounded-2xl border border-white/10 bg-gradient-to-b from-black/80 to-black/65 p-5 pt-7 shadow-2xl backdrop-blur-xl">
        <div className="absolute -top-3 left-5 flex items-center gap-2 rounded-full border border-white/10 bg-black/90 px-3 py-1 shadow-lg">
          <span className="text-sm font-medium tracking-wider text-white/90">
            {speaker}
          </span>
          {expression && (
            <span className="rounded bg-white/5 px-1.5 py-0.5 text-3xs text-white/60">
              {expressionLabel(expression)}
            </span>
          )}
        </div>

        <p className="min-h-[4.5em] text-base leading-8 text-white/85 sm:text-lg sm:leading-9">
          {children}
          {isTyping && (
            <span className="ml-0.5 inline-block h-5 w-0.5 animate-pulse bg-white/40 align-middle" />
          )}
        </p>

        <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-2.5">
          <span className="flex items-center gap-1.5 text-3xs text-white/50">
            {textComplete ? (
              <>
                <ChevronDown className="h-3.5 w-3.5 animate-bounce" strokeWidth={2} />
                点击或空格继续
              </>
            ) : (
              "点击可立即显示全文"
            )}
          </span>

          <div className="flex items-center gap-0.5">
            <ReaderControl label="回顾" onClick={onOpenBacklog}>
              <ScrollText className="h-3.5 w-3.5" strokeWidth={1.75} />
            </ReaderControl>
            <ReaderControl label="自动" active={autoMode} onClick={onToggleAuto}>
              {autoMode ? (
                <Pause className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <Play className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </ReaderControl>
            <ReaderControl label="跳过" active={skipMode} onClick={onToggleSkip}>
              <FastForward className="h-3.5 w-3.5" strokeWidth={1.75} />
            </ReaderControl>
            <ReaderControl label="存档" onClick={onOpenSave}>
              <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
            </ReaderControl>
          </div>
        </div>
      </div>
    </div>
  );
}