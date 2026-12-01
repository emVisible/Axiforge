import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("稿本：建章、正文、引用、批注、快照、保存后回读", async ({ page }) => {
  test.skip(
    process.env.E2E_PROFILE !== "no-backend",
    "桌面本地路径的判据，浏览器套另有基线条",
  );
  await page.addInitScript(() => {
    (window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = {};
  });
  await page.goto("/studio/projects?storage=memory", { waitUntil: "load" });
  await page.getByRole("button", { name: "新建剧本" }).click();
  await page.getByPlaceholder("剧本标题").fill("稿本验证");
  await page.getByRole("button", { name: "创建" }).click();
  await expect(page).toHaveURL(/\/studio\/projects\/[^/]+$/, { timeout: 8000 });

  await page.getByRole("tab", { name: "稿本", exact: true }).click();
  await page.getByRole("button", { name: "建立稿本" }).click();
  await page.getByLabel("章节标题").fill("第一章 · 雨停");
  await page.getByLabel("章节正文").fill("雨停以后，她推门进来。\n门边的黄铜铃还挂着水汽。");

  await page.getByLabel("选择引用").selectOption({ label: "舞台 · 主场景" });
  await page.getByRole("button", { name: "添加引用" }).click();
  await expect(page.getByRole("button", { name: /移除引用/ })).toBeVisible();

  await page.getByLabel("新批注").fill("这里让铃声响一下");
  await page.getByRole("button", { name: "添加批注" }).click();
  await expect(page.getByText("这里让铃声响一下")).toBeVisible();

  await page.getByRole("button", { name: "存快照" }).first().click();
  await expect(page.getByText("快照", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "添加章节" }).click();
  await expect(page.getByText("第 2 章")).toBeVisible();

  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.getByText("稿本已保存")).toBeVisible();

  await page.getByRole("link", { name: "剧本列表" }).click();
  await expect(page.getByText("稿本验证").first()).toBeVisible({ timeout: 8000 });
  await page.getByText("稿本验证").first().click();
  await expect(page).toHaveURL(/\/studio\/projects\/[^/]+$/, { timeout: 8000 });
  await page.getByRole("tab", { name: "稿本", exact: true }).click();

  await expect(page.getByLabel("章节正文")).toHaveValue(/雨停以后/);
  await expect(page.getByLabel("章节标题")).toHaveValue("第一章 · 雨停");
  await expect(page.getByText("这里让铃声响一下")).toBeVisible();
  await expect(page.getByText("第 2 章")).toBeVisible();

  const markdown = [
    "# 第一章 长稿",
    "长篇第一章正文。",
    "第二段仍然在第一章里。",
    "# 第二章 回声",
    "长篇第二章正文。",
    "# 第三章 远行",
    "长篇第三章正文。",
  ].join("\n");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByLabel("导入稿本文件").setInputFiles({
    name: "长稿.md",
    mimeType: "text/markdown",
    buffer: Buffer.from(markdown),
  });
  await expect(page.getByText("第二章 回声")).toBeVisible();
  await expect(page.getByLabel("章节标题")).toHaveValue("第一章 长稿");
  await expect(page.getByLabel("章节正文")).toHaveValue(/长篇第一章正文/);

  await page.getByLabel("搜索稿本").fill("回声");
  await expect(page.getByText("章节 · 1")).toBeVisible();
  await expect(page.getByText("第二章 回声")).toBeVisible();
  await page.getByLabel("搜索稿本").fill("");

  await page.getByText("第二章 回声").click();
  await page.getByRole("button", { name: "上移章节" }).click();
  const outlineTitles = await page.locator("aside button").evaluateAll((nodes) =>
    nodes
      .map((node) => node.textContent?.trim() ?? "")
      .filter((text) => text.startsWith("第")),
  );
  expect(outlineTitles[0]?.startsWith("第二章 回声")).toBe(true);

  await expect(page.getByLabel("保存状态")).toHaveText("已保存", { timeout: 5000 });

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "导出 Markdown" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("稿本验证.md");
  const exportPath = await download.path();
  expect(exportPath).toBeTruthy();
  const exported = await readFile(exportPath!, "utf8");
  expect(exported).toContain("# 第二章 回声");
  expect(exported).toContain("长篇第二章正文。");

  await page.getByRole("link", { name: "剧本列表" }).click();
  await page.getByText("稿本验证").first().click();
  await page.getByRole("tab", { name: "稿本", exact: true }).click();
  await expect(page.getByLabel("章节标题")).toHaveValue("第二章 回声");
  await expect(page.getByLabel("章节正文")).toHaveValue(/长篇第二章正文/);

  // 防抖窗口内切走也不能丢：卸载时冲刷一次
  await page.getByLabel("章节正文").fill("切视图前的最后一笔。");
  await expect(page.getByLabel("保存状态")).toHaveText("等待自动保存");
  await page.getByRole("link", { name: "剧本列表" }).click();
  await expect(page.getByText("稿本验证").first()).toBeVisible({ timeout: 8000 });
  await page.waitForTimeout(150);
  await page.getByText("稿本验证").first().click();
  await page.getByRole("tab", { name: "稿本", exact: true }).click();
  await expect(page.getByLabel("章节正文")).toHaveValue(/切视图前的最后一笔/);
});
