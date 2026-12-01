// @vitest-environment node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseAxs } from "@axiforge/axs";
import { emptyRelationsMeta, emptyWorld } from "@axiforge/core";
import { packAxsp } from "@axiforge/editor-core";
import type {
  ProjectBundle,
  StoredCharacter,
  StoredNode,
  StoredScene,
} from "@axiforge/editor-core";
import { describe, expect, it } from "vitest";

/**
 * 官方教程剧本的构建期工具（默认跳过，非测试）。
 *
 * 内容源只有这一份 AXS：首启包里的 project.json 与 `axsSource` 都从它来，
 * 避免“包里能玩、剧本页却读不到同一段文字”。
 *
 *   AXIFORGE_BUILD_TUTORIAL=1 pnpm --filter @axiforge/web exec vitest run \
 *     src/shared/storage/seedTutorial.test.ts
 */
const RUN = process.env.AXIFORGE_BUILD_TUTORIAL === "1";
const OUT_DIR = new URL("../../../public/seeds/", import.meta.url);
const OUT_FILE = "tutorial-echo.axsp";
/** 官方立绘随应用分发：包内只写直链，导入时不触碰本地素材落盘 */
const PORTRAIT_REF = "/media/characters/yansha/neutral.png";
const CATALOG = new URL(
  "../../../../../content/starter-catalog/manifest.json",
  import.meta.url,
);
const SCRIPT_FILE = new URL(
  "../../../../../content/tutorials/echo-first-relic.axs",
  import.meta.url,
);

const CHARACTER_ID = "tutorial-yansha";
const SCENE_ID = "tutorial-scene";
const PROJECT_ID = "tutorial-echo";

/** 剧本正文的唯一来源：官方剧本的 AXS 内容文件（示例工程与文档都从它来） */
function readScript(): string {
  return readFileSync(SCRIPT_FILE, "utf8");
}

