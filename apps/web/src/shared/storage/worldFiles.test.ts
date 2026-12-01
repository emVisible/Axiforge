import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  saveBinaryFile: vi.fn(),
  isMemoryPreview: vi.fn(() => false),
  isTauriEnvironment: vi.fn(() => true),
  open: vi.fn(),
  readTextFile: vi.fn(),
}));

vi.mock("./index", () => ({
  saveBinaryFile: mocks.saveBinaryFile,
  isMemoryPreview: mocks.isMemoryPreview,
}));
vi.mock("./tauriSqlBackend", () => ({ isTauriEnvironment: mocks.isTauriEnvironment }));
vi.mock("@tauri-apps/plugin-dialog", () => ({ open: mocks.open }));
vi.mock("@tauri-apps/plugin-fs", () => ({ readTextFile: mocks.readTextFile }));

import { openWorldPackageFile, saveWorldPackageFile } from "./worldFiles";

describe("worldFiles", () => {
  it("保存世界包走统一的二进制写盘口，内容按 UTF-8 编码", async () => {
    mocks.saveBinaryFile.mockResolvedValue(true);
    expect(await saveWorldPackageFile("雾港.axworld.json", "{\"format\":\"axiforge-world\"}")).toBe(true);
    const [name, bytes, mime] = mocks.saveBinaryFile.mock.calls[0]!;
    expect(name).toBe("雾港.axworld.json");
    expect(new TextDecoder().decode(bytes)).toBe("{\"format\":\"axiforge-world\"}");
    expect(mime).toBe("application/json");
  });

  it("桌面分支读回世界包；取消文件框返回 null", async () => {
    mocks.open.mockResolvedValue("/tmp/雾港.axworld.json");
    mocks.readTextFile.mockResolvedValue("{\"format\":\"axiforge-world\"}");
    expect(await openWorldPackageFile()).toBe("{\"format\":\"axiforge-world\"}");
    expect(mocks.open).toHaveBeenCalledWith({
      multiple: false,
      filters: [{ name: "Axiforge 世界", extensions: ["json", "axworld"] }],
    });
    expect(mocks.readTextFile).toHaveBeenCalledWith("/tmp/雾港.axworld.json");

    mocks.open.mockResolvedValue(null);
    expect(await openWorldPackageFile()).toBeNull();
  });
});