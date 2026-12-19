import { isTauriEnvironment } from "./tauriSqlBackend";
import { isMemoryPreview, saveBinaryFile } from "./index";

/**
 * 打开一个世界包（`.axworld` zip 或旧 `.axworld.json` 文本）。
 * 统一读成字节：zip 必须按二进制读，JSON 文本在导入端按非 zip 分支解码，
 * 文件框不再需要区分格式。
 */
export async function openWorldPackageFile(): Promise<Uint8Array | null> {
  if (isTauriEnvironment() && !isMemoryPreview()) {
    const { open } = await import("@tauri-apps/plugin-dialog");
    const fs = await import("@tauri-apps/plugin-fs");
    const path = await open({
      multiple: false,
      filters: [{ name: "Axiforge 世界", extensions: ["axworld", "json"] }],
    });
    if (typeof path !== "string") return null;
    return await fs.readFile(path);
  }

  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".axworld,.axworld.json,.json,application/zip,application/json";
    input.setAttribute("aria-label", "导入世界包文件");
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      file
        .arrayBuffer()
        .then((buffer) => resolve(new Uint8Array(buffer)), () => resolve(null));
    };
    input.click();
  });
}

/** 保存 `.axworld`（zip 字节）走统一的二进制写盘口 */
export async function saveWorldPackageFile(
  filename: string,
  bytes: Uint8Array,
): Promise<boolean> {
  return saveBinaryFile(filename, bytes, "application/zip");
}
