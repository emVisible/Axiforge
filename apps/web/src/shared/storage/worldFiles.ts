import { isTauriEnvironment } from "./tauriSqlBackend";
import { isMemoryPreview, saveBinaryFile } from "./index";

/** 打开一个 `axiforge-world` JSON 包；浏览器与桌面共用同一份解析入口。 */
export async function openWorldPackageFile(): Promise<string | null> {
  if (isTauriEnvironment() && !isMemoryPreview()) {
    const { open } = await import("@tauri-apps/plugin-dialog");
    const fs = await import("@tauri-apps/plugin-fs");
    const path = await open({
      multiple: false,
      filters: [{ name: "Axiforge 世界", extensions: ["json", "axworld"] }],
    });
    if (typeof path !== "string") return null;
    return await fs.readTextFile(path);
  }

  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,.axworld,application/json";
    input.setAttribute("aria-label", "导入世界包文件");
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      file.text().then(resolve, () => resolve(null));
    };
    input.click();
  });
}

export async function saveWorldPackageFile(filename: string, text: string): Promise<boolean> {
  return saveBinaryFile(filename, new TextEncoder().encode(text), "application/json");
}