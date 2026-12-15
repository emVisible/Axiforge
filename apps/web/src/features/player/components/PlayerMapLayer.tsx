import type { RuntimeState, StoryPackage } from "@axiforge/core";
import { usePlayerWorldMap } from "../hooks/usePlayerWorldMap";
import PlayerMapOverlay from "./PlayerMapOverlay";
import PlayerWorldMapPanel from "./PlayerWorldMapPanel";

/**
 * 打开哪一个地图面板：
 * 绑定了 V2 世界的工程走新面板（世界容器 + 读者发现状态）；否则退回项目级 `WorldDocument`
 * 那张旧面板。两套并存是迁移期的刻意选择——旧工程没有世界容器，硬迁会把它的地图弄丢。
 *
 * **读库期间什么都不画**：`usePlayerWorldMap` 要异步读绑定世界，首帧 `world` 为 null；
 * 这时若先渲染旧面板，绑定过世界的工程每次开地图都会闪一下旧界面再换掉。
 */
export default function PlayerMapLayer({
  open,
  pkg,
  rtState,
  focusPageId,
  projectId,
  onClose,
}: {
  open: boolean;
  pkg: StoryPackage | null;
  rtState: RuntimeState | null;
  focusPageId: string | null;
  projectId?: string;
  onClose: () => void;
}) {
  const { world, readerState, resolved } = usePlayerWorldMap(projectId, open);
  if (!open || !pkg) return null;
  if (!resolved) return null;

  if (world && readerState) {
    return (
      <PlayerWorldMapPanel
        world={world}
        readerState={readerState}
        focusMapId={focusPageId}
        onClose={onClose}
      />
    );
  }

  return (
    <PlayerMapOverlay
      world={pkg.world ?? null}
      mapState={rtState?.map}
      characters={pkg.characters}
      scenes={pkg.scenes}
      focusPageId={focusPageId}
      onClose={onClose}
    />
  );
}
