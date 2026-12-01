import { expect, test } from "@playwright/test";

const DESKTOP_MARKER_INIT = () => {
  (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
};

test("声音资源库：官方组合/环境/音效可见，桌面态零云端请求", async ({ page }) => {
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
  await page.goto("/studio/audio?storage=memory", { waitUntil: "load" });
  await expect(page.getByRole("heading", { name: "声音" })).toBeVisible({ timeout: 8000 });
  await expect(page.getByText("雨夜·旧港")).toBeVisible();
  await expect(page.getByText("雨幕")).toBeVisible();
  await expect(page.getByText("黄铜铃", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "环境声", exact: true }).click();
  await expect(page.getByText("雨夜·旧港")).not.toBeVisible();
  await expect(page.getByText("雨幕")).toBeVisible();
  expect(hits, `声音资源库发了云端请求：${[...new Set(hits)].join(", ")}`).toEqual([]);
});
