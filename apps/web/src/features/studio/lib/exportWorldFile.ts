import { exportWorldPackage } from "@/shared/hooks/useWorlds";
import { saveWorldPackageFile } from "@/shared/storage/worldFiles";

export interface WorldFileExport {
  readonly saved: boolean;
  /** 公开版被剥掉的内容 / 世界包缺图：由页面告诉作者少了什么 */
  readonly notice: string | null;
}

/**
 * 导出 `.axworld` 并落盘。`publicOnly` 走公开视图；
 * 剥掉的 pin / 路线 / 实体数与缺图数必须带回界面——否则作者点了「导出公开版」，
 * 包里少了什么只有自己去翻文件才知道（地图缺图在另一台机器就是空画布）。
 */
export async function exportWorldFile(
  worldId: string,
  publicOnly: boolean,
): Promise<WorldFileExport> {
  const file = await exportWorldPackage(worldId, { publicOnly });
  const saved = await saveWorldPackageFile(file.filename, file.bytes);
  if (!saved) return { saved, notice: null };

  const missingNote =
    file.missingAssets > 0 ? `（有 ${file.missingAssets} 张图未随包）` : "";
  const stripped = file.stripped;
  if (stripped) {
    const hidden = `已隐藏 ${stripped.pins} 个非公开地点、${stripped.routes} 条路线、${stripped.entities} 个实体`;
    return { saved, notice: `公开版已导出：${hidden}。${missingNote}` };
  }
  return { saved, notice: missingNote ? `世界包已导出${missingNote}` : null };
}
