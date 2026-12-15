import { useEffect, useRef } from "react";
import { getStorageProvider } from "@/shared/storage";
import {
  createWorldRevealTracker,
  type WorldRevealTracker,
} from "../lib/worldReveal";

/**
 * 把世界揭示器挂到当前作品的绑定世界上。
 *
 * 创建是异步的（要读绑定与世界），允许在第一帧之后就绪：`handle` 只处理它拿到之后的指令，
 * 早期几拍的 `@map` 不会补记——这是可接受的取舍（读者进度不是存档，晚点亮一格不影响剧情）。
 */
export function useWorldReveal(projectId: string | undefined) {
  const trackerRef = useRef<WorldRevealTracker | null>(null);

  useEffect(() => {
    if (!projectId) return;
    let alive = true;
    void getStorageProvider()
      .then((provider) =>
        createWorldRevealTracker(provider, projectId, (message) =>
          console.warn("AXIFORGE-MAP-REVEAL", message),
        ),
      )
      .then((tracker) => {
        if (alive) trackerRef.current = tracker;
      })
      .catch(() => {
        // 世界读不到不该拦住播放：这条通路是附加的，地图页自己会给出缺席说明
      });
    return () => {
      alive = false;
      trackerRef.current = null;
    };
  }, [projectId]);

  return trackerRef;
}
