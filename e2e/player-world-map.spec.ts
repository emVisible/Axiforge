/**
 * 阅读器世界地图面板的**界面闭环**（2026-12-14 补）：前面几条判据只到「取数函数」与「揭示写库」，
 * 没有一条证明「玩家真的能在播放器里看见世界地图、地图上真的会出现走过的地点」。
 *
 * 覆盖层打开时播放器**故意不响应推进键**（`if (overlay) return`，只认 Esc）——
 * 所以这条用例按玩家的真实动作走：开图 → 看到空态 → Esc 关掉 → 推进 → 第二拍再开图 → 地点在。
 *
 * `@map` 放在**第一拍**同时钉住 2026-12-14 修掉的缺口：开场那几条指令原先没走
 * `syncMapDirectives`，第一拍写 `@map open` 永远打不开地图。
 */
import { expect, test } from "@playwright/test";

const DESKTOP_MARKER_INIT = () => {
  (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
};

const SCRIPT = [
  "# 开场",
  "@map open",
  "雨停了。",
  "",
  "# 到港",
  "@map goto 灯塔",
  "@map open",
  "海风把雾吹散了一点。",
  "",
].join("\n");

test("播放器世界地图：开场空态 → 推进点亮 → 点开地点卡", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await page.addInitScript(DESKTOP_MARKER_INIT);
  await page.goto("/studio/projects?storage=memory", { waitUntil: "load" });

  await page.getByRole("button", { name: "新建剧本" }).click();
  await page.getByPlaceholder("剧本标题").fill("地图闭环");
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page).toHaveURL(/\/studio\/projects\/[^/]+$/, { timeout: 15000 });
  await page.waitForTimeout(800);

  // 剧本：全选替换掉模板的两拍，否则开播会先停在「故事从这里开始」
  await page.getByRole("tab", { name: "剧本", exact: true }).first().click();
  await page.locator(".cm-content").first().click();
  await page.keyboard.press("Meta+A");
  await page.keyboard.insertText(SCRIPT);
  await page.getByRole("button", { name: "保存剧本" }).click();
  await page.waitForTimeout(900);

  // 世界：一张图 + 一个点「灯塔」
  await page.getByRole("link", { name: "剧本列表" }).click();
  await page.getByRole("link", { name: "世界", exact: true }).click();
  await page.getByRole("button", { name: "新建世界" }).first().click();
  await page.getByLabel("世界名称").fill("闭环港");
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page.getByRole("heading", { name: "闭环港" })).toBeVisible({ timeout: 10000 });
  await page.getByRole("link", { name: /世界图/ }).click();
  const canvas = page.getByRole("application", { name: "世界地图画布" });
  await page.getByRole("button", { name: "放地点" }).click();
  await canvas.click({ position: { x: 260, y: 200 } });
  await page.getByLabel("名称").fill("灯塔");
  await page.getByRole("button", { name: "保存地图" }).click();
  await expect(page.getByText("已保存", { exact: true })).toBeVisible({ timeout: 8000 });

  await page.getByRole("button", { name: "世界主页" }).click();
  await page.getByLabel("绑定一个剧本").selectOption({ label: "地图闭环" });
  await page.getByRole("button", { name: "绑定", exact: true }).click();
  await expect(page.getByRole("button", { name: "地图闭环" })).toBeVisible();

  // 开播：第 1 拍就打开地图
  await page.getByRole("link", { name: "剧本", exact: true }).click();
  await page.getByText("地图闭环").first().click();
  await page.getByRole("link", { name: "试玩" }).first().click();
  await expect(page.getByText("走过的地方会点亮")).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("还没有发现任何地点")).toBeVisible();

  // 关图推进到第 2 拍：goto 揭示后自己再把图打开
  await page.keyboard.press("Escape");
  await expect(page.getByText("还没有发现任何地点")).toBeHidden();
  // 关闭后等键盘监听重绑：上一帧的 handler 还认为 overlay 开着，会把这次 Space 吞掉
  await page.waitForTimeout(300);
  await page.keyboard.press("Space");
  await page.waitForTimeout(1500);
  await expect(page.getByText("走过的地方会点亮")).toBeVisible({ timeout: 10000 });

  const lighthouse = page.getByRole("button", { name: "灯塔" });
  await expect(lighthouse).toBeVisible({ timeout: 8000 });
  await lighthouse.click();
  await expect(page.getByText("还没有写这个地点的摘要。")).toBeVisible();

  /*
   * M 键：原先判据是 `pkg.world`（旧模型），绑了 V2 世界的工程按 M 毫无反应。
   * 现在打开哪个面板交给 PlayerMapLayer 判，快捷键只看工程加载好没有。
   */
  await page.keyboard.press("Escape");
  await expect(page.getByText("走过的地方会点亮")).toBeHidden();
  await page.waitForTimeout(300);
  await page.keyboard.press("m");
  await expect(page.getByText("走过的地方会点亮")).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole("button", { name: "灯塔" })).toBeVisible();
});

