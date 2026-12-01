import { describe, expect, it } from "vitest";
import { emptyWorld, parseWorldArtifact } from "@axiforge/core";
import { migrateProjectWorld } from "./worldMigration";
import { emptyProjectMetadata, type ProjectBundle } from "./storage/types";

const project: ProjectBundle = {
  meta: {
    id: "proj-echo",
    title: "回声工程",
    updatedAt: "2026-11-28T00:00:00.000Z",
    isPublic: false,
    ...emptyProjectMetadata(),
  },
  axsSource: null,
  nodes: [],
  edges: [],
  scenes: [
    { id: "scene:shop", title: "回声修复店" },
    { id: "scene:platform", title: "三号站台" },
  ],
  roles: [{ id: "role-1", characterRefId: "yansha" }],
  assetRefs: [{ id: "ref-1", projectId: "proj-echo", assetType: "item", assetId: "item:bell" }],
  world: {
    ...emptyWorld(),
    pages: [
      { id: "page:world", name: "交汇港", parentPageId: null, image: null, kind: "world", defaultZoom: 1 },
      { id: "page:city", name: "旧城区", parentPageId: "page:world", image: null, kind: "region", defaultZoom: 1 },
    ],
    places: [
      {
        id: "place:shop",
        pageId: "page:city",
        name: "回声修复店",
        kind: "shop",
        x: 0.4,
        y: 0.6,
        regionIds: [],
        summary: "",
        sceneRefs: ["scene:shop"],
        characterRefs: ["yansha"],
        ambience: null,
        bgm: null,
        unlockCondition: null,
        icon: null,
      },
      {
        id: "place:platform",
        pageId: "page:city",
        name: "三号站台",
        kind: "station",
        x: 0.7,
        y: 0.3,
        regionIds: [],
        summary: "",
        sceneRefs: ["scene:platform"],
        characterRefs: [],
        ambience: null,
        bgm: null,
        unlockCondition: null,
        icon: null,
      },
    ],
    routes: [
      {
        id: "route:shop-platform",
        from: "place:shop",
        to: "place:platform",
        kind: "path",
        minutes: 8,
        label: "下石阶",
      },
    ],
  },
};

describe("项目世界迁移适配器", () => {
  it("把项目 world.json 迁成世界包，并把当前项目登记为故事", () => {
    const result = migrateProjectWorld(project);
    expect(result.world?.id).toBe("world:proj-echo");
    expect(result.world?.stories).toEqual([
      { projectId: "proj-echo", title: "回声工程" },
    ]);
    expect(result.world?.maps).toHaveLength(2);
    expect(result.world?.maps[1]?.pins).toHaveLength(2);
    expect(result.world?.maps[1]?.routes[0]).toMatchObject({
      fromPinId: "place:shop",
      toPinId: "place:platform",
      minutes: 8,
    });
    expect(result.issues).toEqual([]);
    expect(result.artifact?.world.id).toBe("world:proj-echo");
    const parsed = parseWorldArtifact(JSON.stringify(result.artifact!));
    expect(parsed.artifact?.world.id).toBe("world:proj-echo");
  });

  it("没有 world 时返回 null；迁移有问题时不给导出包", () => {
    expect(migrateProjectWorld({ ...project, world: null })).toEqual({
      world: null,
      artifact: null,
      issues: [],
    });
    const broken: ProjectBundle = {
      ...project,
      world: {
        ...project.world!,
        places: [{ ...project.world!.places[0]!, pageId: "page:ghost" }],
      },
    };
    const result = migrateProjectWorld(broken);
    expect(result.world).not.toBeNull();
    expect(result.artifact).toBeNull();
    expect(result.issues.join()).toContain("挂在不存在的页");
  });

  it("includeProjectAsStory=false 时不登记项目", () => {
    expect(
      migrateProjectWorld(project, { includeProjectAsStory: false }).world?.stories,
    ).toEqual([]);
    expect(
      migrateProjectWorld(project, { worldId: "world:custom", title: "自定义世界" }).world,
    ).toMatchObject({ id: "world:custom", title: "自定义世界" });
  });
});
