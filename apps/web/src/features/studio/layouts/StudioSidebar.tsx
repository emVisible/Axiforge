import StudioNavContent from "@/features/studio/layouts/StudioNavContent";
import { cn } from "@/shared/components/ui";

interface StudioSidebarProps {
  rail?: boolean;
}

export default function StudioSidebar({ rail = false }: StudioSidebarProps) {
  return (
    <aside
      className={cn(
        "hidden shrink-0 border-r border-border bg-surface/80 transition-[width] duration-200 md:block",
        rail ? "h-full w-12" : "w-56",
      )}
    >
      <StudioNavContent
        rail={rail}
        className={cn(
          // 沉浸态没有全局 header，rail 从头贴到底；非沉浸态仍让开 3.5rem 的 header。
          rail
            ? "h-full px-1 py-2"
            : "sticky top-14 max-h-[calc(100vh-3.5rem)] overflow-y-auto py-3",
        )}
      />
    </aside>
  );
}
