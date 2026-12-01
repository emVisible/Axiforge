import { readFile, writeFile } from "node:fs/promises";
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

test("分片沙盒：stage 读到出口，headless 事件流可用", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await page.goto("/studio/fragment-sandbox?storage=memory", { waitUntil: "load" });
  await expect(page.getByRole("heading", { name: "分片沙盒" })).toBeVisible({ timeout: 8000 });
  await expect(page.getByText("分片体检")).toBeVisible();
  await expect(page.getByText("通过", { exact: true })).toBeVisible();
  await expect(page.getByText("雨停后的旧城区泛着潮光。")).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "导出分片包" }).click(),
  ]);
  expect(download.suggestedFilename()).toContain(".axiforge-fragment.json");
  const exportPath = await download.path();
  expect(exportPath).toBeTruthy();
  const exported = JSON.parse(await readFile(exportPath!, "utf8")) as {
    format: string;
    manifest: { fragmentId: string; title: string };
    story: { scenes: { backgroundImage?: string | null }[] };
  };
  expect(exported.format).toBe("axiforge-fragment");
  expect(exported.manifest.fragmentId).toBe("fragment:echo/letter");

  exported.manifest.title = "导入测试";
  await writeFile(exportPath!, JSON.stringify(exported), "utf8");
  await page.getByLabel("导入分片包文件").setInputFiles(exportPath!);
  await expect(page.getByText("当前分片：导入测试 · 3 个出口")).toBeVisible();
  await expect(page.getByText("雨停后的旧城区泛着潮光。")).toBeVisible();

  exported.story.scenes[0].backgroundImage = "/media/scenes/missing.jpg";
  await writeFile(exportPath!, JSON.stringify(exported), "utf8");
  await page.getByLabel("导入分片包文件").setInputFiles(exportPath!);
  await expect(page.getByText("背景缺失")).toBeVisible();

  await advanceUntil(page, page.getByRole("button", { name: "读信" }));
  await page.getByRole("button", { name: "读信" }).click();
  await advanceUntil(page, page.getByText("出口：read"));
  await expect(page.getByText("出口：read")).toBeVisible();

  await page.getByRole("button", { name: "headless", exact: true }).click();
  await expect(page.getByText("事件流")).toBeVisible();
  await expect(page.getByText("read_letter")).toBeVisible();
});
