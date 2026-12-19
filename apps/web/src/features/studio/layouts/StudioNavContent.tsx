import {
  BookOpen,
  Boxes,
  Globe2,
  LayoutDashboard,
  MapPin,
  Music2,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  Settings,
  Users,
} from "lucide-react";

import {
  SidebarNav,
  SidebarNavGroup,
  SidebarNavLink,
  type SidebarNavItem,
} from "@/shared/components/ui";
import { useState } from "react";
import { routes } from "@/shared/lib/routes";
import { isLocalOnlyDeployment } from "@/shared/lib/deployment";
import { cn } from "@/shared/components/ui";
import { useStudioChrome } from "@/features/studio/layouts/StudioChromeContext";
import StudioSettingsDialog from "@/features/studio/components/StudioSettingsDialog";

/** Cursor-style flat groups; all primary labels are two characters. */
const OVERVIEW_ITEM: SidebarNavItem = {
  key: "dashboard",
  label: "概览",
  href: routes.dashboard,
  icon: LayoutDashboard,
  end: true,
};

const CREATION_ITEMS: SidebarNavItem[] = [
  { key: "worlds", label: "世界", href: routes.worlds, icon: Globe2 },
  { key: "projects", label: "剧本", href: routes.projects, icon: ScrollText },
  { key: "items", label: "道具", href: routes.items, icon: Package },
  { key: "scenes", label: "场景", href: routes.scenes, icon: MapPin },
  { key: "characters", label: "角色", href: routes.characters.mine, icon: Users },
  { key: "audio", label: "声音", href: routes.audio, icon: Music2 },
];

interface StudioNavContentProps {
  className?: string;
  rail?: boolean;
}

export default function StudioNavContent({
  className = "",
  rail = false,
}: StudioNavContentProps) {
  // 概览是云端创作者数据面板：桌面离线态没有后端，入口直接不给（而非点进去报错）
  const localOnly = isLocalOnlyDeployment();
  const { toggleSidebarRail } = useStudioChrome();
  // 设置入口收在侧栏左下角：沉浸工作区没有全局 header，设置不该无处可寻
  const [settingsOpen, setSettingsOpen] = useState(false);

  if (rail) {
    const items = localOnly ? CREATION_ITEMS : [OVERVIEW_ITEM, ...CREATION_ITEMS];
    /*
     * 沉浸工作区里全局 header 不在了，它原本承载的「离开工作台」入口收到这一列底部：
     * 文档是本地内容（不依赖后端），放这里不引入云端依赖。
     */
    return (
      <>
      <nav
        className={cn("flex h-full flex-col items-center gap-0.5 py-2", className)}
        aria-label="侧栏导航（精简）"
      >
        <div className="flex flex-col items-center gap-0.5">
          {items.map((item) => (
            <SidebarNavLink key={item.key} item={item} iconOnly title={item.label} />
          ))}
        </div>
        <div className="mt-auto flex flex-col items-center gap-0.5 pb-1">
          <SidebarNavLink
            item={{ key: "docs", label: "文档", href: routes.docs, icon: BookOpen }}
            iconOnly
            title="文档与语法"
          />
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title="工作室设置"
            aria-label="工作室设置"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-panel hover:text-ink"
          >
            <Settings className="h-4 w-4" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={toggleSidebarRail}
            title="展开侧栏"
            aria-label="展开侧栏"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-panel hover:text-ink"
          >
            <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </nav>
      <StudioSettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      </>
    );
  }

  return (
    <>
    <SidebarNav className={cn("gap-5", className)}>
      {!localOnly && (
        <SidebarNavGroup label="工作室">
          <SidebarNavLink item={OVERVIEW_ITEM} />
        </SidebarNavGroup>
      )}
      <SidebarNavGroup label="创作">
        {CREATION_ITEMS.map((item) => (
          <SidebarNavLink key={item.key} item={item} />
        ))}
      </SidebarNavGroup>
      <SidebarNavGroup label="更多">
        <SidebarNavLink
          item={{ key: "fragments", label: "分片", href: routes.fragmentSandbox, icon: Boxes }}
        />
        <SidebarNavLink
          item={{ key: "docs", label: "文档", href: routes.docs, icon: BookOpen }}
        />
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label="工作室设置"
          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-ink-muted transition-colors hover:bg-panel hover:text-ink"
        >
          <Settings className="h-4 w-4" strokeWidth={1.75} />
          设置
        </button>
        <button
          type="button"
          onClick={toggleSidebarRail}
          className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-ink-muted transition-colors hover:bg-panel hover:text-ink"
        >
          <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
          收起侧栏
        </button>
      </SidebarNavGroup>
    </SidebarNav>
    <StudioSettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}
