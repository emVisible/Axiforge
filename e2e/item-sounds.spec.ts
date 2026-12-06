import { expect, test } from "@playwright/test";

const DESKTOP_MARKER_INIT = () => {
  (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
};

test("物品声效：绑定使用音效并在详情回读", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await page.addInitScript(DESKTOP_MARKER_INIT);
  const apiHits: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/api/v1/")) apiHits.push(path);
  });

  await page.goto("/studio/items?storage=memory", { waitUntil: "load" });
  await page.getByRole("button", { name: "新建道具" }).click();
  await page.getByLabel("名称", { exact: true }).fill("会响的钥匙");
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page.getByText("会响的钥匙").first()).toBeVisible({ timeout: 8000 });

  await page.getByText("会响的钥匙").first().click();
  await page.getByRole("button", { name: "编辑" }).click();
  await page.getByLabel("使用音效", { exact: true }).selectOption({ label: "黄铜铃 · 官方" });
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.getByText("物品声音")).toBeVisible();
  await expect(page.getByText("黄铜铃").first()).toBeVisible();

  await page.getByRole("link", { name: "道具列表" }).click();
  await page.getByText("会响的钥匙").first().click();
  await expect(page.getByText("黄铜铃").first()).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole("button", { name: "试听使用音效" })).toBeEnabled();
  expect(apiHits).toEqual([]);
});

test("物品声效：@item 在试玩里触发道具的绑定音效", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  test.setTimeout(120_000);
  await page.addInitScript(DESKTOP_MARKER_INIT);
  await page.addInitScript(() => {
    const played: string[] = [];
    (window as unknown as Record<string, unknown>).__axAudio = played;
    const Original = window.Audio;
    Object.defineProperty(window, "Audio", {
      configurable: true,
      value: class extends Original {
        constructor(src?: string) {
          super(src);
          if (src) played.push(src);
        }
      },
    });
  });
  const apiHits: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/api/v1/")) apiHits.push(path);
  });

  await page.goto("/studio/items?storage=memory", { waitUntil: "load" });
  await page.getByRole("button", { name: "新建道具" }).click();
  await page.getByLabel("名称", { exact: true }).fill("会响的钥匙");
  await page.getByRole("button", { name: "创建" }).click();
  await page.getByText("会响的钥匙").first().click();
  await page.getByRole("button", { name: "编辑" }).click();
  await page.getByLabel("使用音效", { exact: true }).selectOption({ label: "黄铜铃 · 官方" });
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.getByText("物品声音")).toBeVisible();

  // 内存宿主随文档存活：走 SPA 链接去建工程，不整页 goto。
  await page.getByRole("link", { name: "剧本" }).click();
  await page.getByRole("button", { name: "新建剧本" }).click();
  await page.getByPlaceholder("剧本标题").fill("物品声音试玩");
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page).toHaveURL(/\/studio\/projects\/[^/]+$/, { timeout: 8000 });

  await page.getByRole("button", { name: /道具\s*0/ }).first().click();
  await page.getByPlaceholder("搜索道具…").fill("会响的钥匙");
  await page.getByRole("button", { name: /会响的钥匙/ }).first().click();
  await expect(page.getByRole("button", { name: /道具\s*1/ })).toBeVisible({ timeout: 8000 });

  const tab = page.getByRole("tab", { name: "剧本", exact: true });
  await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  const ed = page.getByRole("textbox", { name: "AXS 剧本编辑器" });
  await expect(ed).toBeVisible({ timeout: 8000 });
  await ed.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.insertText("# 开场\n@item use 会响的钥匙\n旁白：铃声响了。\n");
  const saveButton = page.getByRole("button", { name: "保存剧本" });
  await saveButton.click();
  await expect(saveButton).toBeEnabled({ timeout: 15_000 });

  await page.getByRole("link", { name: "试玩" }).first().click();
  await expect(page).toHaveURL(/\/play\/[^/]+$/, { timeout: 15000 });
  await page.waitForFunction(
    () => {
      const played = (window as unknown as { __axAudio?: string[] }).__axAudio ?? [];
      return played.some((src) => src.includes("/media/audio/bell.mp3"));
    },
    undefined,
    { timeout: 10000 },
  );
  const played = await page.evaluate(
    () => (window as unknown as { __axAudio?: string[] }).__axAudio ?? [],
  );
  expect(played.some((src) => src.includes("/media/audio/bell.mp3"))).toBe(true);
  expect(apiHits).toEqual([]);
});
