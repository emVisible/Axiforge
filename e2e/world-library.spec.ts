import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";
import { unpackWorldArchive } from "@axiforge/editor-core";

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

  // 官方世界只锁作者数据；读者预览与读者进度照常可用
  await page.getByRole("button", { name: "读者预览" }).click();
  await expect(page.getByText("读者预览")).toBeVisible();
  await page.getByRole("button", { name: "从起点预览" }).click();
  await expect(page.getByRole("button", { name: "地点 外海浅滩" })).toHaveCount(0);
  await page.getByRole("button", { name: "返回编辑" }).click();
  await expect(page.getByRole("button", { name: "Fork 为副本" })).toBeVisible();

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
  await page.getByRole("button", { name: "从起点预览" }).click();
  await expect(page.getByRole("button", { name: "地点 潮汐集市" })).toHaveCount(0);
  await page.getByRole("button", { name: "地点 回声修复店" }).click();
  await expect(page.getByRole("button", { name: "地点 潮汐集市" })).toBeVisible();
  await expect(page.getByText("已发现 3 处")).toBeVisible();
  await expect(page.getByRole("heading", { name: "回声修复店" })).toBeVisible();

  // 退出再进：发现进度存在读层，不随组件卸载丢失
  await page.getByRole("button", { name: "返回编辑" }).click();
  await page.getByRole("button", { name: "读者预览" }).click();
  await expect(page.getByText("已发现 3 处")).toBeVisible();
  await expect(page.getByRole("button", { name: "地点 潮汐集市" })).toBeVisible();
  await expect(page.getByRole("button", { name: "地点 旧站台" })).toHaveCount(0);
  await page.getByRole("button", { name: "地点 回声修复店" }).click();
  await expect(page.getByRole("heading", { name: "回声修复店" })).toBeVisible();
  await page.getByRole("button", { name: /进入子地图/ }).click();
  await expect(page).toHaveURL(/shop/);
  await expect(page.getByText("读者预览")).toBeVisible();
  // 子地图没有记录：按起点开始，只露出柜台
  await expect(page.getByRole("button", { name: "地点 柜台" })).toBeVisible();
  await expect(page.getByRole("button", { name: "地点 唱片架" })).toHaveCount(0);
  await page.getByRole("button", { name: "返回编辑" }).click();
  await expect(page.getByRole("button", { name: "放地点" })).toBeVisible();
  await page.getByRole("button", { name: "读者预览" }).click();
  await page.getByRole("button", { name: "恢复全部已知" }).click();
  await expect(page.getByRole("button", { name: "地点 唱片架" })).toBeVisible();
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

  // 透镜是 tablist：方向键在透镜间移动并激活
  await page.getByRole("tab", { name: "势力" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("tab", { name: "地理" })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "势力" })).toHaveAttribute("aria-selected", "true");

  await page.getByRole("button", { name: "保存地图" }).click();
  await expect(page.getByText("已保存", { exact: true })).toBeVisible({ timeout: 8000 });
  await page.getByRole("button", { name: "世界主页" }).click();
  await page.getByRole("link", { name: /世界图/ }).click();
  await expect(page.getByRole("tab", { name: "势力" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: "地点 港务局" })).toBeVisible();
  expect(apiHits).toEqual([]);
});

test("手机宽度：读者预览走得通，地点卡不横向溢出", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(DESKTOP_MARKER_INIT);
  const apiHits: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/api/v1/")) apiHits.push(path);
  });

  await page.goto("/studio/worlds?storage=memory&official=1", { waitUntil: "load" });
  await page.getByRole("link", { name: /交汇港/ }).first().click();
  await page.getByRole("link", { name: /世界图/ }).click();
  await page.getByRole("button", { name: "读者预览" }).click();
  await page.getByRole("button", { name: "从起点预览" }).click();
  await expect(page.getByRole("button", { name: "地点 外海浅滩" })).toHaveCount(0);
  await page.getByRole("button", { name: "地点 回声修复店" }).click();
  await expect(page.getByRole("button", { name: "地点 外海浅滩" })).toBeVisible();

  const card = page.getByRole("complementary", { name: "地点卡" });
  await expect(card).toBeVisible();
  const box = await card.boundingBox();
  if (!box) throw new Error("地点卡没有渲染出盒模型");
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  expect(apiHits).toEqual([]);
});

