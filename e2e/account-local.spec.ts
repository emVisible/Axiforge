/**
 * 桌面账户页（V12）：本机没有账号可登录，这一页只剩两件真事要验——
 * 1) 六个要协作服务的动作**不能留成空壳按钮**（CloudFeatureNotice 显式缺席）；
 * 2) 本地身份 ID 要**完整可见、可复制**：桌面没有账号，这串就是唯一凭证，只给后六位等于没法备份；
 * 3) 整页零云端请求（`isLocalOnlyDeployment()` 短路）。
 */
import { expect, test } from "@playwright/test";

const DESKTOP_MARKER_INIT = () => {
  (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
};

test("桌面账户页：显式缺席、本机身份完整可复制、零云端请求", async ({ page, context }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);

  const hits: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/api/v1/")) hits.push(path);
  });

  await page.addInitScript(DESKTOP_MARKER_INIT);
  await page.goto("/profile?storage=memory", { waitUntil: "load" });

  // 1. 云端动作缺席要说出来，且不留空壳按钮
  await expect(page.getByText("账户设置需要协作服务")).toBeVisible({ timeout: 10000 });
  expect(await page.getByRole("button", { name: "绑定到当前账号" }).count()).toBe(0);
  expect(await page.getByRole("button", { name: "注销账号" }).count()).toBe(0);

  // 2. 本机身份：短标签 + 完整 ID + 可复制
  await expect(page.getByText(/^当前身份：创作者 /)).toBeVisible();
  const idText = (await page.locator("p.break-all").first().innerText()).trim();
  expect(idText.startsWith("creator-"), `本机身份 ID 不像一个 creator id：${idText}`).toBe(true);

  await page.getByRole("button", { name: "复制本机身份 ID" }).click();
  await expect(page.getByText("本机身份 ID 已复制")).toBeVisible({ timeout: 5000 });
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(idText);

  // 3. 零云端请求
  expect(hits, `桌面账户页发了云端请求：${[...new Set(hits)].join(", ")}`).toEqual([]);
});
