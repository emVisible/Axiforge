import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.grantPermissions(["clipboard-read", "clipboard-write"]);
const page = await context.newPage();
const errors = [];
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});
page.on("pageerror", (error) => errors.push(String(error)));

await page.goto("http://127.0.0.1:4173/");
await page.evaluate(() => localStorage.removeItem("axiforge.gate0.world.v1"));
await page.reload();
await page.locator("#onboardingTitle").fill("雾港");
await page.getByRole("button", { name: "开始搭第一张图" }).click();
await page.getByRole("button", { name: "测试说明" }).click();
await page.getByRole("button", { name: "开始作者计时" }).click();

const board = page.locator("#board");
async function addPlace(name, x, y) {
  const box = await board.boundingBox();
  assert.ok(box);
  await board.click({ position: { x: box.width * x, y: box.height * y } });
  await page.locator("#placeName").fill(name);
}

await addPlace("回声修复店", 0.3, 0.42);
await page.locator("#placeType").selectOption("shop");
await page.locator("#placeSummary").fill("门边挂着黄铜铃，柜台后面总有没修好的旧物。");
await addPlace("旧灯塔", 0.72, 0.28);
await page.locator("#placeType").selectOption("ruin");
await page.getByRole("button", { name: "秘密" }).click();
await addPlace("潮汐车站", 0.56, 0.76);
await page.locator("#placeType").selectOption("station");

await page.getByRole("button", { name: "关闭" }).click();
await page.getByRole("button", { name: /连线/ }).click();
await page.locator("#pins .pin", { hasText: "回声修复店" }).locator(".dot").click();
await page.locator("#pins .pin", { hasText: "旧灯塔" }).locator(".dot").click();
await page.locator("#pins .pin", { hasText: "回声修复店" }).locator(".dot").click();
await page.locator("#pins .pin", { hasText: "潮汐车站" }).locator(".dot").click();

assert.match(await page.locator("#boardHint").innerText(), /可以公开预览/);
await page.screenshot({ path: "/tmp/gate0-author-filled.png" });

await page.getByRole("button", { name: "公开预览" }).click();
await page.waitForTimeout(150);
await page.screenshot({ path: "/tmp/gate0-reader.png" });

const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("axiforge.gate0.world.v1")));
assert.equal(stored.title, "雾港");
assert.equal(stored.places.length, 3);
assert.equal(stored.routes.length, 2);
assert.ok(stored.places.find((place) => place.name === "旧灯塔").x < 80, "地点不应因检查器打开而漂到右边缘");

const reader = await page.evaluate(() => ({
  title: document.getElementById("readerTitle").textContent,
  pins: [...document.querySelectorAll("#readerPins .pin")].map((pin) => pin.textContent.trim()),
  places: [...document.querySelectorAll("#readerPlaces strong")].map((node) => node.textContent),
  secretInReader: document.body.innerText.includes("旧灯塔"),
  story: document.querySelector(".story-card h2").textContent,
}));
assert.equal(reader.title, "雾港");
assert.deepEqual(reader.pins.sort(), ["回声修复店", "潮汐车站"].sort());
assert.equal(reader.secretInReader, false);
assert.equal(reader.story, "雨夜来信");

await page.locator("[data-reader-place]").first().click();
assert.equal(await page.locator("#readerPlaceCard").isVisible(), true);
assert.match(await page.locator("#readerPlaceCard").innerText(), /回声修复店/);
await page.getByRole("button", { name: "关闭" }).click();

await page.getByRole("button", { name: "开始阅读" }).click();
assert.match(await page.locator("#toast").innerText(), /雨夜来信/);
await page.getByRole("tab", { name: "作者视图" }).click();
assert.equal(await page.locator("#pins .pin").count(), 3);
assert.equal(await page.locator("#pins .secret").count(), 1);

await page.getByRole("button", { name: "测试说明" }).click();
assert.match(await page.locator("#sessionMetrics").innerText(), /任务内 · 首个地点/);
await page.locator(".event-details summary").click();
assert.match(await page.locator("#eventLog").innerText(), /连路线/);
await page.locator('[data-check="where"]').check();
await page.locator("#sessionNotes").fill("首测：先找工具，再看画布。");
await page.getByRole("button", { name: "复制记录" }).click();
const clipboard = await page.evaluate(() => navigator.clipboard.readText());
assert.match(clipboard, /Axiforge Gate 0 记录/);
assert.match(clipboard, /观察笔记：首测/);
assert.match(clipboard, /这是哪 是/);
assert.deepEqual(errors, []);

console.log("Gate 0 prototype smoke OK");
console.log(JSON.stringify({ stored, reader }, null, 2));
await browser.close();