test("地图图：世界级只读总览，点节点进入那张地图", async ({ page }) => {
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

  await page.goto("/studio/worlds?storage=memory&official=1", { timeout: 15000 });
  await page.getByRole("link", { name: /交汇港/ }).first().click();
  const graph = page.getByRole("group", { name: "地图图" });
  await expect(graph).toBeVisible();
  await expect(graph.getByRole("button", { name: "打开地图 交汇港·世界图" })).toBeVisible();
  await expect(graph.getByRole("button", { name: "打开地图 潮汐旧城区" })).toBeVisible();
  await expect(graph.getByRole("button", { name: "打开地图 回声修复店" })).toBeVisible();
  // 只读总览：没有编辑入口
  await expect(graph.getByRole("textbox")).toHaveCount(0);

  await graph.getByRole("button", { name: "打开地图 潮汐旧城区" }).click();
  await expect(page).toHaveURL(/old-town/);
  await expect(page.getByText("尺度 · 城市")).toBeVisible();
  expect(apiHits).toEqual([]);
});

test("千点预算：1000 个 pin 不堆满 DOM，聚合点可点开放大", async ({ page }) => {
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

  // 用官方世界的骨架换成 1000 个 pin：其余字段保持真实形状，导入不会被归一化改坏
  const seed = JSON.parse(
    await readFile(resolve("apps/web/public/worlds/jiaohuigang.json"), "utf8"),
  ) as Record<string, unknown>;
  const seedMaps = seed.maps as Array<Record<string, unknown>>;
  const baseMap = seedMaps[0];
  const pins = Array.from({ length: 1000 }, (_, index) => ({
    id: `pin:big/${index}`,
    entityId: `place:big/${index}`,
    x: (index % 40) / 40 + 0.012,
    y: Math.floor(index / 40) / 25 + 0.012,
    lensId: "lens:physical",
    layerId: "layer:base",
    icon: null,
    label: null,
    opensMapId: null,
    visibility: "reader",
  }));
  const entities = pins.map((pin, index) => ({
    id: pin.entityId,
    kind: "place",
    subtype: null,
    name: `地点 ${index}`,
    summary: "",
    body: "",
    tags: [],
    color: null,
    refs: {},
    audio: {},
    unlockCondition: null,
    icon: null,
  }));
  const artifact = {
    format: "axiforge-world",
    version: 1,
    world: {
      ...seed,
      id: "world:big-budget",
      title: "千点世界",
      entities,
      maps: [{ ...baseMap, id: "map:big", title: "千点图", pins, routes: [] }],
      stories: [],
    },
  };

  await page.goto("/studio/worlds?storage=memory", { timeout: 15000 });
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "导入世界包" }).click();
  await (await chooser).setFiles({
    name: "big.axworld",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(artifact), "utf8"),
  });
  await expect(page).toHaveURL(/\/studio\/worlds\/world%3Abig-budget/, { timeout: 15000 });
  await page.getByRole("link", { name: /千点图/ }).click();

  const canvas = page.getByRole("application", { name: "世界地图画布" });
  await expect(canvas).toBeVisible();
  // 概览态：画的是聚合点，不是 1000 个 pin 按钮
  const clusters = canvas.locator('[aria-label^="聚合 "]');
  await expect(clusters.first()).toBeVisible();
  const pinButtons = canvas.locator('[aria-label^="地点 "]');
  expect(await pinButtons.count()).toBeLessThanOrEqual(400);
  expect(await clusters.count()).toBeLessThanOrEqual(160);
  await expect(canvas.getByText("100%")).toBeVisible();

  // 点聚合点放大：出现真实 pin，DOM 仍在预算内
  await clusters.first().click();
  await expect(canvas.getByText("100%")).toHaveCount(0);
  expect(await pinButtons.count()).toBeGreaterThan(0);
  expect(await pinButtons.count()).toBeLessThanOrEqual(400);

  // 适配回概览
  await canvas.getByRole("button", { name: "适配画布" }).click();
  await expect(clusters.first()).toBeVisible();
  expect(await pinButtons.count()).toBeLessThanOrEqual(400);
  expect(apiHits).toEqual([]);
});

