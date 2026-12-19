/**
 * 公开世界页（V23 读者入口）的界面闭环。
 *
 * 一份带秘密地点与故事的世界包，经「导入世界包」进本地库，再从世界主页的「公开页」
 * 走真链接进入读者页：默认只见公开地点与公开词条；从起点探索按公开路线揭示；
 * 切换地图写进可分享的 `?map=`；分享按钮复制当前地址；整页没有工作室侧栏。
 * 另一条：私有世界从同一入口进公开页，整页不展示任何世界内容。
 */
import { expect, test, type Page } from "@playwright/test";

const DESKTOP_MARKER_INIT = () => {
  (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
};

function entity(id: string, kind: string, name: string, summary: string) {
  return {
    id,
    kind,
    subtype: null,
    name,
    summary,
    body: "",
    tags: [],
    color: null,
    refs: {},
    audio: {},
    unlockCondition: null,
    icon: null,
  };
}

function pin(
  id: string,
  entityId: string,
  x: number,
  y: number,
  visibility: "reader" | "secret",
) {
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
    visibility,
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

function worldFixture(id: string, title: string, access: "public" | "private") {
  return {
    version: 2,
    id,
    title,
    logline: "潮声里有一座只给迷路的人看的港口。",
    access,
    canon: { status: "canon", era: null },
    entities: [
      entity("place:lighthouse", "place", "灯塔", "港口最高的灯塔。"),
      entity("place:wharf", "place", "码头", "夜里还有人卸货。"),
      entity("faction:tide", "faction", "潮汐会", "港口的旧势力。"),
      entity("place:alley", "place", "暗巷", "只有作者知道。"),
    ],
    maps: [
      {
        id: "map:world",
        title: "雾港总图",
        scale: "world",
        parentMapId: null,
        variantOf: null,
        image: null,
        source: "blank",
        defaultZoom: 1,
        lenses: [lens()],
        activeLensId: "lens:physical",
        pins: [
          pin("pin:lighthouse", "place:lighthouse", 0.3, 0.35, "reader"),
          pin("pin:wharf", "place:wharf", 0.62, 0.55, "reader"),
          pin("pin:alley", "place:alley", 0.75, 0.3, "secret"),
        ],
        routes: [
          { id: "route:road", fromPinId: "pin:lighthouse", toPinId: "pin:wharf", kind: "road" },
          {
            id: "route:secret",
            fromPinId: "pin:wharf",
            toPinId: "pin:alley",
            kind: "path",
            visibility: "secret",
          },
        ],
      },
      {
        id: "map:district",
        title: "港区",
        scale: "city",
        parentMapId: "map:world",
        variantOf: null,
        image: null,
        source: "blank",
        defaultZoom: 1,
        lenses: [lens()],
        activeLensId: "lens:physical",
        pins: [pin("pin:wharf-2", "place:wharf", 0.4, 0.5, "reader")],
        routes: [],
      },
    ],
    stories: [{ projectId: "proj:letter", title: "雾港来信", summary: "一封寄不到的信。" }],
  };
}

async function importWorld(page: Page, world: ReturnType<typeof worldFixture>) {
  await page.goto("/studio/worlds?storage=memory", { waitUntil: "load" });
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "导入世界包" }).click();
  await (await chooser).setFiles({
    name: "public-world.axworld.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({ format: "axiforge-world", version: 1, world }),
      "utf8",
    ),
  });
  await expect(page).toHaveURL(/\/studio\/worlds\/[^/]+$/, { timeout: 15000 });
}

test("公开世界页：只见公开内容、从起点探索揭示、切换地图、分享链接且无工作室壳", async ({
  page,
  context,
}) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(DESKTOP_MARKER_INIT);
  const apiHits: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/api/v1/")) apiHits.push(path);
  });

  await importWorld(page, worldFixture("world:public-page", "雾港", "public"));
  await expect(page.getByRole("heading", { name: "雾港", level: 1 })).toBeVisible({ timeout: 10000 });

  // 世界主页的「公开页」入口就是读者页
  await page.getByRole("link", { name: "公开页" }).click();
  await expect(page).toHaveURL(/\/worlds\/world%3Apublic-page$/);
  await expect(page.getByRole("heading", { name: "雾港", level: 1 })).toBeVisible();
  await expect(page.getByText("潮声里有一座只给迷路的人看的港口。")).toBeVisible();

  // 默认全部公开地点可见；秘密地点从 pin 与词条目录里都不出现
  await expect(page.getByRole("button", { name: "地点 灯塔" })).toBeVisible();
  await expect(page.getByRole("button", { name: "地点 码头" })).toBeVisible();
  await expect(page.getByRole("button", { name: "地点 暗巷" })).toHaveCount(0);
  await expect(page.getByText("暗巷")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "潮汐会" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "雾港来信" })).toBeVisible();
  await expect(page.getByRole("link", { name: "开始阅读" })).toBeVisible();

  // 读者页不挂工作室侧栏
  await expect(page.getByRole("link", { name: "剧本列表" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "世界", exact: true })).toHaveCount(0);

  // 分享：复制当前地址
  await page.getByRole("button", { name: "分享" }).click();
  await expect(page.getByText("已复制链接")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());

  // 从起点探索：只露起点；点开起点后沿公开路线揭示码头
  await page.getByRole("button", { name: "从起点探索" }).click();
  await expect(page.getByRole("button", { name: "地点 灯塔" })).toBeVisible();
  await expect(page.getByRole("button", { name: "地点 码头" })).toHaveCount(0);
  await page.getByRole("button", { name: "地点 灯塔" }).click();
  const placeCard = page.locator('aside[aria-label="地点卡"]');
  await expect(placeCard.getByRole("heading", { name: "灯塔" })).toBeVisible();
  await expect(page.getByRole("button", { name: "地点 码头" })).toBeVisible();
  await expect(page.getByText("已发现 2 处")).toBeVisible();

  // 切换地图：URL 写进 ?map=（可分享）；新地图按自己的起点开始
  await page.getByRole("button", { name: "港区", exact: true }).click();
  await expect(page).toHaveURL(/map=map%3Adistrict/);
  await expect(page.getByRole("heading", { name: "港区", level: 3 })).toBeVisible();
  await expect(page.getByText("尺度 · 城市")).toBeVisible();
  await expect(page.getByRole("button", { name: "地点 码头" })).toBeVisible();
  await expect(page.getByRole("button", { name: "地点 灯塔" })).toHaveCount(0);

  expect(apiHits).toEqual([]);
});

test("公开世界页：私有世界整页不展示内容，给作者回主页的入口", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await page.addInitScript(DESKTOP_MARKER_INIT);

  await importWorld(page, worldFixture("world:private-page", "未公开的世界", "private"));
  await expect(page.getByRole("heading", { name: "未公开的世界", level: 1 })).toBeVisible({
    timeout: 10000,
  });

  await page.getByRole("link", { name: "公开页" }).click();
  await expect(page).toHaveURL(/\/worlds\/world%3Aprivate-page$/);
  await expect(page.getByRole("heading", { name: "这个世界还没有公开" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "未公开的世界" })).toHaveCount(0);
  await expect(page.getByText("灯塔")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^地点 / })).toHaveCount(0);

  await page.getByRole("link", { name: "打开世界主页" }).click();
  await expect(page).toHaveURL(/\/studio\/worlds\/world%3Aprivate-page$/);
  await expect(page.getByRole("heading", { name: "未公开的世界", level: 1 })).toBeVisible();
});
