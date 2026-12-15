import { useEffect, useState } from "react";
import type { WorldDocumentV2, WorldReaderState } from "@axiforge/core";
import { emptyWorldReaderState } from "@axiforge/core";
import { getStorageProvider } from "@/shared/storage";
import { onWorldReveal } from "../lib/worldReveal";

/**
 * 阅读器的世界地图数据：项目绑定的 V2 世界 + 这台机器上的读者发现状态。
 *
 * 只在覆盖层打开时读（`open`）：世界文档可能很大，不该为了一次没打开的地图常驻内存。
 * 每次打开都重读一次 readerState——`@map goto` 刚点亮的点要能立刻看见。
 */
export function usePlayerWorldMap(projectId: string | undefined, open: boolean) {
  const [world, setWorld] = useState<WorldDocumentV2 | null>(null);
  const [readerState, setReaderState] = useState<WorldReaderState | null>(null);
  /** 读库这一趟跑完没有：没跑完时调用方不该先画旧面板（会闪一下再换掉） */
  const [resolved, setResolved] = useState(false);

  useEffect(() => {
    if (!open) {
      setResolved(false);
      return;
    }
    if (!projectId) {
      setResolved(true);
      return;
    }
    let alive = true;
    void (async () => {
      const provider = await getStorageProvider();
      const library = provider.worldLibrary;
      if (!library) return;
      const binding = await library.bindingForProject(projectId);
      if (!binding.ok) return;
      const loaded = await library.load(binding.data.worldId);
      if (!loaded.ok) return;
      const state = await library.loadReaderState(binding.data.worldId);
      if (!alive) return;
      setWorld(loaded.data);
      setReaderState(
        state.ok ? state.data : emptyWorldReaderState(binding.data.worldId),
      );
    })()
      .catch(() => {
        // 世界里读不出来时退回旧的项目级地图面板：这条通路是附加的，不能拦住播放
      })
      .finally(() => {
        if (alive) setResolved(true);
      });
    return () => {
      alive = false;
    };
  }, [open, projectId]);

  /*
   * 面板开着时也要跟着点亮：订阅揭示通知，只重读**读层**（不重读世界文档）。
   * 否则玩家一边看地图一边推进剧情，新地点要关掉面板再打开才出现。
   */
  useEffect(() => {
    if (!world) return;
    const worldId = world.id;
    let alive = true;
    const off = onWorldReveal((id) => {
      if (id !== worldId) return;
      void (async () => {
        const provider = await getStorageProvider();
        const library = provider.worldLibrary;
        if (!library) return;
        const state = await library.loadReaderState(worldId);
        if (alive && state.ok) setReaderState(state.data);
      })().catch(() => {
        // 刷新失败保留上一份读层：地图不该因为一次读失败变空
      });
    });
    return () => {
      alive = false;
      off();
    };
  }, [world]);

  return { world, readerState, resolved };
}
