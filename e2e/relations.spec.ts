import { expect, test } from "@playwright/test";

/**
 * V15 关系台：作者定义维度与单向关系 → 保存 → 重进读到 → 玩家关系页展示。
 * 走桌面本地库（`?storage=memory`），因此只在无后端那套配置里跑。
 */
const DESKTOP_MARKER_INIT = () => {
  (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
};

test("关系台：建关系对 → 保存 → 重进回读 → 关系页展示", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await page.addInitScript(DESKTOP_MARKER_INIT);
  await page.goto("/studio/projects?storage=memory", { waitUntil: "load" });
  await page.getByRole("button", { name: "新建剧本" }).click();
  await page.getByPlaceholder("剧本标题").fill("关系台回读");
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page).toHaveURL(/\/studio\/projects\/[^/]+$/, { timeout: 10000 });

  await page.getByRole("link", { name: "角色" }).click();
  await page.getByRole("link", { name: "创建角色" }).first().click();
  await page.getByRole("button", { name: /英雄/ }).first().click();
  const customToggleOf = (labelText: string) =>
    page
      .locator(`label:text-is("${labelText}")`)
      .locator("xpath=following-sibling::button");
  await customToggleOf("概括").click();
  await page.getByRole("textbox", { name: "概括", exact: true }).fill("测试角色");
  await page.getByPlaceholder("角色如何称呼").fill("凛");
  await page.getByRole("button", { name: "保存角色" }).click();
  await expect(page).toHaveURL(/\/studio\/characters\/mine$/, { timeout: 8000 });

  await page.getByRole("link", { name: "剧本" }).click();
  await page.getByText("关系台回读").first().click();
  await page.getByRole("button", { name: /角色\s*0/ }).first().click();
  await page.getByPlaceholder("搜索角色（公开 + 我的）...").fill("凛");
  await page.getByRole("button", { name: /凛/ }).first().click();
  await expect(page.getByRole("button", { name: /角色\s*1/ })).toBeVisible({ timeout: 8000 });

  await page.getByRole("tab", { name: "关系", exact: true }).click();
  await expect(page.getByRole("heading", { name: "关系台" })).toBeVisible();
  await page.getByRole("button", { name: "编辑维度 亲近" }).click();
  await expect(page.getByRole("dialog", { name: "编辑维度 亲近" })).toBeVisible();
  await expect(page.getByRole("spinbutton", { name: "最大值", exact: true })).toHaveValue("5");
  await page.getByRole("button", { name: "完成", exact: true }).click();
  await page.getByTitle("建立 凛 → 玩家").click();
  await page.getByRole("button", { name: "建立关系" }).click();
  await page.getByRole("slider", { name: "凛 对 玩家 的亲近" }).fill("4");
  await page.getByRole("slider", { name: "凛 对 玩家 的信任" }).fill("3");
  await expect(page.getByText("留意").first()).toBeVisible();
  await page.getByRole("button", { name: "保存关系" }).click();
  await expect(page.getByText("已保存", { exact: true })).toBeVisible({ timeout: 8000 });

  await page.getByRole("link", { name: "剧本列表" }).click();
  await page.getByText("关系台回读").first().click();
  await page.getByRole("tab", { name: "关系", exact: true }).click();
  await expect(page.getByTitle("凛 → 玩家：信任")).toBeVisible({ timeout: 8000 });
  await page.getByTitle("凛 → 玩家：信任").click();
  await expect(page.getByRole("slider", { name: "凛 对 玩家 的亲近" })).toHaveValue("4");
  await expect(page.getByRole("slider", { name: "凛 对 玩家 的信任" })).toHaveValue("3");

  const graphNode = page.locator('g[aria-label="拖拽节点 凛"]');
  await graphNode.scrollIntoViewIfNeeded();
  const graphBox = await graphNode.boundingBox();
  if (graphBox) {
    await page.mouse.move(graphBox.x + graphBox.width / 2, graphBox.y + graphBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(graphBox.x + graphBox.width / 2 + 24, graphBox.y + graphBox.height / 2 + 12, { steps: 5 });
    await page.mouse.up();
    await expect(page.getByRole("button", { name: "重置布局" })).toBeVisible();
  }
});

test("官方教程：关系变化 → 关系页 → 阈值结局", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await page.addInitScript(DESKTOP_MARKER_INIT);
  await page.goto("/tutorials/echo?storage=memory", { waitUntil: "load" });
  await expect(page).toHaveURL(/\/studio\/projects\/[^/]+$/, { timeout: 15000 });
  await page.getByRole("toolbar").getByRole("link", { name: "试玩" }).click();

  const advanceToChoice = async (label: string) => {
    const choice = page.getByRole("button", { name: label });
    for (let i = 0; i < 30 && !(await choice.isVisible().catch(() => false)); i += 1) {
      await page.keyboard.press("Space");
      await page.waitForTimeout(120);
    }
    await expect(choice).toBeVisible({ timeout: 8000 });
    return choice;
  };
  const clickThrough = async (label: string) => {
    await (await advanceToChoice(label)).click();
  };

  await clickThrough("走进店里");
  await clickThrough("先看看柜台上的旧物");
  await clickThrough("问铃铛为什么留着");

  const repair = await advanceToChoice("请她修复这盘录音带");
  await repair.click();
  await expect(page.getByText("修好它要一点时间。你可以在店里等。")).toBeVisible({
    timeout: 8000,
  });

  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "关系", exact: true }).click();
  await expect(page.getByText("TA 对你")).toBeVisible();
  await expect(page.getByText("留意", { exact: true })).toBeVisible();
  await expect(page.getByText("最近：信任 +1")).toBeVisible();
  await page.keyboard.press("Escape");

  const ending = page.getByText("回声再启", { exact: true });
  for (let i = 0; i < 12 && !(await ending.isVisible().catch(() => false)); i += 1) {
    await page.keyboard.press("Space");
    await page.waitForTimeout(150);
  }
  await expect(ending).toBeVisible({ timeout: 8000 });
});
