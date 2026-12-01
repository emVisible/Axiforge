import type { ReactNode } from "react";

export const FIELD =
  "w-full rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent/50";
export const LABEL = "mb-1 block text-3xs text-ink-muted";

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2 border-t border-border/60 px-4 py-3 first:border-t-0">
      <h3 className="text-3xs font-medium uppercase tracking-wider text-ink-muted">{title}</h3>
      {children}
    </section>
  );
}

export function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-2xs text-ink hover:bg-ink/[0.03]">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="accent-[#e8c07a]"
      />
      <span className="truncate">{label}</span>
    </label>
  );
}
