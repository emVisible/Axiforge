import { useState } from "react";
import type { Instruction } from "@axiforge/core";

/**
 * 把 `@map open/close` 的演出指令接进阅读器的覆盖层；goto/unlock 已由引擎写入 map 状态。
 *
 * `onDirectives` 是同一帧指令的附加消费者（目前是 V2 世界的揭示器）：地图相关副作用
 * 集中在这里触发，播放器的**开场/续玩/推进**三条入口才不会各漏一处——2026-12-14 之前
 * 开场第一拍的 `@map open` 就是这么被静默跳过的。
 */
export function usePlayerMap(
  setOverlay: (next: "map" | null) => void,
  onDirectives?: (directives: readonly Instruction[]) => void,
) {
  const [mapPageId, setMapPageId] = useState<string | null>(null);

  const syncMapDirectives = (directives: readonly Instruction[]) => {
    onDirectives?.(directives);
    for (const directive of directives) {
      if (directive.op !== "map") continue;
      if (directive.action === "open") {
        setMapPageId(directive.target ?? null);
        setOverlay("map");
      } else if (directive.action === "close") {
        setOverlay(null);
      }
    }
  };

  const openMap = () => {
    setMapPageId(null);
    setOverlay("map");
  };

  return { mapPageId, syncMapDirectives, openMap };
}
