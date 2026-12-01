import { expect, test } from "@playwright/test";

const DESKTOP_MARKER_INIT = () => {
  (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
};

test("世界志：建页 → 放两个地点 → 连线 → 保存回读", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await page.addInitScript(DESKTOP_MARKER_INIT);
  await page.goto("/studio/projects?storage=memory", { waitUntil: "load" });
  await page.getByRole("button", { name: "新建剧本" }).click();
  await page.getByPlaceholder("剧本标题").fill("世界志回读");
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page).toHaveURL(/\/studio\/projects\/[^/]+$/, { timeout: 10000 });

  await page.getByRole("tab", { name: "世界", exact: true }).click();
  await page.getByRole("button", { name: "创建世界图" }).click();
  const canvas = page.getByRole("application", { name: "世界地图画布" });
  await expect(canvas).toBeVisible();

  await page.getByRole("button", { name: "放地点" }).click();
  await canvas.click({ position: { x: 220, y: 180 } });
  await page.getByRole("textbox", { name: "地点名称" }).fill("回声修复店");

  await page.getByRole("button", { name: "放地点" }).click();
  await canvas.click({ position: { x: 520, y: 300 } });
  await page.getByRole("textbox", { name: "地点名称" }).fill("旧码头");

  await page.getByRole("button", { name: "地点 回声修复店" }).click();
  await page.getByRole("button", { name: "从这里连线" }).click();
  await page.getByRole("button", { name: "地点 旧码头" }).click();
  await expect(page.getByRole("heading", { name: "回声修复店 → 旧码头" })).toBeVisible();

  await page.getByRole("button", { name: "保存世界志" }).click();
  await expect(page.getByText("世界志已保存")).toBeVisible({ timeout: 8000 });

  await page.getByRole("link", { name: "剧本列表" }).click();
  await page.getByText("世界志回读").first().click();
  await page.getByRole("tab", { name: "世界", exact: true }).click();
  await expect(page.getByRole("button", { name: "地点 回声修复店" })).toBeVisible({
    timeout: 8000,
  });
  await expect(page.getByRole("button", { name: "地点 旧码头" })).toBeVisible();
  await expect(page.getByRole("button", { name: "回声修复店 → 旧码头" })).toBeVisible();
});
