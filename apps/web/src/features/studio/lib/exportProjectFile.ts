import type { StorageProvider } from "@axiforge/editor-core";
import { classifyAssetRef } from "@axiforge/editor-core";
import type { WorldDocumentV2 } from "@axiforge/core";
import {
  exportProjectAsAxsp,
  loadBoundWorldSnapshot,
  saveBinaryFile,
} from "@/shared/storage";

/**
 * 世界快照里自己引用的素材：地图底图、透镜图层图、pin 图标。
 * 工程侧的 `collectAssetRefs` 看不到它们——只装 JSON 不装图，导入到另一台机器就是一张空画布。
 */
function worldAssetRefs(world: WorldDocumentV2): string[] {
  const refs = new Set<string>();
  const add = (value: string | null | undefined) => {
    if (value && classifyAssetRef(value) === "local") refs.add(value);
  };
  for (const map of world.maps) {
    add(map.image);
    for (const lens of map.lenses) {
      for (const layer of lens.layers) add(layer.image);
    }
    for (const pin of map.pins) add(pin.icon ?? null);
  }
  for (const entity of world.entities) add(entity.icon ?? null);
  return [...refs];
}

/**
 * 导出 `.axsp`：工程 + 表演员表 + 素材 + **绑定世界的快照**（ADR-032 §2 第 4 条）。
 *
 * 世界读失败不阻断导出——工程本体仍然可交付——但要把「世界没带上」写进同一条提示，
 * 否则作者会以为地图跟着走了。外提的理由与 `saveNarrative` 同：这是保存域里
 * 唯一不依赖 React 状态的一段，留在 hook 里会顶穿 G1 行数棘轮。
 */
export async function exportProjectFile(
  provider: StorageProvider,
  projectId: string,
  title: string,
  notify: (message: string, type?: "success" | "error") => void,
): Promise<void> {
  const snapshot = await loadBoundWorldSnapshot(provider, projectId);

  const extraAssets: Record<string, Uint8Array> = {};
  let missing = 0;
  if (snapshot.ok && snapshot.world) {
    for (const ref of worldAssetRefs(snapshot.world.world)) {
      const read = await provider.readAsset(ref);
      if (read.ok) extraAssets[ref] = read.data;
      else missing += 1;
    }
  }

  const res = await exportProjectAsAxsp(
    provider,
    projectId,
    snapshot.ok && snapshot.world
      ? { world: snapshot.world, extraAssets }
      : undefined,
  );
  if (!res.ok) {
    notify(`导出失败：${res.error.code}`, "error");
    return;
  }
  const saved = await saveBinaryFile(`${title || "工程"}.axsp`, res.data);
  if (!saved) return;

  const worldNote = !snapshot.ok
    ? `（世界未带上：${snapshot.detail}）`
    : missing > 0
      ? `（世界有 ${missing} 张图未随包）`
      : "";
  notify(`已导出 .axsp${worldNote}`);
}
