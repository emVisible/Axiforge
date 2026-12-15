/**
 * `.axsp` 世界快照的**界面路径**判据（2026-12-06 的 storage 层判据只覆盖到调用边界）。
 *
 * 单测证明的是 `exportProjectAsAxsp(provider, id, { world })` 能装能取；这里必须证明
 * **编辑器上的「导出」按钮自己会把绑定世界装进去**——否则用户点导出、包却没有世界，
 * 而所有单测都是绿的。
 */
import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { unpackAxsp } from "@axiforge/editor-core";

const DESKTOP_MARKER_INIT = () => {
  (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
};

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl2nWQAAAAASUVORK5CYII=",
  "base64",
);

test("导出 .axsp 会带上绑定世界的快照", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await page.addInitScript(DESKTOP_MARKER_INIT);
  /*
   * 全程只走客户端跳转。`?storage=memory` 每页新建一个 provider（模块级单例按页面活），
   * 一次 `page.goto` 整页重载就会把刚建的世界与绑定一起丢掉。
   */
  await page.goto("/studio/projects?storage=memory", { waitUntil: "load" });

  // 1. 建工程
  await page.getByRole("button", { name: "新建剧本" }).click();
  await page.getByPlaceholder("剧本标题").fill("带世界的导出");
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page).toHaveURL(/\/studio\/projects\/[^/]+$/, { timeout: 10000 });

  // 2. 建世界 + 一张地图 + 两个点 + 一条线
  await page.getByRole("link", { name: "剧本列表" }).click();
  await page.getByRole("link", { name: "世界", exact: true }).click();
  await page.getByRole("button", { name: "新建世界" }).first().click();
  await page.getByLabel("世界名称").fill("快照港");
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page.getByRole("heading", { name: "快照港" })).toBeVisible({ timeout: 10000 });

  await page.getByRole("link", { name: /世界图/ }).click();
  const canvas = page.getByRole("application", { name: "世界地图画布" });
  await page.getByRole("button", { name: "地图设置" }).click();
  await page.getByLabel("地图名称").fill("快照总图");
  await page.getByRole("dialog").locator('input[type="file"]').setInputFiles({
    name: "map.png",
    mimeType: "image/png",
    buffer: PNG,
  });
  await page.getByRole("button", { name: "应用设置" }).click();
  await page.getByRole("button", { name: "放地点" }).click();
  await canvas.click({ position: { x: 200, y: 160 } });
  await page.getByLabel("名称").fill("灯塔");
  await page.getByRole("button", { name: "放地点" }).click();
  await canvas.click({ position: { x: 480, y: 300 } });
  await page.getByLabel("名称").fill("仓库");
  await page.getByRole("button", { name: "连线" }).click();
  await page.getByRole("button", { name: "地点 灯塔" }).click();
  await page.getByRole("button", { name: "地点 仓库" }).click();
  await page.getByRole("button", { name: "保存地图" }).click();
  await expect(page.getByText("已保存", { exact: true })).toBeVisible({ timeout: 8000 });

  // 3. 绑定工程
  await page.getByRole("button", { name: "世界主页" }).click();
  await page.getByLabel("绑定一个剧本").selectOption({ label: "带世界的导出" });
  await page.getByRole("button", { name: "绑定", exact: true }).click();
  await expect(page.getByRole("button", { name: "带世界的导出" })).toBeVisible();

  // 4. 回列表点工程卡（客户端跳转）→ 编辑器工具栏「导出」
  await page.getByRole("link", { name: "剧本", exact: true }).click();
  await page.getByText("带世界的导出").first().click();
  await expect(page).toHaveURL(/\/studio\/projects\/[^/]+$/, { timeout: 10000 });
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出", exact: true }).click();
  const filePath = await (await downloadPromise).path();
  if (!filePath) throw new Error("导出没有落到临时文件");

  /*
   * 用产品自己的解包器读，而不是在测试里另开一套 zip 解析：
   * 判据要与导入端吃的是同一个结构，否则「测试里看得见、导入时看不见」也会绿。
   */
  const unpacked = unpackAxsp(new Uint8Array(await readFile(filePath)));
  if (!unpacked.ok) throw new Error(`导出的包解不开：${unpacked.error.code}`);
  expect(unpacked.data.world?.world.title).toBe("快照港");
  expect(unpacked.data.world?.world.maps[0]?.pins).toHaveLength(2);
  expect(unpacked.data.manifest.world).toBe(unpacked.data.world?.world.id);

  /*
   * 只有 JSON 跟着走是不够的：底图字节必须也在包里，否则跨机导入看到的是空画布。
   * 这一格此前确实漏着——工程侧的 `collectAssetRefs` 不认识世界地图的素材。
   */
  const bgRef = unpacked.data.world?.world.maps[0]?.image;
  expect(bgRef).toBeTruthy();
  expect(Object.keys(unpacked.data.assets)).toContain(bgRef!);
  expect(unpacked.data.assets[bgRef!]?.byteLength ?? 0).toBeGreaterThan(0);
});
