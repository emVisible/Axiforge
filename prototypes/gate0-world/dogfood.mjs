import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const URL = "http://127.0.0.1:4173/";
const rounds = [
  {
    title: "雾港",
    places: [
      { name: "回声修复店", x: 0.3, y: 0.42, type: "shop", summary: "门边挂着黄铜铃，柜台后面总有没修好的旧物。" },
      { name: "旧灯塔", x: 0.72, y: 0.28, type: "ruin", summary: "灯还亮着，守灯人却不在了。" },
      { name: "潮汐车站", x: 0.56, y: 0.76, type: "station", summary: "退潮时，旧站台会从水下露出来。" },
    ],
  },
  {
    title: "纸月城",
    places: [
      { name: "纸月书店", x: 0.32, y: 0.38, type: "shop", summary: "只卖没有结尾的书。" },
      { name: "北门钟楼", x: 0.7, y: 0.26, type: "ruin", summary: "钟停在火灾那晚的十一点四十七分。" },
      { name: "旧码头", x: 0.5, y: 0.78, type: "station", summary: "最后一班船从不靠岸。" },
    ],
  },
  {
    title: "白露港",
    places: [
      { name: "白露旅店", x: 0.28, y: 0.45, type: "interior", summary: "每个房间都留着一把没归还的钥匙。" },
      { name: "断桥", x: 0.74, y: 0.3, type: "ruin", summary: "桥断了以后，镇子才被画进地图。" },
      { name: "南码头", x: 0.54, y: 0.75, type: "station", summary: "潮水退到第三级台阶时，会有人回来。" },
    ],
  },
];

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await context.grantPermissions(["clipboard-read", "clipboard-write"]);
const page = await context.newPage();
page.setDefaultTimeout(8000);
const errors = [];
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});
page.on("pageerror", (error) => errors.push(String(error)));

const results = [];

async function task(round, name, run) {
  const startedAt = Date.now();
  console.log(`R${round} start: ${name}`);
  try {
    await run();
    results.push({ round, task: name, pass: true, ms: Date.now() - startedAt });
    console.log(`R${round} pass: ${name} (${Date.now() - startedAt}ms)`);
  } catch (error) {
    results.push({ round, task: name, pass: false, ms: Date.now() - startedAt, error: String(error) });
    console.log(`R${round} FAIL: ${name} (${Date.now() - startedAt}ms) ${String(error).split("\n")[0]}`);
    await page.screenshot({ path: `docs/screenshots/gate0s-round-${round}-failed.png` }).catch(() => {});
  }
  writeFileSync("/tmp/gate0s-results.partial.json", JSON.stringify({ results, errors }, null, 2));
}

async function closeInspector() {
  if (await page.locator("#inspector").isVisible()) {
    await page.locator("#closeInspector").click();
  }
}

async function addPlace(place, secret = false) {
  await closeInspector();
  const board = page.locator("#board");
  const box = await board.boundingBox();
  assert.ok(box, "画布没有尺寸");
  await board.click({ position: { x: box.width * place.x, y: box.height * place.y } });
  await page.locator("#placeName").fill(place.name);
  await page.locator("#placeType").selectOption(place.type);
  await page.locator("#placeSummary").fill(place.summary);
  if (secret) await page.locator('[data-visibility="secret"]').click();
}

async function connect(from, to) {
  await page.getByRole("button", { name: /连线/ }).click();
  await page.locator("#pins .pin", { hasText: from }).locator(".dot").click();
  await page.locator("#pins .pin", { hasText: to }).locator(".dot").click();
}

