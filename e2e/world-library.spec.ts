import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const DESKTOP_MARKER_INIT = () => {
  (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
};

test("世界库：旧项目世界志可迁移并自动绑定", async ({ page }) => {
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

  await page.goto("/studio/projects?storage=memory", { waitUntil: "load" });
  await page.getByRole("button", { name: "新建剧本" }).click();
  await page.getByPlaceholder("剧本标题").fill("旧世界迁移");
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page).toHaveURL(/\/studio\/projects\/[^/]+$/, { timeout: 10000 });

  await page.getByRole("tab", { name: "世界", exact: true }).click();
  await page.getByRole("button", { name: "创建世界图" }).click();
  const canvas = page.getByRole("application", { name: "世界地图画布" });
  await page.getByRole("button", { name: "放地点" }).click();
  await canvas.click({ position: { x: 240, y: 220 } });
  await page.getByRole("textbox", { name: "地点名称" }).fill("回声修复店");
  await page.getByRole("button", { name: "保存世界志" }).click();
  await expect(page.getByText("世界志已保存")).toBeVisible({ timeout: 8000 });

  await page.getByRole("link", { name: "世界", exact: true }).click();
  await page.getByRole("button", { name: "从项目迁移" }).first().click();
  await page.getByLabel("选择剧本").selectOption({ label: "旧世界迁移" });
  await page.getByRole("button", { name: "迁移并绑定" }).click();
  await expect(page).toHaveURL(/\/studio\/worlds\/[^/]+$/, { timeout: 10000 });
  await expect(page.getByRole("heading", { name: "旧世界迁移" })).toBeVisible();
  await expect(page.getByText("回声修复店")).toBeVisible();
  await expect(page.getByRole("button", { name: "旧世界迁移" })).toBeVisible();

  await page.getByRole("link", { name: "剧本", exact: true }).click();
  await expect(page.getByText("世界 · 旧世界迁移")).toBeVisible();
  expect(apiHits).toEqual([]);
});

test("官方世界只读：可查看地图，Fork 后可编辑", async ({ page }) => {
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

  await page.goto("/studio/worlds?storage=memory&official=1", { waitUntil: "load" });
  await expect(page.getByText("官方 · 只读").first()).toBeVisible();
  await page.getByRole("link", { name: /交汇港/ }).first().click();
  await expect(page.getByRole("heading", { name: "交汇港" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Fork 为副本" })).toBeVisible();
  await expect(page.getByRole("button", { name: "编辑" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "删除" })).toHaveCount(0);

  await page.getByRole("link", { name: /世界图/ }).click();
  await expect(page.getByRole("button", { name: "Fork 为副本" })).toBeVisible();
  await expect(page.getByRole("button", { name: "放地点" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "地图设置" })).toHaveCount(0);

  await page.getByRole("button", { name: "地点 回声修复店" }).click();
  await expect(page).toHaveURL(/old-town/);
  await expect(page.getByText("尺度 · 城市")).toBeVisible();
  await page.getByRole("tab", { name: "势力" }).click();
  await expect(page.getByRole("button", { name: "地点 港务局" })).toBeVisible();
  await expect(page.getByRole("button", { name: "地点 回声修复店" })).toHaveCount(0);
  await page.getByRole("tab", { name: "地理" }).click();
  await page.getByRole("button", { name: "地点 回声修复店" }).click();
  await expect(page.getByText("尺度 · 室内")).toBeVisible();
  await page.getByRole("button", { name: "潮汐旧城区" }).click();
  await expect(page.getByText("尺度 · 城市")).toBeVisible();
  await page.getByRole("button", { name: "交汇港·世界图" }).click();
  await expect(page.getByText("尺度 · 世界")).toBeVisible();

  await page.getByRole("button", { name: "Fork 为副本" }).click();
  await expect(page).toHaveURL(/\/studio\/worlds\/[^/]+$/, { timeout: 10000 });
  await expect(page.getByRole("heading", { name: "交汇港（副本）" })).toBeVisible();
  await expect(page.getByText("官方 · 只读")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "编辑" })).toBeVisible();

  await page.getByRole("link", { name: /世界图/ }).click();
  await page.getByRole("button", { name: "地点 回声修复店" }).click();
  await expect(page.getByRole("button", { name: /进入子地图/ })).toBeVisible();
  await page.getByRole("button", { name: /进入子地图/ }).click();
  await expect(page.getByText("尺度 · 城市")).toBeVisible();
  const mapCanvas = page.getByRole("application", { name: "世界地图画布" });
  const baseLayer = page.getByRole("checkbox", { name: "底图" });
  await baseLayer.uncheck();
  await expect(mapCanvas.locator("img")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "地点 回声修复店" })).toHaveCount(0);
  await baseLayer.check();
  await expect(page.getByRole("button", { name: "地点 回声修复店" })).toBeVisible();

  await page.getByRole("button", { name: "读者预览" }).click();
  await expect(page.getByText("读者预览")).toBeVisible();
  await expect(page.getByRole("button", { name: "放地点" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "地点 地下书库" })).toHaveCount(0);
  await page.getByRole("button", { name: "地点 回声修复店" }).click();
  await expect(page).toHaveURL(/shop/);
  await expect(page.getByText("读者预览")).toBeVisible();
  await page.getByRole("button", { name: "返回编辑" }).click();
  await expect(page.getByRole("button", { name: "放地点" })).toBeVisible();
  expect(apiHits).toEqual([]);
});

