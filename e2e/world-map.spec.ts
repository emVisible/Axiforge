import { expect, test } from "@playwright/test";

const DESKTOP_MARKER_INIT = () => {
  (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
};

test("官方教程：地图打开后显示当前位置与锁定地点", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  const hits: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/api/v1/")) hits.push(path);
  });
  await page.addInitScript(DESKTOP_MARKER_INIT);
  await page.goto("/tutorials/echo?storage=memory", { waitUntil: "load" });
  await expect(page).toHaveURL(/\/studio\/projects\/[^/]+$/, { timeout: 15000 });
  await page.getByRole("toolbar").getByRole("link", { name: "试玩" }).click();
  const enter = page.getByRole("button", { name: "走进店里" });
  for (let i = 0; i < 24 && !(await enter.isVisible().catch(() => false)); i += 1) {
    await page.keyboard.press("Space");
    await page.waitForTimeout(100);
  }
  await expect(enter).toBeVisible({ timeout: 15000 });

  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "地图", exact: true }).click();
  await expect(page.getByRole("heading", { name: "地图" })).toBeVisible();
  await expect(page.getByRole("button", { name: "地点 回声修复店" })).toBeVisible();
  await expect(page.getByText("未发现").first()).toBeVisible();
  await page.getByRole("button", { name: "交汇港·世界" }).click();
  await expect(page.getByRole("button", { name: "地点 回声修复店" })).not.toBeVisible();
  await page.getByRole("button", { name: "潮汐旧城区" }).click();
  await page.getByRole("button", { name: "地点 回声修复店" }).click();
  await expect(page.getByText("当前位置", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "关闭地图" })).toBeVisible();
  expect(hits, `地图试玩发了云端请求：${[...new Set(hits)].join(", ")}`).toEqual([]);
});