for (const [index, round] of rounds.entries()) {
  const roundNo = index + 1;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await task(roundNo, "1 创建世界并进入空白地图", async () => {
    await page.locator("#onboardingTitle").fill(round.title);
    await page.getByRole("button", { name: "开始搭第一张图" }).click();
    assert.equal(await page.locator("#worldTitleInput").inputValue(), round.title);
    assert.equal(await page.locator("#pins .pin").count(), 0);
    await page.getByRole("button", { name: "测试说明" }).click();
    await page.getByRole("button", { name: "开始作者计时" }).click();
  });

  await task(roundNo, "2 放下三个地点并填类型/摘要", async () => {
    await addPlace(round.places[0]);
    await addPlace(round.places[1]);
    await addPlace(round.places[2], true);
    assert.equal(await page.locator("#pins .pin").count(), 3);
    assert.equal(await page.locator("#pins .secret").count(), 1);
  });

  await task(roundNo, "3 秘密地点只在作者视图出现", async () => {
    await page.getByRole("button", { name: "关闭" }).first().click();
    assert.equal(await page.locator("#pins .secret").count(), 1);
  });

  await task(roundNo, "4 连接两条路线并得到公开预览提示", async () => {
    await connect(round.places[0].name, round.places[1].name);
    await connect(round.places[0].name, round.places[2].name);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("axiforge.gate0.world.v1")));
    assert.equal(stored.routes.length, 2);
    assert.equal(await page.locator("#routes line").count(), 2);
    assert.match(await page.locator("#boardHint").innerText(), /可以公开预览/);
  });

  await task(roundNo, "5 公开预览隐藏秘密地点", async () => {
    await page.getByRole("button", { name: "公开预览" }).click();
    assert.equal(await page.locator("#readerTitle").innerText(), round.title);
    assert.equal(await page.locator("#readerPins .pin").count(), 2);
    assert.equal((await page.locator("body").innerText()).includes(round.places[2].name), false);
  });

  await task(roundNo, "6 读者三问可回答", async () => {
    assert.equal(await page.locator("#readerTitle").innerText(), round.title);
    assert.deepEqual(
      (await page.locator("#readerPins .pin").allInnerTexts()).sort(),
      [round.places[0].name, round.places[1].name].sort(),
    );
    assert.equal(await page.locator(".story-card h2").innerText(), "雨夜来信");
  });

  await task(roundNo, "7 地点卡可打开", async () => {
    await page.locator("[data-reader-place]").first().click();
    assert.equal(await page.locator("#readerPlaceCard").isVisible(), true);
    assert.match(await page.locator("#readerPlaceCard").innerText(), new RegExp(round.places[0].name));
    await page.getByRole("button", { name: "关闭" }).click();
  });

  await task(roundNo, "8 作者改摘要能写回存储", async () => {
    await page.getByRole("tab", { name: "作者视图" }).click();
    await page.locator('[data-tool="select"]').click();
    await page.locator("#pins .pin", { hasText: round.places[0].name }).locator(".dot").click();
    const summary = `${round.places[0].summary}（第 ${roundNo} 轮复核）`;
    await page.locator("#placeSummary").fill(summary);
    await page.getByRole("button", { name: "关闭" }).first().click();
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("axiforge.gate0.world.v1")));
    assert.equal(stored.places[0].summary, summary);
    await page.screenshot({ path: `docs/screenshots/gate0s-round-${roundNo}-author.png` });
  });

  await task(roundNo, "9 刷新后世界仍可读", async () => {
    await page.reload();
    assert.equal(await page.locator("#worldTitleInput").inputValue(), round.title);
    assert.equal(await page.locator("#pins .pin").count(), 3);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("axiforge.gate0.world.v1")));
    assert.equal(stored.routes.length, 2);
    await page.getByRole("tab", { name: "读者视图" }).click();
    assert.equal(await page.locator("#readerPins .pin").count(), 2);
    await page.screenshot({ path: `docs/screenshots/gate0s-round-${roundNo}-reader.png` });
  });

  await task(roundNo, "10 移动端读者可读", async () => {
    try {
      await page.setViewportSize({ width: 390, height: 844 });
      assert.match(await page.locator("body").innerText(), /从这里开始读/);
      assert.match(await page.locator("body").innerText(), new RegExp(round.title));
      await page.screenshot({ path: `docs/screenshots/gate0s-round-${roundNo}-mobile.png` });
    } finally {
      await page.setViewportSize({ width: 1440, height: 900 });
    }
  });

  await task(roundNo, "记录：会话报告含三问与事件", async () => {
    await page.getByRole("tab", { name: "作者视图" }).click();
    await page.getByRole("button", { name: "测试说明" }).click();
    await page.locator('[data-check="where"]').check();
    await page.locator('[data-check="who"]').check();
    await page.locator('[data-check="start"]').check();
    await page.locator("#sessionNotes").fill(`第 ${roundNo} 轮自测：首动作、连线和秘密地点均按预期；移动端读者视图可读。`);
    await page.getByRole("button", { name: "复制记录" }).click();
    const report = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(report, /Axiforge Gate 0 记录/);
    assert.match(report, /读者三问：这是哪 是/);
    assert.match(report, /观察笔记：第/);
    writeFileSync(`/tmp/gate0s-round-${roundNo}-report.txt`, report);
  });
}

const failures = results.filter((result) => !result.pass);
const summary = {
  rounds: rounds.length,
  tasksPerRound: 10,
  passed: results.filter((result) => result.pass).length,
  failed: failures.length,
  consoleErrors: errors,
  results,
};
writeFileSync("/tmp/gate0s-results.json", JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
await browser.close();
if (failures.length > 0) process.exitCode = 1;
