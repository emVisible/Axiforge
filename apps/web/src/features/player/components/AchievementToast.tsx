import { Sparkles } from "lucide-react";

export default function AchievementToast({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="pointer-events-none fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 animate-fade-in">
      <div className="flex items-center gap-3 rounded-2xl border border-amber-400/30 bg-black/80 px-5 py-3 shadow-lg backdrop-blur-md">
        <Sparkles className="h-5 w-5 text-amber-300" />
        <div>
          <p className="text-sm font-medium text-white">成就解锁</p>
          <p className="text-xs text-white/70">{description || title}</p>
        </div>
      </div>
    </div>
  );
}