test("地图透镜：作者新建势力透镜，pin 只在当前透镜出现", async ({ page }) => {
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

  await page.goto("/studio/worlds?storage=memory", { waitUntil: "load" });
  await page.getByRole("button", { name: "新建世界" }).first().click();
  await page.getByLabel("世界名称").fill("透镜测试");
  await page.getByRole("button", { name: "创建" }).click();
  await page.getByRole("link", { name: /世界图/ }).click();

  const canvas = page.getByRole("application", { name: "世界地图画布" });
  await page.getByLabel("新增透镜").selectOption({ label: "势力" });
  await expect(page.getByRole("tab", { name: "势力" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "放地点" }).click();
  await canvas.click({ position: { x: 260, y: 220 } });
  await page.getByLabel("名称").fill("港务局");
  await expect(page.getByRole("button", { name: "地点 港务局" })).toBeVisible();

  const factionLayer = page.getByRole("checkbox", { name: "势力" });
  await factionLayer.uncheck();
  await expect(page.getByRole("button", { name: "地点 港务局" })).toHaveCount(0);
  await factionLayer.check();
  await expect(page.getByRole("button", { name: "地点 港务局" })).toBeVisible();

  await page.getByRole("tab", { name: "地理" }).click();
  await expect(page.getByRole("button", { name: "地点 港务局" })).toHaveCount(0);
  await page.getByRole("tab", { name: "势力" }).click();
  await expect(page.getByRole("button", { name: "地点 港务局" })).toBeVisible();

  await page.getByRole("button", { name: "保存地图" }).click();
  await expect(page.getByText("已保存", { exact: true })).toBeVisible({ timeout: 8000 });
  await page.getByRole("button", { name: "世界主页" }).click();
  await page.getByRole("link", { name: /世界图/ }).click();
  await expect(page.getByRole("tab", { name: "势力" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: "地点 港务局" })).toBeVisible();
  expect(apiHits).toEqual([]);
});

test("世界库：建世界 → 绑定项目 → 项目卡显示世界 → 改名 → 解绑", async ({ page }) => {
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

  await page.goto("/studio/projects?storage=memory", { waitUntil: "load" });
  await page.getByRole("button", { name: "新建剧本" }).click();
  await page.getByPlaceholder("剧本标题").fill("绑定世界测试");
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page).toHaveURL(/\/studio\/projects\/[^/]+$/, { timeout: 10000 });

  await page.getByRole("link", { name: "剧本列表" }).click();
  await page.getByRole("button", { name: "新建剧本" }).click();
  await page.getByPlaceholder("剧本标题").fill("第二绑定测试");
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page).toHaveURL(/\/studio\/projects\/[^/]+$/, { timeout: 10000 });

  await page.getByRole("link", { name: "世界", exact: true }).click();
  await expect(page).toHaveURL(/\/studio\/worlds$/);
  await page.getByRole("button", { name: "新建世界" }).first().click();
  await page.getByLabel("世界名称").fill("雾港");
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page).toHaveURL(/\/studio\/worlds\/[^/]+$/, { timeout: 10000 });
  await expect(page.getByRole("heading", { name: "雾港" })).toBeVisible();
  await expect(page.getByText("世界图")).toBeVisible();

  await page.getByRole("link", { name: /世界图/ }).click();
  await expect(page).toHaveURL(/\/studio\/worlds\/[^/]+\/maps\/map%3Aworld$/);
  const mapCanvas = page.getByRole("application", { name: "世界地图画布" });
  await page.getByRole("button", { name: "地图设置" }).click();
  await page.getByLabel("地图名称").fill("雾港总图");
  await page.getByRole("dialog").locator('input[type="file"]').setInputFiles({
    name: "map.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nWQAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  await expect(page.getByRole("button", { name: "移除图片" })).toBeVisible();
  await page.getByRole("button", { name: "应用设置" }).click();
  await expect(page.getByText("雾港总图")).toBeVisible();
  await page.getByRole("button", { name: "放地点" }).click();
  await mapCanvas.click({ position: { x: 240, y: 180 } });
  await page.getByLabel("名称").fill("回声修复店");
  await page.getByRole("button", { name: "放地点" }).click();
  await mapCanvas.click({ position: { x: 520, y: 300 } });
  await page.getByLabel("名称").fill("旧码头");
  await page.getByRole("button", { name: "连线" }).click();
  await page.getByRole("button", { name: "地点 回声修复店" }).click();
  await page.getByRole("button", { name: "地点 旧码头" }).click();
  await page.getByRole("button", { name: "保存地图" }).click();
  await expect(page.getByText("已保存", { exact: true })).toBeVisible({ timeout: 8000 });
  await page.getByRole("button", { name: "世界主页" }).click();
  await expect(page.getByText("2 个 pin · 1 条路线", { exact: false })).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出世界包" }).click();
  const downloaded = await downloadPromise;
  const filePath = await downloaded.path();
  if (!filePath) throw new Error("世界包没有落到临时文件");
  const artifact = JSON.parse(await readFile(filePath, "utf8")) as {
    format: string;
    version: number;
    world: {
      title: string;
      maps: Array<{ image: string | null; pins: unknown[]; routes: unknown[] }>;
    };
  };
  expect(artifact.format).toBe("axiforge-world");
  expect(artifact.version).toBe(1);
  expect(artifact.world.title).toBe("雾港");
  expect(artifact.world.maps[0]?.image).toMatch(/^assets\/.+\.png$/);
  expect(artifact.world.maps[0]?.pins).toHaveLength(2);
  expect(artifact.world.maps[0]?.routes).toHaveLength(1);

  await page.getByLabel("绑定一个剧本").selectOption({ label: "绑定世界测试" });
  await page.getByRole("button", { name: "绑定", exact: true }).click();
  await expect(page.getByRole("button", { name: "绑定世界测试" })).toBeVisible();
  await page.getByLabel("绑定一个剧本").selectOption({ label: "第二绑定测试" });
  await page.getByRole("button", { name: "绑定", exact: true }).click();
  await expect(page.getByRole("button", { name: "第二绑定测试" })).toBeVisible();

  await page.getByRole("link", { name: "剧本", exact: true }).click();
  await expect(page.getByText("世界 · 雾港")).toHaveCount(2);

  await page.getByRole("link", { name: "世界", exact: true }).click();
  await page.getByText("雾港").first().click();
  await page.getByRole("button", { name: "编辑" }).click();
  await page.getByLabel("世界名称").fill("雾港·改");
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.getByRole("heading", { name: "雾港·改" })).toBeVisible();

  await page.getByRole("link", { name: "剧本", exact: true }).click();
  await expect(page.getByText("世界 · 雾港·改")).toHaveCount(2);

  await page.getByRole("link", { name: "世界", exact: true }).click();
  await page.getByText("雾港·改").first().click();
  for (const title of ["绑定世界测试", "第二绑定测试"]) {
    const row = page.getByRole("listitem").filter({ hasText: title });
    await row.getByRole("button", { name: "解绑" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "解绑" }).click();
    await expect(row).toHaveCount(0);
  }
  await expect(page.getByText("还没有剧本绑定到这个世界。")).toBeVisible();

  await page.getByRole("link", { name: "剧本", exact: true }).click();
  await expect(page.getByText("世界 · 雾港·改")).toHaveCount(0);
  expect(apiHits).toEqual([]);
});