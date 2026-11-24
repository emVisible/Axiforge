/** 官方内容与个人仓库之间的唯一分隔：不另起卡片样式，只加一条说明线。 */
export default function OfficialDivider({ hint }: { hint?: string }) {
  return (
    <div
      role="separator"
      className="col-span-full flex flex-wrap items-center gap-3 pt-2 text-2xs text-ink-muted"
    >
      <span className="font-medium uppercase tracking-wider text-ink-muted/80">
        我的内容
      </span>
      <span className="h-px min-w-8 flex-1 bg-border" />
      {hint && <span>{hint}</span>}
    </div>
  );
}
