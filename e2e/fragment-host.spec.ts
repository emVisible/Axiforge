import { expect, test, type Locator, type Page } from "@playwright/test";

async function advanceUntil(page: Page, target: Locator, max = 12): Promise<void> {
  for (let step = 0; step < max; step += 1) {
    if (await target.isVisible()) return;
    const next = page.getByRole("button", { name: "继续" });
    let ready = false;
    for (let wait = 0; wait < 40; wait += 1) {
      if (await target.isVisible()) return;
      if (await next.isVisible() && (await next.isEnabled())) {
        ready = true;
        break;
      }
      await page.waitForTimeout(50);
    }
    if (!ready) return;
    try {
      await next.click({ timeout: 1000 });
    } catch (cause) {
      if (await target.isVisible()) return;
      throw cause;
    }
  }
}

test("分片宿主：postMessage 驱动嵌入分片并拿到出口", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await page.goto("/studio/fragment-host?storage=memory", { waitUntil: "load" });
  await expect(page.getByRole("heading", { name: "分片宿主" })).toBeVisible({ timeout: 8000 });

  const frame = page.frameLocator("iframe[title='分片嵌入']");
  await expect(frame.getByText("雨停后的旧城区泛着潮光。")).toBeVisible({ timeout: 8000 });
  await expect(frame.locator("html")).toHaveAttribute("lang", "zh-CN");
  await page.getByRole("checkbox", { name: "减少动效" }).check();
  await expect(frame.locator("html")).toHaveAttribute("data-reduced-motion", "true");

  await page.getByRole("button", { name: "headless", exact: true }).click();
  await expect(frame.getByText("headless 模式：分片不绘制画面")).toBeVisible();
  await page.getByRole("button", { name: "stage", exact: true }).click();
  await expect(frame.getByText("雨停后的旧城区泛着潮光。")).toBeVisible();

  await advanceUntil(page, page.getByRole("button", { name: "读信" }));
  await expect(page.getByRole("button", { name: "读信" })).toBeVisible();
  await expect(page.getByText("检查点已保存：刷新页面会从上次暂停恢复。")).toBeVisible();

  await page.reload({ waitUntil: "load" });
  await expect(page.getByRole("heading", { name: "分片宿主" })).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole("button", { name: "读信" })).toBeVisible({ timeout: 8000 });

  await page.getByRole("button", { name: "读信" }).click();
  await advanceUntil(page, page.getByText("出口：read"));
  await expect(page.getByText("出口：read")).toBeVisible();
  await expect(page.getByText("read_letter").first()).toBeVisible();
});
