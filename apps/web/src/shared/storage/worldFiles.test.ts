import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  saveBinaryFile: vi.fn(),
  isMemoryPreview: vi.fn(() => false),
  isTauriEnvironment: vi.fn(() => true),
  open: vi.fn(),
  readFile: vi.fn(),
}));

vi.mock("./index", () => ({
  saveBinaryFile: mocks.saveBinaryFile,
  isMemoryPreview: mocks.isMemoryPreview,
}));
vi.mock("./tauriSqlBackend", () => ({ isTauriEnvironment: mocks.isTauriEnvironment }));
vi.mock("@tauri-apps/plugin-dialog", () => ({ open: mocks.open }));
vi.mock("@tauri-apps/plugin-fs", () => ({ readFile: mocks.readFile }));

import { openWorldPackageFile, saveWorldPackageFile } from "./worldFiles";

describe("worldFiles", () => {
  it("保存世界包走统一的二进制写盘口，字节与 zip mime 原样传递", async () => {
    mocks.saveBinaryFile.mockResolvedValue(true);
    const bytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x01]);
    expect(await saveWorldPackageFile("雾港.axworld", bytes)).toBe(true);
    const [name, saved, mime] = mocks.saveBinaryFile.mock.calls[0]!;
    expect(name).toBe("雾港.axworld");
    expect(saved).toBe(bytes);
    expect(mime).toBe("application/zip");
  });

  it("桌面分支按字节读回世界包；取消文件框返回 null", async () => {
    const bytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);
    mocks.open.mockResolvedValue("/tmp/雾港.axworld");
    mocks.readFile.mockResolvedValue(bytes);
    expect(await openWorldPackageFile()).toBe(bytes);
    expect(mocks.open).toHaveBeenCalledWith({
      multiple: false,
      filters: [{ name: "Axiforge 世界", extensions: ["axworld", "json"] }],
    });
    expect(mocks.readFile).toHaveBeenCalledWith("/tmp/雾港.axworld");

    mocks.open.mockResolvedValue(null);
    expect(await openWorldPackageFile()).toBeNull();
  });
});