function buildBundle(): { bundle: ProjectBundle; character: StoredCharacter; assets: Record<string, Uint8Array> } {
  const catalog = JSON.parse(readFileSync(CATALOG, "utf8")) as {
    version: string;
    characters: {
      key: string;
      name: string;
      character_data: Record<string, unknown>;
    }[];
    scenes: { name: string; description: string; location: string; atmosphere: string }[];
  };
  const entry = catalog.characters[0]!;
  const sceneEntry = catalog.scenes[0]!;

  const script = readScript();
  const doc = parseAxs(script, { roles: { 晏纱: CHARACTER_ID } });
  const errors = doc.diagnostics.filter((d) => d.severity === "error");
  if (errors.length > 0) {
    throw new Error(`教程 AXS 有语法错误：${JSON.stringify(errors)}`);
  }

  const scenes: StoredScene[] = [
    {
      id: SCENE_ID,
      title: sceneEntry.name,
      description: sceneEntry.description,
      location: sceneEntry.location,
      atmosphere: sceneEntry.atmosphere,
      sceneRefId: null,
      source: "inline",
      sortOrder: 0,
    },
  ];
  const nodes: StoredNode[] = doc.beats.map((beat, index) => ({
    id: beat.id,
    stageId: SCENE_ID,
    editorData: { position: { x: 240, y: 80 + index * 170 } },
    narrativeData: {
      title: beat.title,
      script: beat.script,
      ...(beat.trigger ? { trigger_condition: beat.trigger } : {}),
      ...(beat.effects?.length ? { effects: beat.effects } : {}),
      ...(beat.isEnding ? { is_ending: true, ending_label: beat.endingLabel } : {}),
    },
    sortOrder: index,
  }));
  const edges = doc.edges.map((edge, index) => ({
    id: `${PROJECT_ID}-edge-${index}`,
    source: edge.from,
    target: edge.to,
    label: edge.label ?? null,
  }));

  const bundle: ProjectBundle = {
    meta: {
      id: PROJECT_ID,
      title: "【教程】回声·第一件旧物",
      updatedAt: new Date().toISOString(),
      isPublic: true,
      description: "5–8 分钟上手：用晏纱、回声修复店与三件旧物走完一次选择。",
      coverImage: null,
      themeTags: ["教程", "交汇港", "记忆"],
      mechanism: null,
      genre: null,
      isMeta: false,
      worldSetting:
        "交汇港是一座新旧并置的港口都市；「回声」替街坊修复旧物，也替他们保管不愿遗失的记忆。",
      rules: null,
    },
    axsSource: script,
    nodes,
    edges,
    scenes,
    roles: [{ id: `${PROJECT_ID}-role`, characterRefId: CHARACTER_ID }],
    assetRefs: [],
    relations: {
      ...emptyRelationsMeta(),
      pairs: [
        {
          id: `${CHARACTER_ID}.player`,
          from: CHARACTER_ID,
          to: "player",
          initial: { closeness: 1, trust: 0 },
          notes: "她对陌生人的默认防线；问过铃铛、又递出票根之后才会松动。",
        },
      ],
    },
    world: {
      ...emptyWorld(),
      pages: [
        {
          id: "page:tutorial/world",
          name: "交汇港·世界",
          parentPageId: null,
          image: "/media/maps/echo-world.svg",
          kind: "world",
          defaultZoom: 1,
        },
        {
          id: "page:tutorial/city",
          name: "潮汐旧城区",
          parentPageId: "page:tutorial/world",
          image: "/media/maps/echo-harbor.svg",
          kind: "region",
          defaultZoom: 1,
        },
      ],
      regions: [
        {
          id: "region:tutorial/old-town",
          pageId: "page:tutorial/city",
          name: "潮汐旧城区",
          summary: "涨潮时会被水没过的石阶与旧仓。",
          tags: ["terrain:stone", "climate:rainy"],
          color: "#8b9eaa",
        },
        {
          id: "region:tutorial/harbor",
          pageId: "page:tutorial/city",
          name: "内海航道",
          summary: "对外联系的航道与旧站台。",
          tags: ["terrain:water", "faction:harbor"],
          color: "#6f9aa5",
        },
      ],
      places: [
        {
          id: "place:tutorial/shop",
          pageId: "page:tutorial/city",
          name: "回声修复店",
          kind: "shop",
          x: 0.43,
          y: 0.56,
          regionIds: ["region:tutorial/old-town"],
          summary: "门边挂着黄铜铃的旧物修复店。",
          sceneRefs: [SCENE_ID],
          characterRefs: [CHARACTER_ID],
          ambience: "audio-amb:rain",
          bgm: "group:shop-warm",
          unlockCondition: null,
          icon: null,
        },
        {
          id: "place:tutorial/counter",
          pageId: "page:tutorial/city",
          name: "柜台",
          kind: "shop",
          x: 0.53,
          y: 0.58,
          regionIds: ["region:tutorial/old-town"],
          summary: "旧物与票夹收在柜台旁。",
          sceneRefs: [SCENE_ID],
          characterRefs: [CHARACTER_ID],
          ambience: null,
          bgm: null,
          unlockCondition: null,
          icon: null,
        },
        {
          id: "place:tutorial/platform",
          pageId: "page:tutorial/city",
          name: "三号站台",
          kind: "station",
          x: 0.25,
          y: 0.8,
          regionIds: ["region:tutorial/harbor"],
          summary: "三年前雨夜里，唯一亮着灯的站台。",
          sceneRefs: [SCENE_ID],
          characterRefs: [],
          ambience: "audio-amb:rain",
          bgm: "group:rain-night",
          unlockCondition: null,
          icon: null,
        },
        {
          id: "place:tutorial/market",
          pageId: "page:tutorial/city",
          name: "潮汐集市",
          kind: "town",
          x: 0.65,
          y: 0.66,
          regionIds: ["region:tutorial/old-town"],
          summary: "退潮时才露出的石阶集市。",
          sceneRefs: [],
          characterRefs: [],
          ambience: null,
          bgm: null,
          unlockCondition: null,
          icon: null,
        },
        {
          id: "place:tutorial/signal",
          pageId: "page:tutorial/city",
          name: "信号山",
          kind: "ruin",
          x: 0.8,
          y: 0.4,
          regionIds: ["region:tutorial/harbor"],
          summary: "能看见整片内海的旧信号台。",
          sceneRefs: [],
          characterRefs: [],
          ambience: null,
          bgm: null,
          unlockCondition: null,
          icon: null,
        },
        {
          id: "place:tutorial/station",
          pageId: "page:tutorial/city",
          name: "旧站台",
          kind: "station",
          x: 0.2,
          y: 0.7,
          regionIds: ["region:tutorial/harbor"],
          summary: "已经没有列车停靠的终点。",
          sceneRefs: [],
          characterRefs: [],
          ambience: null,
          bgm: null,
          unlockCondition: null,
          icon: null,
        },
      ],
      routes: [
        { id: "route:tutorial/shop-counter", from: "place:tutorial/shop", to: "place:tutorial/counter", kind: "path", minutes: 2, label: "穿过店堂" },
        { id: "route:tutorial/shop-platform", from: "place:tutorial/shop", to: "place:tutorial/platform", kind: "path", minutes: 8, label: "沿石阶下到站台" },
        { id: "route:tutorial/platform-station", from: "place:tutorial/platform", to: "place:tutorial/station", kind: "rail", minutes: 4, label: "旧轨道" },
      ],
    },
  };

  const character: StoredCharacter = {
    id: CHARACTER_ID,
    name: entry.name,
    characterData: {
      ...entry.character_data,
      sprites: {
        ...(entry.character_data.sprites as Record<string, string> | undefined),
        neutral: PORTRAIT_REF,
      },
    },
    imagePath: PORTRAIT_REF,
    isPublic: true,
    authorId: "axiforge-official",
    catalogKey: entry.key,
    catalogVersion: catalog.version,
  };

  return { bundle, character, assets: {} };
}

describe.skipIf(!RUN)("构建官方教程剧本", () => {
  it("AXS → 首启 .axsp：带演员、舞台与结局，并写进种子清单", () => {
    const { bundle, character, assets } = buildBundle();
    expect(bundle.nodes.some((n) => n.narrativeData.is_ending)).toBe(true);
    expect(bundle.edges.length).toBeGreaterThan(3);

    const packed = packAxsp({ project: bundle, characters: [character], assets });
    if (!packed.ok) throw new Error(`打包失败：${packed.error.code}`);
    writeFileSync(new URL(OUT_FILE, OUT_DIR), packed.data);

    const manifestPath = new URL("manifest.json", OUT_DIR);
    const current = existsSync(manifestPath)
      ? (JSON.parse(readFileSync(manifestPath, "utf8")) as string[])
      : [];
    const next = [OUT_FILE, ...current.filter((name) => name !== OUT_FILE)];
    writeFileSync(manifestPath, JSON.stringify(next, null, 2));
    console.log(`[seeds] ${OUT_FILE} ← 官方教程 (${packed.data.byteLength}B)`);
  }, 60_000);
});
