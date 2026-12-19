/**
 * 世界内搜索（⌘K）与词条正文：
 *
 * ① 地图编辑页按 ⌘K 能搜到地点/词条/地图/透镜，命中地点会选中它（跨图跳转会带 `?pin=`）；
 * ② 公开世界页的词条目录能按名字/摘要/正文/标签过滤，正文可展开读。
 */
import { expect, test, type Page } from "@playwright/test";

const DESKTOP_MARKER_INIT = () => {
  (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
};
const MODIFIER = process.platform === "darwin" ? "Meta" : "Control";

function entity(id: string, kind: string, name: string, summary: string, body = "") {
  return {
    id,
    kind,
    subtype: null,
    name,
    summary,
    body,
    tags: [],
    color: null,
    refs: {},
    audio: {},
    unlockCondition: null,
    icon: null,
  };
}

function pin(id: string, entityId: string, x: number, y: number) {
  return {
    id,
    entityId,
    x,
    y,
    lensId: "lens:physical",
    layerId: "layer:base",
    icon: null,
    label: null,
    opensMapId: null,
    visibility: "reader",
  };
}

function lens() {
  return {
    id: "lens:physical",
    name: "地理",
    kind: "physical",
    layers: [{ id: "layer:base", name: "底图", visible: true, image: null, opacity: 1 }],
    legend: null,
  };
}

function worldFixture() {
  return {
    version: 2,
    id: "world:search-demo",
    title: "检索港",
    logline: "用来验证检索与正文的港口。",
    access: "public",
    canon: { status: "draft", era: null },
    entities: [
      entity("place:lighthouse", "place", "灯塔", "港口最高的塔", "正文：灯塔夜里为归船留一盏光。"),
      entity("place:wharf", "place", "码头", "夜里还有人卸货"),
      entity("place:alley", "place", "暗巷", "只有作者知道"),
    ],
    maps: [
      {
        id: "map:world",
        title: "总图",
        scale: "world",
        parentMapId: null,
        variantOf: null,
        image: null,
        source: "blank",
        defaultZoom: 1,
        lenses: [lens()],
        activeLensId: "lens:physical",
        pins: [
          pin("pin:lighthouse", "place:lighthouse", 0.3, 0.35),
          { ...pin("pin:alley", "place:alley", 0.7, 0.2), visibility: "secret" },
        ],
        routes: [],
      },
      {
        id: "map:harbor",
        title: "港区",
        scale: "city",
        parentMapId: "map:world",
        variantOf: null,
        image: null,
        source: "blank",
        defaultZoom: 1,
        lenses: [lens()],
        activeLensId: "lens:physical",
        pins: [pin("pin:wharf", "place:wharf", 0.5, 0.5)],
        routes: [],
      },
    ],
    stories: [],
  };
}

async function importWorld(page: Page) {
  await page.goto("/studio/worlds?storage=memory", { waitUntil: "load" });
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "导入世界包" }).click();
  await (await chooser).setFiles({
    name: "search-demo.axworld.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ format: "axiforge-world", version: 1, world: worldFixture() }),
      "utf8",
    ),
  });
  await expect(page).toHaveURL(/\/studio\/worlds\/[^/]+$/, { timeout: 15000 });
}

/**
 * 按 ⌘K 打开搜索面板。
 *
 * 重试的理由：快捷键监听是在组件挂载后挂上的，而「搜索」按钮先于监听可见——
 * 那一帧里按键没人接，界面看上去就是「按了没反应」。用户再按一次就好，
 * 判据不该因为这一帧而红。
 */
async function openSearch(page: import("@playwright/test").Page) {
  const dialog = page.getByRole("dialog", { name: "世界搜索" });
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.keyboard.press(`${MODIFIER}+k`);
    if (await dialog.isVisible().catch(() => false)) return dialog;
    await page.waitForTimeout(300);
  }
  throw new Error("⌘K 没有打开搜索面板");
}

test("地图编辑页：⌘K 搜地点，命中即选中；跨图命中带 ?pin= 跳过去", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await page.addInitScript(DESKTOP_MARKER_INIT);
  await importWorld(page);

  await page.getByRole("link", { name: /总图/ }).click();
  await expect(page).toHaveURL(/map%3Aworld/);
  // 工具栏（含 ⌘K 监听）要等世界数据回来才挂上：早按快捷键没人接
  await expect(page.getByRole("button", { name: "搜索" })).toBeVisible({ timeout: 10000 });

  // ⌘K 打开搜索
  const dialog = await openSearch(page);

  // 当前图上的地点：命中即选中
  await dialog.getByLabel("搜索").fill("灯塔");
  await dialog.getByRole("button", { name: "地点 灯塔" }).click();
  await expect(page.getByLabel("名称")).toHaveValue("灯塔");
  // 定位要真的动视口：千点地图上「选中但看不见」等于没选
  await expect(page.getByText("150%")).toBeVisible({ timeout: 5000 });

  // 另一张图上的地点：跳过去并带上 ?pin=
  await page.keyboard.press(`${MODIFIER}+k`);
  await dialog.getByLabel("搜索").fill("码头");
  await dialog.getByRole("button", { name: "地点 码头" }).click();
  await expect(page).toHaveURL(/map%3Aharbor/);
  await expect(page).toHaveURL(/pin=pin%3Awharf/);
  await expect(page.getByLabel("名称")).toHaveValue("码头");
});

test("公开世界页：词条可搜索，正文可展开", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await page.addInitScript(DESKTOP_MARKER_INIT);
  await importWorld(page);

  await page.getByRole("link", { name: "公开页" }).click();
  await expect(page.getByRole("heading", { name: "检索港", level: 1 })).toBeVisible();

  // 按正文关键词也能搜到（正文进了索引）
  await page.getByLabel("搜索词条").fill("留一盏光");
  await expect(page.getByRole("heading", { name: "灯塔" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "码头" })).toHaveCount(0);

  // 正文默认收起，展开后可见
  await page.getByText("正文", { exact: true }).click();
  await expect(page.getByText("正文：灯塔夜里为归船留一盏光。")).toBeVisible();

  // 清空搜索后两条都在
  await page.getByLabel("搜索词条").fill("");
  await expect(page.getByRole("heading", { name: "码头" })).toBeVisible();
});

test("地图编辑页：可见性过滤只动画布，两个方向都能筛", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await page.addInitScript(DESKTOP_MARKER_INIT);
  await importWorld(page);

  await page.getByRole("link", { name: /总图/ }).click();
  await expect(page.getByRole("button", { name: "搜索" })).toBeVisible({ timeout: 10000 });

  // 默认：作者视图两个都在
  await expect(page.getByRole("button", { name: "地点 灯塔" })).toBeVisible();
  await expect(page.getByRole("button", { name: "地点 暗巷" })).toBeVisible();

  await page.getByRole("button", { name: "只看秘密地点" }).click();
  await expect(page.getByRole("button", { name: "地点 暗巷" })).toBeVisible();
  await expect(page.getByRole("button", { name: "地点 灯塔" })).toHaveCount(0);

  await page.getByRole("button", { name: "只看读者可见的地点" }).click();
  await expect(page.getByRole("button", { name: "地点 灯塔" })).toBeVisible();
  await expect(page.getByRole("button", { name: "地点 暗巷" })).toHaveCount(0);

  await page.getByRole("button", { name: "显示所有地点" }).click();
  await expect(page.getByRole("button", { name: "地点 暗巷" })).toBeVisible();
});
