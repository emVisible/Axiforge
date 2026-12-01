import { describe, expect, it } from "vitest";
import { emptyRelationsMeta, emptyWorld } from "@axiforge/core";
import type { ProjectBundle } from "./storage/records";
import {
  remapCharacterIds,
  remapInstructionAssets,
  remapManuscriptSceneRefs,
  remapNodeIds,
  remapWorldSceneRefs,
} from "./axspRemap";

describe("remapInstructionAssets", () => {
  it("把 bg / bgm / se / voice 与封面 ref 换到接收方 ref", () => {
    const bundle = {
      meta: { id: "p", title: "音频", updatedAt: "", coverImage: "assets/cover.png" },
      axsSource: "",
      nodes: [
        {
          id: "n1",
          stageId: null,
          editorData: {},
          narrativeData: {
            script: [
              { op: "bg", image: "assets/bg.png" },
              { op: "bgm", track: "assets/bgm.mp3", loop: true },
              { op: "se", sound: "assets/se.mp3" },
              { op: "voice", sound: "assets/voice.mp3" },
              { op: "say", characterId: "c1", text: "你好" },
            ],
          },
          sortOrder: 0,
        },
      ],
      edges: [],
      scenes: [],
      roles: [],
      assetRefs: [],
    } as unknown as ProjectBundle;

    const mapped = remapInstructionAssets(bundle, {
      "assets/cover.png": "assets/new-cover.png",
      "assets/bg.png": "assets/new-bg.png",
      "assets/bgm.mp3": "assets/new-bgm.mp3",
      "assets/se.mp3": "assets/new-se.mp3",
      "assets/voice.mp3": "assets/new-voice.mp3",
    });
    expect(mapped.meta.coverImage).toBe("assets/new-cover.png");
    expect(mapped.nodes[0]!.narrativeData.script).toMatchObject([
      { op: "bg", image: "assets/new-bg.png" },
      { op: "bgm", track: "assets/new-bgm.mp3" },
      { op: "se", sound: "assets/new-se.mp3" },
      { op: "voice", sound: "assets/new-voice.mp3" },
      { op: "say", characterId: "c1" },
    ]);
  });

  it("关系对的角色 ref 随导入换身份，pair id 同步", () => {
    const bundle = {
      meta: { id: "p", title: "关系", updatedAt: "" },
      axsSource: "",
      nodes: [],
      edges: [],
      scenes: [],
      roles: [],
      assetRefs: [],
      relations: {
        ...emptyRelationsMeta(),
        pairs: [
          {
            id: "char-1.player",
            from: "char-1",
            to: "player",
            initial: { closeness: 2, trust: 1 },
            notes: "",
          },
        ],
      },
    } as unknown as ProjectBundle;

    const mapped = remapCharacterIds(bundle, { "char-1": "char-new" });
    expect(mapped.relations?.pairs[0]).toMatchObject({
      id: "char-new.player",
      from: "char-new",
      to: "player",
    });
  });

  it("世界志的地点场景/人物引用随导入换身份", () => {
    const world = {
      ...emptyWorld(),
      pages: [
        { id: "page:city", name: "交汇港", parentPageId: null, image: "assets/map.png", kind: "region", defaultZoom: 1 },
      ],
      places: [
        {
          id: "place:shop", pageId: "page:city", name: "回声修复店", kind: "shop",
          x: 0.4, y: 0.6, regionIds: [], summary: "", sceneRefs: ["scene-1"],
          characterRefs: ["char-1"], ambience: null, bgm: null,
          unlockCondition: { type: "relationship", key: "char-1.player.trust", operator: "gte", value: 1 },
          icon: "assets/icon.png",
        },
      ],
    };
    const bundle = {
      meta: { id: "p", title: "世界", updatedAt: "" },
      axsSource: "", nodes: [], edges: [], scenes: [], roles: [], assetRefs: [], world,
    } as unknown as ProjectBundle;
    const mapped = remapWorldSceneRefs(
      remapCharacterIds(bundle, { "char-1": "char-new" }),
      { "scene-1": "scene-new" },
    );
    const place = mapped.world?.places[0];
    expect(place?.sceneRefs).toEqual(["scene-new"]);
    expect(place?.characterRefs).toEqual(["char-new"]);
    expect(place?.unlockCondition).toMatchObject({ key: "char-new.player.trust" });
  });

  it("世界志素材 ref 也随导入改写；没有世界/空映射不造新对象", () => {
    const bundle = {
      meta: { id: "p", title: "世界", updatedAt: "", coverImage: null },
      axsSource: "", nodes: [], edges: [], scenes: [], roles: [], assetRefs: [],
      world: {
        ...emptyWorld(),
        pages: [
          { id: "page:city", name: "城", parentPageId: null, image: "assets/map.png", kind: "region", defaultZoom: 1 },
        ],
        places: [
          {
            id: "place:shop", pageId: "page:city", name: "店", kind: "shop",
            x: 0.5, y: 0.5, regionIds: [], summary: "", sceneRefs: [], characterRefs: [],
            ambience: "assets/amb.mp3", bgm: "assets/bgm.mp3", unlockCondition: null,
            icon: "assets/icon.png",
          },
        ],
      },
    } as unknown as ProjectBundle;
    const mapped = remapInstructionAssets(bundle, {
      "assets/map.png": "assets/new-map.png",
      "assets/amb.mp3": "assets/new-amb.mp3",
      "assets/bgm.mp3": "assets/new-bgm.mp3",
      "assets/icon.png": "assets/new-icon.png",
    });
    expect(mapped.world?.pages[0]?.image).toBe("assets/new-map.png");
    expect(mapped.world?.places[0]).toMatchObject({
      icon: "assets/new-icon.png",
      ambience: "assets/new-amb.mp3",
      bgm: "assets/new-bgm.mp3",
    });
    expect(remapWorldSceneRefs(bundle, {})).toBe(bundle);
    expect(remapWorldSceneRefs({ ...bundle, world: null }, { "a": "b" })).toEqual({
      ...bundle, world: null,
    });
  });

  it("空映射原样返回，/media 直链不在映射里时保持", () => {
    const bundle = { meta: { coverImage: "/media/bg.jpg" }, nodes: [], edges: [], scenes: [], roles: [], axsSource: "", assetRefs: [] } as unknown as ProjectBundle;
    expect(remapInstructionAssets(bundle, {})).toBe(bundle);
  });

  it("稿本的 Beat/角色/关系/场景引用随导入重映射", () => {
    const bundle = {
      meta: { id: "p", title: "稿本", updatedAt: "" },
      axsSource: "",
      nodes: [
        { id: "n1", stageId: null, editorData: {}, narrativeData: {}, sortOrder: 0 },
      ],
      edges: [],
      scenes: [],
      roles: [],
      assetRefs: [],
      manuscript: {
        version: 1,
        title: "稿本",
        chapters: [
          {
            id: "ch1",
            title: "第一章",
            body: "",
            beatId: "n1",
            refs: [
              { kind: "character", id: "char-1" },
              { kind: "relation", id: "char-1.player" },
              { kind: "scene", id: "scene-1" },
            ],
          },
        ],
      },
    } as unknown as ProjectBundle;

    const chars = remapCharacterIds(bundle, { "char-1": "char-new" });
    expect(chars.manuscript?.chapters[0]?.refs).toMatchObject([
      { kind: "character", id: "char-new" },
      { kind: "relation", id: "char-new.player" },
      { kind: "scene", id: "scene-1" },
    ]);

    const scenes = remapManuscriptSceneRefs(chars, { "scene-1": "scene-new" });
    expect(scenes.manuscript?.chapters[0]?.refs?.[2]?.id).toBe("scene-new");

    const nodes = remapNodeIds(scenes);
    expect(nodes.manuscript?.chapters[0]?.beatId).toBe(nodes.nodes[0]?.id);
    expect(nodes.manuscript?.chapters[0]?.beatId).not.toBe("n1");
  });

  it("稿本无引用/无 Beat/空映射时保持原样", () => {
    const bare = {
      meta: { id: "p", title: "稿本", updatedAt: "" },
      axsSource: "",
      nodes: [],
      edges: [],
      scenes: [],
      roles: [],
      assetRefs: [],
      manuscript: {
        version: 1,
        title: "稿本",
        chapters: [{ id: "ch1", title: "第一章", body: "" }],
      },
    } as unknown as ProjectBundle;
    expect(remapManuscriptSceneRefs(bare, { "scene-1": "scene-new" })).toEqual(bare);
    expect(remapManuscriptSceneRefs(bare, {})).toBe(bare);
    expect(remapManuscriptSceneRefs({ ...bare, manuscript: null }, { "a": "b" })).toEqual({
      ...bare,
      manuscript: null,
    });
    const chars = remapCharacterIds(bare, { "char-1": "char-new" });
    expect(chars.manuscript?.chapters[0]?.refs).toBeUndefined();
    const nodes = remapNodeIds(chars);
    expect(nodes.manuscript?.chapters[0]?.beatId).toBeUndefined();
  });
});
