// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { MemoryStorageProvider, unpackAxsp } from "@axiforge/editor-core";
import { choose, proceed, start, type StoryPackage } from "@axiforge/core";
import type { AxspBundle } from "@axiforge/editor-core";
import { describe, expect, it } from "vitest";
import { importProjectFromAxsp } from "./index";
import { loadStoryOffline } from "./offlineStory";

/**
 * 随包示范作的**首启可玩**判据——桌面交付的就是「双击就有能玩的内容」这一件事，
 * 而它此前从没吃过真实随包字节：`offlineStory.test.ts` 用自建工程、
 * `desktopSeed.test.ts` 用自建的包，两份都是当场造出来的形状。
 * 于是 S13-2g 那个「导入整段丢掉舞台」只在播种路径上坏——自建的包本来就没有舞台，
 * 而示范作是 7 个节点挂在 2 个舞台上，导入后全部成了悬空 stageId（试玩没有任何场景/背景）。
 *
 * 判据一律**从包里反推**：包说有几个舞台、几个节点、几个角色，试玩就得有几个。
 * 不写死数量——示范作内容改了不该让这里红，内容在导入链路上丢了才该。
 */

const SEED_DIR = join(import.meta.dirname, "../../../public/seeds");
const PUBLIC_DIR = join(import.meta.dirname, "../../../public");
const PORTRAIT_REF = "/media/characters/yansha/neutral.png";

async function playShippedPackage(file: string): Promise<{
  shipped: AxspBundle;
  pkg: StoryPackage;
  provider: MemoryStorageProvider;
}> {
  const bytes = new Uint8Array(readFileSync(join(SEED_DIR, file)));
  const unpacked = unpackAxsp(bytes);
  if (!unpacked.ok) throw new Error(`${file} 解包失败：${unpacked.error.code}`);

  const provider = new MemoryStorageProvider();
  const imported = await importProjectFromAxsp(provider, bytes);
  if (!imported.ok) throw new Error(`${file} 导入失败：${JSON.stringify(imported.error)}`);
  return { shipped: unpacked.data, pkg: await loadStoryOffline(imported.data.id, provider), provider };
}

/** 引用了官方晏纱的包：立绘判据只该在这些包上生效（序章没有演员表） */
function shipsOfficialYansha(file: string): boolean {
  const unpacked = unpackAxsp(new Uint8Array(readFileSync(join(SEED_DIR, file))));
  if (!unpacked.ok) throw new Error(`${file} 解包失败：${unpacked.error.code}`);
  return unpacked.data.characters.some((c) => c.catalogKey === "character:yansha");
}

function playLabels(
  pkg: StoryPackage,
  labels: readonly string[],
): ReturnType<typeof start> {
  let result = start(pkg);
  for (const label of labels) {
    while (result.view.waiting === "say") result = proceed(pkg, result.state);
    if (result.view.waiting !== "choice") {
      throw new Error(`还没到选项「${label}」，当前等待 ${result.view.waiting}`);
    }
    const index = result.view.choices?.findIndex((choice) => choice.label === label) ?? -1;
    if (index < 0) {
      throw new Error(`当前选项里没有「${label}」：${result.view.choices?.map((c) => c.label).join(" / ")}`);
    }
    result = choose(pkg, result.state, index);
  }
  while (result.view.waiting === "say") result = proceed(pkg, result.state);
  return result;
}

