import { Globe2 } from "lucide-react";

export default function WorldLibraryNotice({ className = "" }: { className?: string }) {
  return (
    <div
      role="status"
      className={`rounded-xl border border-border bg-panel px-5 py-6 ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-muted text-brand">
          <Globe2 className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div>
          <p className="text-sm font-medium text-ink">世界库需要桌面本地库</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            世界是顶层容器，数据只存在本地；浏览器预览暂不提供世界库。
          </p>
        </div>
      </div>
    </div>
  );
}