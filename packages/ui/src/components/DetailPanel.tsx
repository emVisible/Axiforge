import { type ReactNode } from "react";

import Button from "./Button";
import { Card } from "./Card";

interface DetailPanelProps {
  title: string;
  description?: string;
  leading?: ReactNode;
  badges?: ReactNode;
  actions?: ReactNode;
  onEdit?: () => void;
  editLabel?: string;
  children: ReactNode;
}

export function DetailPanel({
  title,
  description,
  leading,
  badges,
  actions,
  onEdit,
  editLabel = "编辑",
  children,
}: DetailPanelProps) {
  return (
    <Card padding="lg">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          {leading}
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold text-ink">{title}</h1>
            {badges && <div className="mt-2 flex flex-wrap gap-1.5">{badges}</div>}
            {description && (
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {description}
              </p>
            )}
          </div>
        </div>
        {(actions || onEdit) && (
          <div className="flex shrink-0 items-center gap-2">
            {actions}
            {onEdit && (
              <Button variant="ghost" size="sm" onClick={onEdit}>
                {editLabel}
              </Button>
            )}
          </div>
        )}
      </div>
      {children}
    </Card>
  );
}

export function DetailEditPanel({ children }: { children: ReactNode }) {
  return (
    <Card padding="lg" className="space-y-4">
      {children}
    </Card>
  );
}
