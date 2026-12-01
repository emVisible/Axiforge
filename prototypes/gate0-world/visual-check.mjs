import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
await page.goto("http://127.0.0.1:4173/");
await page.evaluate(() => localStorage.removeItem("axiforge.gate0.world.v1"));
await page.reload();
await page.getByRole("button", { name: "用示例世界试试" }).click();
await page.locator("#pins .pin", { hasText: "回声修复店" }).locator(".dot").click();
await page.screenshot({ path: "/tmp/gate0-inspector.png" });
assert.equal(await page.locator("#placeName").inputValue(), "回声修复店");
assert.equal(await page.locator("#placeSummary").inputValue().then((v) => v.length > 0), true);

await page.getByRole("button", { name: "测试说明" }).click();
await page.screenshot({ path: "/tmp/gate0-facilitator.png" });
await page.getByRole("button", { name: "开始作者计时" }).click();
await page.waitForTimeout(700);
assert.match(await page.locator("#timerBadge").innerText(), /作者计时/);
await page.locator("#timerBadge").click();
assert.match(await page.evaluate(() => document.getElementById("lastRun").textContent), /作者任务/);

const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
const mobilePage = await mobile.newPage();
await mobilePage.goto("http://127.0.0.1:4173/?mode=reader");
await mobilePage.evaluate(() => localStorage.removeItem("axiforge.gate0.world.v1"));
await mobilePage.reload();
await mobilePage.waitForTimeout(200);
await mobilePage.screenshot({ path: "/tmp/gate0-reader-mobile.png", fullPage: false });
const mobileText = await mobilePage.locator("body").innerText();
assert.match(mobileText, /从这里开始读/);
assert.match(mobileText, /回声修复店/);

console.log("Gate 0 visual check OK");
await browser.close();
