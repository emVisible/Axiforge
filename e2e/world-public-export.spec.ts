/**
 * 公开导出（V23 地基）的界面通路：
 * 世界主页的「导出公开版」拿到的包里**没有** secret pin 与只挂在它的实体；
 * 「导出世界包」那份完整保留。两件事都要走真按钮才算数。
 */
import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { unpackWorldArchive } from "@axiforge/editor-core";

const DESKTOP_MARKER_INIT = () => {
  (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
};

test("导出公开版：秘密地点不进包，完整导出仍保留", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await page.addInitScript(DESKTOP_MARKER_INIT);
  await page.goto("/studio/worlds?storage=memory", { waitUntil: "load" });

  await page.getByRole("button", { name: "新建世界" }).first().click();
  await page.getByLabel("世界名称").fill("雾港公开");
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page.getByRole("heading", { name: "雾港公开" })).toBeVisible({ timeout: 10000 });

  await page.getByRole("link", { name: /世界图/ }).click();
  const canvas = page.getByRole("application", { name: "世界地图画布" });
  await page.getByRole("button", { name: "放地点" }).click();
  await canvas.click({ position: { x: 220, y: 180 } });
  await page.getByLabel("名称").fill("灯塔");
  await page.getByRole("button", { name: "放地点" }).click();
  await canvas.click({ position: { x: 480, y: 300 } });
  await page.getByLabel("名称").fill("暗巷");
  await page.getByRole("button", { name: "秘密", exact: true }).click();
  await page.getByRole("button", { name: "保存地图" }).click();
  await expect(page.getByText("已保存", { exact: true })).toBeVisible({ timeout: 8000 });

  await page.getByRole("button", { name: "世界主页" }).click();
  await expect(page.getByText("2 个 pin", { exact: false })).toBeVisible();

  // 公开版
  const publicDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出公开版" }).click();
  const publicFile = await publicDownload;
  expect(publicFile.suggestedFilename()).toMatch(/公开版\.axworld$/);
  const publicPath = await publicFile.path();
  if (!publicPath) throw new Error("公开版没有落盘");
  const publicUnpacked = unpackWorldArchive(new Uint8Array(await readFile(publicPath)));
  if (!publicUnpacked.ok) throw new Error(`公开版解不开：${'detail' in publicUnpacked.error ? publicUnpacked.error.detail : publicUnpacked.error.code}`);
  const publicArtifact = publicUnpacked.data.artifact;
  expect(publicArtifact.world.access).toBe("public");
  expect(publicArtifact.world.maps[0]?.pins).toHaveLength(1);
  expect(publicArtifact.world.entities.map((e) => e.name)).not.toContain("暗巷");
  // 作者要能看到公开版剥掉了什么，而不是只能自己去翻导出文件
  await expect(page.getByRole("status")).toContainText("已隐藏 1 个非公开地点");

  // 完整版
  const fullDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出世界包" }).click();
  const fullPath = await (await fullDownload).path();
  if (!fullPath) throw new Error("完整版没有落盘");
  const fullUnpacked = unpackWorldArchive(new Uint8Array(await readFile(fullPath)));
  if (!fullUnpacked.ok) throw new Error(`完整版解不开：${'detail' in fullUnpacked.error ? fullUnpacked.error.detail : fullUnpacked.error.code}`);
  const fullArtifact = fullUnpacked.data.artifact;
  expect(fullArtifact.world.access).toBe("private");
  expect(fullArtifact.world.maps[0]?.pins).toHaveLength(2);

  // 公开版能被另一个库（另一台机器）导入，拿到的世界里只有公开内容
  const receiver = await page.context().browser()!.newContext();
  const receiverPage = await receiver.newPage();
  await receiverPage.addInitScript(DESKTOP_MARKER_INIT);
  await receiverPage.goto("/studio/worlds?storage=memory", { waitUntil: "load" });
  const chooser = receiverPage.waitForEvent("filechooser");
  await receiverPage.getByRole("button", { name: "导入世界包" }).click();
  await (await chooser).setFiles(publicPath);
  await expect(receiverPage).toHaveURL(/\/studio\/worlds\/[^/]+$/, { timeout: 15000 });
  await expect(receiverPage.getByText("公开", { exact: true })).toBeVisible();
  await expect(receiverPage.getByText("1 个 pin", { exact: false }).first()).toBeVisible();
  await expect(receiverPage.getByText("灯塔").first()).toBeVisible();
  await expect(receiverPage.getByText("暗巷")).toHaveCount(0);
  await receiver.close();
});

test("旧 JSON 世界包导入：包里没带的图要说出来", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await page.addInitScript(DESKTOP_MARKER_INIT);

  // 旧 `.axworld.json` 只带引用不带字节：导入后地图底图会缺，必须说出来
  const legacy = {
    format: "axiforge-world",
    version: 1,
    world: {
      version: 2,
      id: "world:legacy-missing",
      title: "旧包世界",
      logline: "只带引用、不带图。",
      access: "public",
      canon: { status: "draft", era: null },
      entities: [],
      maps: [
        {
          id: "map:world",
          title: "旧总图",
          scale: "world",
          parentMapId: null,
          variantOf: null,
          image: "assets/missing.png",
          source: "upload",
          defaultZoom: 1,
          lenses: [
            {
              id: "lens:physical",
              name: "地理",
              kind: "physical",
              layers: [
                { id: "layer:base", name: "底图", visible: true, image: null, opacity: 1 },
              ],
              legend: null,
            },
          ],
          activeLensId: "lens:physical",
          pins: [],
          routes: [],
        },
      ],
      stories: [],
    },
  };

  await page.goto("/studio/worlds?storage=memory", { waitUntil: "load" });
  const dialogs: string[] = [];
  page.on("dialog", (dialog) => {
    dialogs.push(dialog.message());
    void dialog.dismiss();
  });
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "导入世界包" }).click();
  await (await chooser).setFiles({
    name: "legacy.axworld.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(legacy), "utf8"),
  });
  await expect(page).toHaveURL(/\/studio\/worlds\/[^/]+$/, { timeout: 15000 });
  expect(dialogs.join("\n")).toContain("张图不在包里");
});
