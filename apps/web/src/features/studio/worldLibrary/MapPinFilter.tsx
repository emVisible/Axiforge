import type { WorldPinV2 } from "@axiforge/core";

import { Button } from "@/shared/components/ui";

export type PinVisibilityFilter = "all" | "reader" | "secret";

const OPTIONS: ReadonlyArray<{
  readonly value: PinVisibilityFilter;
  readonly label: string;
  readonly title: string;
}> = [
  { value: "all", label: "全部", title: "显示所有地点" },
  { value: "reader", label: "读者", title: "只看读者可见的地点" },
  { value: "secret", label: "秘密", title: "只看秘密地点" },
];

/** 过滤工厂：只画通过可见性筛选的地点；「全部」时返回 undefined（不过滤）。 */
export function pinFilterFor(
  value: PinVisibilityFilter,
): ((pin: WorldPinV2) => boolean) | undefined {
  return value === "all" ? undefined : (pin) => pin.visibility === value;
}

/**
 * 地点可见性过滤（作者端）：只影响画布上画哪些点，不改数据、不改世界文档。
 * 写秘密线时用它把读者可见的那些先收起来，免得两条线在图上混着看。
 */
export default function MapPinFilter({
  value,
  onChange,
}: {
  value: PinVisibilityFilter;
  onChange: (value: PinVisibilityFilter) => void;
}) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label="地点过滤">
      {OPTIONS.map((option) => (
        <Button
          key={option.value}
          size="toolbar"
          variant={value === option.value ? "primary" : "ghost"}
          aria-label={option.title}
          title={option.title}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}