describe("随包示范作首启可玩", () => {
  const files = readdirSync(SEED_DIR)
    .filter((f) => f.endsWith(".axsp"))
    .sort();
  const officialFiles = files.filter(shipsOfficialYansha);

  it("目录里有示范作可玩（一条都没有=播种清单空了）", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it("至少一份示范作引用官方晏纱（否则下面那条立绘判据空转）", () => {
    expect(officialFiles.length).toBeGreaterThan(0);
  });

  for (const file of officialFiles) {
    it(`${file}：官方晏纱用随包 /media 直链，导入后仍指向同一张图`, async () => {
      const { shipped, pkg, provider } = await playShippedPackage(file);
      const shippedChar = shipped.characters.find((c) => c.catalogKey === "character:yansha");
      if (!shippedChar) throw new Error(`${file} 缺官方晏纱`);
      expect(shippedChar.catalogVersion).toBeTruthy();
      expect(shippedChar.imagePath).toBe(PORTRAIT_REF);
      expect(
        (shippedChar.characterData as { sprites?: Record<string, string> }).sprites?.neutral,
      ).toBe(PORTRAIT_REF);
      // 直链必须真的落在随应用分发的媒体目录里，否则离线包只是“看起来能读”
      expect(existsSync(join(PUBLIC_DIR, PORTRAIT_REF))).toBe(true);

      const imported = pkg.characters.find((c) => c.name === shippedChar.name);
      expect(imported?.imagePath).toBe(PORTRAIT_REF);
      expect(imported?.expressions?.neutral).toBe(PORTRAIT_REF);
      const stored = await provider.getCharacter(imported!.id);
      expect(stored.ok && stored.data.catalogKey).toBeNull();
      expect(stored.ok && stored.data.catalogVersion).toBeNull();
    });
  }

  for (const file of files) {
    describe(file, () => {
      it("包里的舞台全部落地：标题逐项对得上，且不多出 createProject 自带的空舞台", async () => {
        const { shipped, pkg } = await playShippedPackage(file);
        expect(pkg.scenes.map((s) => s.title).sort()).toEqual(
          shipped.project.scenes.map((s) => s.title).sort(),
        );
      });

      it("每个节点都成 Beat，且挂着的舞台真的解析得到（不是悬空 stageId）", async () => {
        const { shipped, pkg } = await playShippedPackage(file);
        expect(pkg.beats).toHaveLength(shipped.project.nodes.length);
        /**
         * 2026-10-09 改连接键：导入侧现在**重映射节点身份**（`project_nodes.id` 是全局主键，
         * 不换就导不回本机——判据见 `packages/editor-core/src/axspReimport.test.ts`），
         * 所以这里不能再拿包内的原始 id 去 IR 里 join。
         * 覆盖一条没减：节点数、**有舞台的节点数 ↔ 有 sceneId 的 Beat 数**、每个 sceneId 都真在 scenes 里、
         * 且都有 sceneTitle。舞台解析那半的判据反而更宽——它是遍历全部 Beat，不再只遍历 join 得上的那些。
         */
        const withStage = shipped.project.nodes.filter((n) => n.stageId).length;
        const beatsWithScene = pkg.beats.filter((b) => b.sceneId);
        expect(beatsWithScene).toHaveLength(withStage);
        const sceneIds = new Set(pkg.scenes.map((s) => s.id));
        for (const beat of beatsWithScene) {
          expect(sceneIds.has(beat.sceneId ?? "")).toBe(true);
          expect(beat.sceneTitle).toBeTruthy();
        }
      });

      it("转场数与包内边数一致，开局 Beat 存在且每个 Beat 都有可演指令", async () => {
        const { shipped, pkg } = await playShippedPackage(file);
        expect(pkg.transitions).toHaveLength(shipped.project.edges.length);
        expect(pkg.beats.map((b) => b.id)).toContain(pkg.startBeatId);
        // 空 Beat 在播放器里=点不动的死页
        for (const beat of pkg.beats) expect(beat.script.length, `Beat ${beat.id} 没内容`).toBeGreaterThan(0);
        expect(pkg.beats.some((b) => b.isEnding), "示范作没有可到达的结局").toBe(true);
      });

      it("演员表随包落地：私有角色按引用解析，不因为「不是公开」而整条消失", async () => {
        const { shipped, pkg } = await playShippedPackage(file);
        expect(pkg.characters.map((c) => c.name).sort()).toEqual(
          shipped.characters.map((c) => c.name).sort(),
        );
      });

      it("分支选项的目标都落在导入后的 Beat 上（不是导出方的旧节点 id）", async () => {
        const { pkg } = await playShippedPackage(file);
        const beatIds = new Set(pkg.beats.map((b) => b.id));
        for (const beat of pkg.beats) {
          for (const item of beat.script) {
            if (item.op !== "choice") continue;
            for (const option of item.options) {
              if (option.to) {
                expect(beatIds.has(option.to), `Beat ${beat.id} 的选项指向缺失节点 ${option.to}`).toBe(
                  true,
                );
              }
            }
          }
        }
      });

      /**
       * 已知漂移在册（与 `seedShape.test.ts` 同一口径，双向可红）。
       *
       * 序章仍是 2026-09-26 之前从「meta 只有 id/title/updatedAt」的旧库导出的；
       * 二、三在 2026-11-22 已按当前后端定义重导，工程描述与世界观因此回来了，
       * 但舞台本体、背景、道具清单与术语表仍缺。缺的是**内容**，不是投影。
       * 这条断言的价值不是证明缺失存在，而是把缺失钉成清单：
       * 某个字段后来有了值、这一栏就会红，那时该把它从清单里摘掉并改成相等断言。
       */
      const BASE_DRIFT = [
        "世界观",
        "工程描述",
        "术语表（后端 play_meta 有，包里没有）",
        "舞台地点（包里只有 id/title）",
        "舞台背景",
        "道具清单（包内 assetRefs 为空）",
      ];
      const REEXPORTED_DRIFT = BASE_DRIFT.filter(
        (item) => item !== "世界观" && item !== "工程描述",
      );
      const KNOWN_DRIFT: Record<string, readonly string[]> = {
        "showcase-1.axsp": BASE_DRIFT,
        "showcase-2.axsp": REEXPORTED_DRIFT,
        "showcase-3.axsp": REEXPORTED_DRIFT,
        "tutorial-echo.axsp": [
          "术语表（后端 play_meta 有，包里没有）",
          "舞台背景",
          "道具清单（包内 assetRefs 为空）",
        ],
        "tide-archive.axsp": [
          "术语表（后端 play_meta 有，包里没有）",
          "舞台背景",
          "道具清单（包内 assetRefs 为空）",
        ],
      };

      it("随包内容仍然缺的那几项，一项不多一项不少（在册漂移）", async () => {
        const { shipped, pkg } = await playShippedPackage(file);
        const stillEmpty = [
          shipped.project.meta.description ? null : "工程描述",
          shipped.project.meta.worldSetting ? null : "世界观",
          pkg.scenes.some((s) => s.location) ? null : "舞台地点（包里只有 id/title）",
          pkg.scenes.some((s) => s.backgroundImage) ? null : "舞台背景",
          pkg.items?.length ? null : "道具清单（包内 assetRefs 为空）",
          pkg.glossary?.length ? null : "术语表（后端 play_meta 有，包里没有）",
        ].filter((v): v is string => v !== null);
        expect(stillEmpty.sort()).toEqual([...(KNOWN_DRIFT[file] ?? BASE_DRIFT)].sort());
      });
    });
  }

  it("潮汐档案：快速路线可达三个结局", async () => {
    const { pkg } = await playShippedPackage("tide-archive.axsp");
    const route = [
      "把三年前的票根放在她手边",
      "先问账本和拾遗会",
      "先去问拾遗会的人",
      "问他账本在哪里",
      "把账本带走",
      "说现在就去信号山",
      "先问沈叔为什么守灯",
      "问他三年前看见了什么",
      "直接去旧站台",
      "握住她的手",
      "一起去档案馆",
      "把账本交给她",
      "直接回店里",
    ];
    const endings: [string, string][] = [
      ["修复录音带，把过去留在店里", "回声再启"],
      ["把账本和档案一起公开", "潮汐公开"],
      ["把钥匙留下，等下一次退潮", "未完的约定"],
    ];
    for (const [choice, ending] of endings) {
      const reached = playLabels(pkg, [...route, choice]);
      expect(pkg.beats.find((beat) => beat.id === reached.view.beatId)?.endingLabel).toBe(ending);
    }
  });

  it("潮汐档案：白鹭号支线会记住周晚的选择，并把公开结局收束到共同署名", async () => {
    const { pkg } = await playShippedPackage("tide-archive.axsp");
    const route = [
      "把三年前的票根放在她手边",
      "先问账本和拾遗会",
      "先去问拾遗会的人",
      "问他账本在哪里",
      "翻账本夹层",
      "问老人周晚是谁",
      "把名单带走",
      "说现在就去信号山",
      "先问沈叔为什么守灯",
      "问他三年前看见了什么",
      "直接去旧站台",
      "握住她的手",
      "一起去档案馆",
      "把账本交给她",
      "去地下室看那只箱子",
      "去七号泊位找白鹭号",
      "问她三年前在船上看见了什么",
      "把账本给她看",
      "答应公开时写下她的名字",
      "带她回店里",
      "把账本和档案一起公开",
    ];
    const reached = playLabels(pkg, route);
    expect(reached.state.vars.flags.zhou_public).toBe(true);
    expect(reached.state.vars.flags.saw_ship_cabin).toBe(true);
    expect(pkg.beats.find((beat) => beat.id === reached.view.beatId)?.endingLabel).toBe(
      "潮汐公开",
    );
  });

  it("教程：世界志随包下发，地图指令跟着玩家当前位置走", async () => {
    const { pkg } = await playShippedPackage("tutorial-echo.axsp");
    expect(pkg.world?.pages).toHaveLength(2);
    expect(pkg.world?.places).toHaveLength(6);
    expect(pkg.world?.routes).toHaveLength(3);
    const reached = playLabels(pkg, ["走进店里"]);
    expect(reached.state.map?.currentPlaceId).toBe("place:tutorial/shop");
    expect(reached.state.map?.unlockedPlaceIds).toContain("place:tutorial/shop");
  });

  it("教程：关系初值 + 票根/铃铛两个事实决定「回声再启」结局", async () => {
    const { pkg } = await playShippedPackage("tutorial-echo.axsp");
    const yanshaRef = pkg.characters[0]!.id;
    expect(pkg.relations?.pairs[0]).toMatchObject({
      from: yanshaRef,
      to: "player",
      initial: { closeness: 1, trust: 0 },
    });

    const earned = playLabels(pkg, [
      "走进店里",
      "先看看柜台上的旧物",
      "问铃铛为什么留着",
      "请她修复这盘录音带",
    ]);
    expect(pkg.beats.find((beat) => beat.id === earned.view.beatId)?.endingLabel).toBe("回声再启");

    const missed = playLabels(pkg, [
      "走进店里",
      "把三年前的票根递给她",
      "请她修复这盘录音带",
    ]);
    expect(pkg.beats.find((beat) => beat.id === missed.view.beatId)?.endingLabel).toBe("未完的约定");
    expect(missed.state.vars.relationships).toMatchObject({
      [yanshaRef]: { player: { closeness: 2, trust: 1 } },
    });
  });
});
