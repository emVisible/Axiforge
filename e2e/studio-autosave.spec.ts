/**
 * 工作室设置与剧本自动保存（2026-12-19）。
 *
 * 这一族钉两件事：
 * 1. 设置面板真的能改偏好，并且改完立刻生效（侧栏左下角进，设置存在本机）。
 * 2. 自动保存是**双向**的：关掉之后它不该偷偷存；打开之后停笔就该存下。
 *
 * 只钉「未保存」标记的变化，不去断言库里的内容——E2E 跑在 `?storage=memory`
 * 的内存宿主上，重载即丢，断言持久化会写出假绿。
 */
import { test, expect, type Page } from "@playwright/test";

const DESKTOP_MARKER_INIT = () => {
  (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
};

const desktopOnly = () => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
};

async function createProject(page: Page, title: string) {
  await page.addInitScript(DESKTOP_MARKER_INIT);
  await page.goto("/studio/projects?storage=memory", { waitUntil: "load" });
  await page.getByRole("button", { name: "新建剧本" }).click();
  const input = page.getByPlaceholder("剧本标题");
  await input.click();
  await input.pressSequentially(title, { delay: 20 });
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page).toHaveURL(/\/studio\/projects\/[^/]+$/, { timeout: 15000 });
}

/** 侧栏左下角 → 工作室设置 */
async function openSettings(page: Page) {
  await page.getByRole("button", { name: "工作室设置" }).click();
  await expect(page.getByRole("dialog")).toBeVisible({ timeout: 8000 });
}

test("工作室设置：自动保存可关可开，间隔可选，默认视图可改", async ({ page }) => {
  desktopOnly();
  await createProject(page, "设置面板");

  await openSettings(page);
  // 所有查询都限定在对话框里：页面上也有一个「剧本」视图切换
  const dialog = page.getByRole("dialog");
  // 开关默认是开的
  await expect(dialog.getByRole("switch", { name: "自动保存剧本" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  // 关掉：间隔这一段应当跟着收起来
  await dialog.getByRole("switch", { name: "自动保存剧本" }).click();
  await expect(dialog.getByRole("switch", { name: "自动保存剧本" })).toHaveAttribute(
    "aria-checked",
    "false",
  );
  await expect(dialog.getByRole("tab", { name: "5 秒" })).toHaveCount(0);

  // 再打开：间隔可选，默认视图可改
  await dialog.getByRole("switch", { name: "自动保存剧本" }).click();
  await expect(dialog.getByRole("tab", { name: "2 秒" })).toBeVisible();
  await dialog.getByRole("tab", { name: "2 秒" }).click();
  await dialog.getByRole("tab", { name: "剧本" }).click();
  await dialog.getByRole("button", { name: "关闭" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // 偏好落在本机：重新打开设置，看到的还是刚才那几项
  await openSettings(page);
  const reopened = page.getByRole("dialog");
  await expect(reopened.getByRole("switch", { name: "自动保存剧本" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  await expect(reopened.getByRole("tab", { name: "2 秒" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(reopened.getByRole("tab", { name: "剧本" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

test("剧本自动保存：关着不偷偷存，打开后停笔就存", async ({ page }) => {
  desktopOnly();
  await createProject(page, "自动保存");

  // 先关掉自动保存
  await openSettings(page);
  await page.getByRole("dialog").getByRole("switch", { name: "自动保存剧本" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "关闭" }).click();

  await page.getByRole("tab", { name: "剧本", exact: true }).first().click();
  await page.locator(".cm-content").first().click();
  await page.keyboard.press("Meta+A");
  await page.keyboard.insertText("# 关着的时候\n这一行不该被自动存下。\n");
  await expect(page.getByText("未保存")).toBeVisible();

  // 等过默认间隔（5 秒）再多一点：关着就不该自己存
  await page.waitForTimeout(8000);
  await expect(page.getByText("未保存")).toBeVisible();

  // 打开并把间隔调到 2 秒
  await openSettings(page);
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("switch", { name: "自动保存剧本" }).click();
  await dialog.getByRole("tab", { name: "2 秒" }).click();
  await dialog.getByRole("button", { name: "关闭" }).click();

  // 再动一下字：这次应当自己存下去
  await page.locator(".cm-content").first().click();
  await page.keyboard.insertText("再补一句。\n");
  await expect(page.getByText("未保存")).toBeVisible({ timeout: 5000 });
  await expect(page.getByText("未保存")).toBeHidden({ timeout: 15000 });
  // 存完之后面板要说清楚「自动保存」开着（用 title 定位：工程名也叫「自动保存」）
  await expect(page.getByTitle("停笔后自动保存")).toBeVisible();
});
