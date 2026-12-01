import { type HTMLAttributes, type ReactNode } from "react";

import { cardTheme, type SurfaceTheme } from "./cardTheme";
import { cn } from "./formStyles";
import { useResolvedSurfaceTheme } from "../hooks/useSurfaceTheme";

type CardVariant = "default" | "interactive" | "muted";

interface CardBaseProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  theme?: SurfaceTheme;
  padding?: "none" | "sm" | "md" | "lg";
  children: ReactNode;
}

const paddingClasses = {
  none: "",
  sm: "p-4",
  md: "p-5",
  lg: "p-6",
};

function cardVariantClasses(
  variant: CardVariant,
  theme: SurfaceTheme,
): string {
  const t = cardTheme[theme];
  if (variant === "muted") return t.muted;
  if (variant === "interactive") return cn("transition-[border-color,box-shadow,background-color,transform] duration-200", t.surface);
  return t.surfaceStatic;
}

export function Card({
  variant = "default",
  theme,
  padding = "md",
  className = "",
  children,
  ...props
}: CardBaseProps) {
  const resolvedTheme = useResolvedSurfaceTheme(theme);

  return (
    <div
      className={cn(
        "rounded-2xl border",
        cardVariantClasses(variant, resolvedTheme),
        paddingClasses[padding],
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardGrid({
  children,
  className = "",
  stagger = false,
  density = "default",
}: {
  children: ReactNode;
  className?: string;
  stagger?: boolean;
  density?: "default" | "compact" | "portrait" | "feature";
}) {
  return (
    <div
      className={cn(
        density === "portrait"
          ? "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
          : density === "compact"
            ? "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            : density === "feature"
              ? "grid grid-cols-1 gap-4 sm:grid-cols-2"
              : "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3",
        stagger && "stagger-grid",
        className,
      )}
    >
      {children}
    </div>
  );
}
