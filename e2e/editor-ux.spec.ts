/**
 * 剧本编辑的三个「真实使用中才会遇到」的判据（2026-11-22 用户实测报障后补）。
 *
 * 三条都不是新功能，而是把已经坏掉、且单测看不见的东西钉住：
 * 1. 新建弹窗逐字符输入被抢焦点 —— 只有 `pressSequentially` 能抓住（`fill` 一次性赋值，永远绿）。
 * 2. ⌘S 保存：此前根本没有这条快捷键。
 * 3. 保存后 / 切视图后文本必须还在 —— 这是用户报的「保存后又回到原剧本」。
 */
import { test, expect } from "@playwright/test";

const DESKTOP_MARKER_INIT = () => {
  (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
};

/** 这一族走桌面本地库（`?storage=memory`），只在无后端那套配置里跑。 */
const desktopOnly = () => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
};

async function createProject(page: import("@playwright/test").Page, title: string) {
  await page.addInitScript(DESKTOP_MARKER_INIT);
  await page.goto("/studio/projects?storage=memory", { waitUntil: "load" });
  await page.getByRole("button", { name: "新建剧本" }).click();
  const input = page.getByPlaceholder("剧本标题");
  await input.click();
  await input.pressSequentially(title, { delay: 20 });
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page).toHaveURL(/\/studio\/projects\/[^/]+$/, { timeout: 10000 });
}

test("新建剧本：标题逐字符输入不被弹窗抢焦点", async ({ page }) => {
  desktopOnly();
  await page.addInitScript(DESKTOP_MARKER_INIT);
  await page.goto("/studio/projects?storage=memory", { waitUntil: "load" });
  await page.getByRole("button", { name: "新建剧本" }).click();

  const input = page.getByPlaceholder("剧本标题");
  await input.click();
  /*
   * 关键在逐字符：Modal 的 focus effect 曾经依赖每次渲染都变的 `onClose`，
   * 于是第一键入触发重渲染 → dialog 抢走焦点 → 后面的字全丢。`fill()` 一次性赋值，测不出来。
   */
  await input.pressSequentially("test", { delay: 30 });
  await expect(input).toHaveValue("test");
});

test("剧本：⌘S 能保存，保存后文本保持", async ({ page }) => {
  desktopOnly();
  await createProject(page, "快捷键保存");

  await page.getByRole("button", { name: "剧本", exact: true }).click();
  const cm = page.locator(".cm-content").first();
  await expect(cm).toBeVisible({ timeout: 8000 });
  await cm.click();
  await page.keyboard.press("Meta+A");
  await page.keyboard.type("# 一拍\n堰纱: 你好。\n");

  await page.keyboard.press("Meta+s");
  await expect(page.getByText("剧本已保存")).toBeVisible({ timeout: 8000 });

  const text = await cm.innerText();
  expect(text).toContain("堰纱: 你好。");
});

test("剧本：切去剪辑再切回来，未保存的编辑不被投影盖掉", async ({ page }) => {
  desktopOnly();
  await createProject(page, "切换不丢稿");

  await page.getByRole("button", { name: "剧本", exact: true }).click();
  const cm = page.locator(".cm-content").first();
  await expect(cm).toBeVisible({ timeout: 8000 });
  await cm.click();
  await page.keyboard.press("Meta+A");
  await page.keyboard.type("# 没保存的一拍\n临时改的内容\n");

  await page.getByRole("tab", { name: "剪辑", exact: true }).click();
  await page.getByRole("tab", { name: "剧本", exact: true }).click();

  const text = await cm.innerText();
  expect(text).toContain("临时改的内容");
});
