import type { StorageProvider } from "@axiforge/editor-core";
import { getStorageProvider, importProjectFromAxsp, openBinaryFile } from "@/shared/storage";

export type ImportAxspResult =
  | { readonly ok: true; readonly projectId: string; readonly issues: string[] }
  | { readonly ok: false; readonly message: string };

/**
 * `.axsp` 文件导入：把「错误码翻译成人话」与「世界快照的附加说明」收在一处。
 *
 * 世界问题**不阻断**工程导入（世界是工程之外的附加内容），但必须带回去让页面说出来——
 * 少一张地图不该是静默的。外提同时把页面从 G1 棘轮下挪开。
 */
export async function importAxspFile(
  provider: StorageProvider,
  bytes: Uint8Array,
): Promise<ImportAxspResult> {
  const issues: string[] = [];
  const res = await importProjectFromAxsp(provider, bytes, {
    onWorldIssue: (message) => issues.push(message),
  });
  if (!res.ok) {
    const detail = "detail" in res.error ? res.error.detail : undefined;
    return {
      ok: false,
      message:
        res.error.code === "corrupted"
          ? "文件格式不正确"
          : `${res.error.code} — ${detail ?? ""}`,
    };
  }
  return { ok: true, projectId: res.data.id, issues };
}

/**
 * 「点导入按钮」的完整动作：选文件 → 导入 → 跳转 → 把世界说明说出来。
 * 留在页面里会顶穿 G1（那个文件正好卡在 400 行）；这里也能让错误文案只维护一份。
 */
export async function pickAndImportAxsp(
  navigate: (path: string) => void,
): Promise<void> {
  const bytes = await openBinaryFile(".axsp");
  if (!bytes) return;
  try {
    const result = await importAxspFile(await getStorageProvider(), bytes);
    if (!result.ok) {
      alert(`导入失败：${result.message}`);
      return;
    }
    navigate(`/studio/projects/${result.projectId}`);
    // 世界是工程之外的附加内容：它出问题时工程仍可用，但不能装作没发生
    if (result.issues.length) {
      window.setTimeout(
        () => alert(`工程已导入。\n${result.issues.join("\n")}`),
        0,
      );
    }
  } catch {
    alert("导入失败：文件无法读取");
  }
}
