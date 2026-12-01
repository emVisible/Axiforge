import { type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { Trash2 } from "lucide-react";

import { cardTheme, type SurfaceTheme } from "./cardTheme";
import { cn } from "./formStyles";
import { useResolvedSurfaceTheme } from "../hooks/useSurfaceTheme";

interface SuperCardProps {
  /** 给 to 走链接；给 onClick 走按钮语义；都不给是静态卡 */
  to?: string;
  onClick?: () => void;
  theme?: SurfaceTheme;
  density?: "default" | "compact";
  title: string;
  subtitle?: string;
  description?: string;
  /** 顶部媒体区：图片/插画/渐变。有 cover 时卡片变为封面卡 */
  cover?: ReactNode;
  /** 封面比例：wide 固定高度；video 走 16:9；portrait 走 2:3，用于角色立绘 */
  coverAspect?: "wide" | "video" | "portrait";
  /** 行内媒体：头像/图标 */
  leading?: ReactNode;
  badges?: ReactNode;
  meta?: ReactNode;
  /** 封面右上角的悬浮菜单 */
  menu?: ReactNode;
  footer?: ReactNode;
  onDelete?: () => void;
  deleteLabel?: string;
  className?: string;
}

/** 统一图标底座：场景/道具/工程卡的行内媒体。 */
export function CardIcon({
  children,
  theme,
  className = "",
}: {
  children: ReactNode;
  theme?: SurfaceTheme;
  className?: string;
}) {
  const resolvedTheme = useResolvedSurfaceTheme(theme);
  const t = cardTheme[resolvedTheme];
  return (
    <div
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
        t.iconBox,
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * 列表与详情共用的超级卡。
 *
 * 一个卡片只描述数据：封面 / 头像 / 标题 / 描述 / 标签 / 元信息 / 按钮。
 * 链接、按钮、删除的可点击性由 to / onClick / onDelete 决定，样式与动效只在这里定义。
 */
export default function SuperCard({
  to,
  onClick,
  theme,
  density = "default",
  title,
  subtitle,
  description,
  cover,
  coverAspect = "wide",
  leading,
  badges,
  meta,
  menu,
  footer,
  onDelete,
  deleteLabel = "删除",
  className = "",
}: SuperCardProps) {
  const resolvedTheme = useResolvedSurfaceTheme(theme);
  const t = cardTheme[resolvedTheme];
  const compact = density === "compact";
  const interactive = Boolean(to || onClick);

  const handleDelete = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onDelete?.();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!onClick) return;
    // 卡片里可能嵌按钮/菜单：键盘事件从子控件冒上来时不要替它们再开一次
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  };

  const deleteButton = onDelete && (
    <button
      type="button"
      onClick={handleDelete}
      className={cn(
        "flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
        t.deleteBtn,
      )}
      aria-label={deleteLabel}
    >
      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
    </button>
  );

  const titleRow = (
    <div className="flex min-w-0 flex-1 items-start gap-3">
      {leading}
      <div className="min-w-0 flex-1">
        <h3 className={cn("truncate text-sm font-semibold transition-colors", t.title)}>
          {title}
        </h3>
        {subtitle && (
          <p className={cn("mt-0.5 truncate text-xs", t.subtitle)}>{subtitle}</p>
        )}
      </div>
    </div>
  );

  const body = (
    <>
      {cover && (
        <div
          className={cn(
            "relative overflow-hidden",
            coverAspect === "portrait"
              ? "aspect-[2/3]"
              : coverAspect === "video"
                ? "aspect-video"
                : compact
                  ? "h-32"
                  : "h-36",
            t.cover,
          )}
        >
          <div className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]">
            {cover}
          </div>
          <div className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-200 group-hover:bg-black/15" />
          {menu && <div className="absolute right-2 top-2 z-10">{menu}</div>}
        </div>
      )}

      <div
        className={cn(
          "flex flex-1 flex-col",
          cover ? (compact ? "p-3" : "p-4") : compact ? "p-4" : "p-5",
        )}
      >
        <div className="mb-1 flex items-start justify-between gap-3">
          {cover ? (
            <div className="min-w-0 flex-1">
              <h3 className={cn("truncate text-sm font-semibold", t.title)}>{title}</h3>
              {subtitle && (
                <p className={cn("mt-0.5 truncate text-xs", t.subtitle)}>{subtitle}</p>
              )}
            </div>
          ) : (
            titleRow
          )}
          {!cover && deleteButton}
        </div>

        {description && (
          <p
            className={cn(
              "line-clamp-2 text-xs leading-relaxed",
              cover ? "mb-2" : "mb-3",
              t.description,
            )}
          >
            {description}
          </p>
        )}

        {(badges || meta || (cover && onDelete) || footer) && (
          <div className="mt-auto">
            {(badges || meta || (cover && onDelete)) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {badges}
                {meta && <span className={cn("ml-auto text-3xs", t.meta)}>{meta}</span>}
                {cover && deleteButton}
              </div>
            )}
            {footer && <div className={cn(Boolean(badges || meta) && "pt-3")}>{footer}</div>}
          </div>
        )}
      </div>
    </>
  );

  const shellClass = cn(
    "group relative flex flex-col overflow-hidden border text-left transition-[border-color,box-shadow,transform] duration-200",
    compact ? "rounded-xl" : "rounded-2xl",
    t.surface,
    interactive &&
      "cursor-pointer hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
    className,
  );

  if (to) {
    return (
      <Link to={to} className={shellClass}>
        {body}
      </Link>
    );
  }

  if (onClick) {
    return (
      <article
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={handleKeyDown}
        className={shellClass}
      >
        {body}
      </article>
    );
  }

  return <div className={shellClass}>{body}</div>;
}
