import type { StorageProvider } from "@axiforge/editor-core";
import {
  exportProjectAsAxsp,
  loadBoundWorldSnapshot,
  saveBinaryFile,
} from "@/shared/storage";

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
  const res = await exportProjectAsAxsp(
    provider,
    projectId,
    snapshot.ok && snapshot.world ? { world: snapshot.world } : undefined,
  );
  if (!res.ok) {
    notify(`导出失败：${res.error.code}`, "error");
    return;
  }
  const saved = await saveBinaryFile(`${title || "工程"}.axsp`, res.data);
  if (!saved) return;
  notify(
    snapshot.ok
      ? "已导出 .axsp"
      : `已导出 .axsp（世界未带上：${snapshot.detail}）`,
  );
}
