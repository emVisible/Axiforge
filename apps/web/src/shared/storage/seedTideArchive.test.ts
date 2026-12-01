// @vitest-environment node
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { parseAxs } from "@axiforge/axs";
import { emptyRelationsMeta, emptyWorld } from "@axiforge/core";
import { packAxsp, type ProjectBundle, type StoredCharacter, type StoredNode, type StoredScene } from "@axiforge/editor-core";
import { describe, expect, it } from "vitest";

const RUN = process.env.AXIFORGE_BUILD_TIDE === "1";
const CHARACTER_ID = "tide-yansha";
const SCENE_ID = "tide-scene";
const PROJECT_ID = "tide-archive";
const SCRIPT_FILE = new URL("../../../../../content/tutorials/tide-archive.axs", import.meta.url);
const OUT_FILE = "tide-archive.axsp";
const OUT_DIR = new URL("../../../public/seeds/", import.meta.url);
const CATALOG = new URL("../../../../../content/starter-catalog/manifest.json", import.meta.url);

function parsedScript() {
  return parseAxs(readFileSync(SCRIPT_FILE, "utf8"), { roles: { 晏纱: CHARACTER_ID } });
}

function buildBundle(): { bundle: ProjectBundle; character: StoredCharacter; assets: Record<string, Uint8Array> } {
  const script = readFileSync(SCRIPT_FILE, "utf8");
  const doc = parsedScript();
  const errors = doc.diagnostics.filter((d) => d.severity === "error");
  if (errors.length > 0) throw new Error(`潮汐档案 AXS 有语法错误：${JSON.stringify(errors)}`);
  const catalog = JSON.parse(readFileSync(CATALOG, "utf8")) as {
    version: string;
    characters: { key: string; name: string; character_data: Record<string, unknown> }[];
    scenes: { name: string; description: string; location: string; atmosphere: string }[];
  };
  const entry = catalog.characters[0]!;
  const sceneEntry = catalog.scenes[0]!;
  const scenes: StoredScene[] = [{
    id: SCENE_ID,
    title: sceneEntry.name,
    description: sceneEntry.description,
    location: sceneEntry.location,
    atmosphere: sceneEntry.atmosphere,
    sceneRefId: null,
    source: "inline",
    sortOrder: 0,
  }];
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
  const character: StoredCharacter = {
    id: CHARACTER_ID,
    name: entry.name,
    characterData: entry.character_data,
    imagePath: "/media/characters/yansha/neutral.png",
    isPublic: true,
    authorId: "axiforge-official",
    catalogKey: entry.key,
    catalogVersion: catalog.version,
  };
  return {
    bundle: {
      meta: {
        id: PROJECT_ID,
        title: "【示例】潮汐档案",
        updatedAt: new Date().toISOString(),
        isPublic: true,
        description: "25–35 分钟官方长篇：退潮集市、旧灯塔与港务档案馆；7 章 3 结局。",
        coverImage: null,
        themeTags: ["示例", "交汇港", "潮汐档案", "长篇"],
        mechanism: null,
        genre: null,
        isMeta: false,
        worldSetting: "一座被潮汐反复改写地图的港城；失物会回来，人未必。",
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
        pairs: [{
          id: `${CHARACTER_ID}.player`,
          from: CHARACTER_ID,
          to: "player",
          initial: { closeness: 1, trust: 0 },
          notes: "三年后的重逢；信任来自是否一起面对账本与火灾。",
        }],
      },
      world: emptyWorld(),
    },
    character,
    assets: {},
  };
}

describe("潮汐档案", () => {
  it("AXS 可解析，7 章 3 结局，所有选项目标都存在", () => {
    const doc = parsedScript();
    expect(doc.diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    const beats = new Set(doc.beats.map((beat) => beat.id));
    for (const edge of doc.edges) expect(beats.has(edge.to), `缺失目标 ${edge.to}`).toBe(true);
    const endingLabels = doc.beats
      .filter((beat) => beat.isEnding)
      .map((beat) => beat.endingLabel);
    expect([...new Set(endingLabels)].sort()).toEqual(["回声再启", "未完的约定", "潮汐公开"].sort());
    expect(endingLabels.length).toBeGreaterThanOrEqual(3);
    expect(doc.beats.length).toBeGreaterThanOrEqual(35);
  });

  describe.skipIf(!RUN)("构建官方长篇包", () => {
    it("写入 tide-archive.axsp 并登记 manifest", () => {
      const { bundle, character, assets } = buildBundle();
      const packed = packAxsp({ project: bundle, characters: [character], assets });
      if (!packed.ok) throw new Error(`打包失败：${packed.error.code}`);
      writeFileSync(new URL(OUT_FILE, OUT_DIR), packed.data);
      const manifestPath = new URL("manifest.json", OUT_DIR);
      const current = existsSync(manifestPath)
        ? (JSON.parse(readFileSync(manifestPath, "utf8")) as string[])
        : [];
      const next = [OUT_FILE, ...current.filter((name) => name !== OUT_FILE)];
      writeFileSync(manifestPath, JSON.stringify(next, null, 2));
      console.log(`[seeds] ${OUT_FILE} (${packed.data.byteLength}B)`);
    }, 60_000);
  });
});