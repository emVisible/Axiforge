import { useState } from "react";
import type { Instruction } from "@axiforge/core";

/** 把 `@map open/close` 的演出指令接进阅读器的覆盖层；goto/unlock 已由引擎写入 map 状态。 */
export function usePlayerMap(setOverlay: (next: "map" | null) => void) {
  const [mapPageId, setMapPageId] = useState<string | null>(null);

  const syncMapDirectives = (directives: readonly Instruction[]) => {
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