test("作者建图：从 pin 开子图进得去、回得来，保存后地图图能看到新节点", async ({ page }) => {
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
  await page.getByLabel("世界名称").fill("建图测试");
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page).toHaveURL(/\/studio\/worlds\/[^/]+$/, { timeout: 10000 });

  // 世界主页：作者可以再开一张顶层地图
  await page.getByRole("button", { name: "新建地图" }).click();
  await page.getByLabel("地图名称").fill("外海航线");
  await page.getByLabel("尺度").selectOption({ label: "路线" });
  await page.getByRole("button", { name: "创建", exact: true }).click();
  await expect(page.getByRole("link", { name: /外海航线/ })).toBeVisible({ timeout: 8000 });

  await page.getByRole("link", { name: /世界图/ }).click();
  const canvas = page.getByRole("application", { name: "世界地图画布" });
  await page.getByRole("button", { name: "放地点" }).click();
  await canvas.click({ position: { x: 260, y: 220 } });
  await page.getByLabel("名称").fill("回声修复店");

  // 选中 pin 时检查器给出「创建子地图」；尺度默认区域，可改成城市
  await page.getByLabel("尺度").selectOption({ label: "城市" });
  await page.getByRole("button", { name: "创建子地图" }).click();
  await expect(page.getByText("尺度 · 城市")).toBeVisible();
  await expect(page.getByRole("button", { name: "世界图" })).toBeVisible();

  // 子图默认用地点名；进去后可以直接放地点
  await page.getByRole("button", { name: "放地点" }).click();
  await canvas.click({ position: { x: 240, y: 200 } });
  await page.getByLabel("名称").fill("柜台");
  await page.getByRole("button", { name: "保存地图" }).click();
  await expect(page.getByText("已保存", { exact: true })).toBeVisible({ timeout: 8000 });

  // 面包屑回到父图：父 pin 现在带子图入口
  await page.getByRole("button", { name: "世界图" }).click();
  await page.getByRole("button", { name: "地点 回声修复店" }).click();
  await expect(page.getByRole("button", { name: /进入子地图 · 回声修复店/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "创建子地图" })).toHaveCount(0);

  // 世界主页的地图图能看到新节点，点进去就是那张子图
  await page.getByRole("button", { name: "世界主页" }).click();
  const graph = page.getByRole("group", { name: "地图图" });
  await expect(graph.getByRole("button", { name: "打开地图 世界图" })).toBeVisible();
  await expect(graph.getByRole("button", { name: "打开地图 回声修复店" })).toBeVisible();
  await expect(graph.getByRole("button", { name: "打开地图 外海航线" })).toBeVisible();
  await graph.getByRole("button", { name: "打开地图 回声修复店" }).click();
  await expect(page.getByText("尺度 · 城市")).toBeVisible();
  await expect(page.getByRole("button", { name: "地点 柜台" })).toBeVisible();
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
  expect(downloaded.suggestedFilename()).toMatch(/\.axworld$/);
  const filePath = await downloaded.path();
  if (!filePath) throw new Error("世界包没有落到临时文件");
  // 导出现在是 `.axworld` zip 容器；用产品自己的解包器读回（与导入端同一份）
  const unpacked = unpackWorldArchive(new Uint8Array(await readFile(filePath)));
  if (!unpacked.ok) throw new Error(`世界包解不开：${'detail' in unpacked.error ? unpacked.error.detail : unpacked.error.code}`);
  const artifact = unpacked.data.artifact;
  expect(artifact.format).toBe("axiforge-world");
  expect(artifact.version).toBe(1);
  expect(artifact.world.title).toBe("雾港");
  const imageRef = artifact.world.maps[0]?.image;
  expect(imageRef).toMatch(/^assets\/.+\.png$/);
  // 底图字节必须真的在包里（只有引用，换台机器就是一张空画布）
  expect(unpacked.data.manifest.assets).toContain(imageRef!);
  expect(unpacked.data.assets[imageRef!]?.byteLength ?? 0).toBeGreaterThan(0);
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