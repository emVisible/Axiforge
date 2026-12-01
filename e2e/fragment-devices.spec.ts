import { expect, test } from "@playwright/test";

function skipOutsideDesktop(): void {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
}

test.describe("分片移动端", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("沙盒在手机宽度无横向溢出，能读到并推进第一行", async ({ page }) => {
    skipOutsideDesktop();
    await page.goto("/studio/fragment-sandbox?storage=memory", { waitUntil: "load" });
    await expect(page.getByRole("heading", { name: "分片沙盒" })).toBeVisible({ timeout: 8000 });
    await expect(page.getByText("雨停后的旧城区泛着潮光。")).toBeVisible();
    await expect(page.getByRole("button", { name: "继续" })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    await page.getByRole("button", { name: "继续" }).click();
    await expect(page.getByText("欢迎光临。修东西，还是躲雨？")).toBeVisible();
  });
});

test("分片宿主可用键盘焦点推进", async ({ page }) => {
  skipOutsideDesktop();
  await page.goto("/studio/fragment-host?storage=memory", { waitUntil: "load" });
  const frame = page.frameLocator("iframe[title='分片嵌入']");
  await expect(frame.getByText("雨停后的旧城区泛着潮光。")).toBeVisible({ timeout: 8000 });

  const next = page.getByRole("button", { name: "继续" });
  await next.focus();
  await expect(next).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(frame.getByText("欢迎光临。修东西，还是躲雨？")).toBeVisible();
});
