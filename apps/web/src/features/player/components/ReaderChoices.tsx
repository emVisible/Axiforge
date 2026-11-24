interface ReaderChoice {
  index: number;
  label: string;
  disabled: boolean;
}

/** 阅读层选项：数字键提示 + 大点击区域，和对话框同一套玻璃层。 */
export default function ReaderChoices({
  choices,
  onChoose,
}: {
  choices: readonly ReaderChoice[];
  onChoose: (index: number) => void;
}) {
  return (
    <div
      className="relative z-40 mx-auto w-full max-w-lg px-4 animate-fade-in sm:px-6"
      style={{ marginBottom: "max(2.5rem, env(safe-area-inset-bottom))" }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="mb-2 flex items-center justify-between px-1 text-3xs text-white/50">
        <span className="tracking-wider">选择</span>
        <span className="hidden sm:inline">按 1–9 选择</span>
      </div>
      <div className="space-y-2">
        {choices.length === 0 ? (
          <p className="text-center text-sm text-white/50">分支无选项</p>
        ) : (
          choices.map((choice) => (
            <button
              key={choice.index}
              onClick={() => onChoose(choice.index)}
              disabled={choice.disabled}
              className={`group flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-[background-color,border-color,transform] duration-200 ${
                choice.disabled
                  ? "cursor-not-allowed border-white/5 bg-white/[0.02] text-white/60 opacity-40"
                  : "border-white/10 bg-black/55 text-white/75 backdrop-blur-md hover:-translate-y-0.5 hover:border-white/20 hover:bg-black/70 hover:text-white"
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-2xs ${
                  choice.disabled
                    ? "bg-white/5 text-white/60"
                    : "bg-white/10 text-white/50 group-hover:bg-brand/30 group-hover:text-white"
                }`}
              >
                {choice.index + 1}
              </span>
              <span className="text-sm leading-relaxed">{choice.label}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}