import { describe, expect, it } from "vitest";
import {
  emptyWorld,
  normalizeWorldDocument,
  validateWorld,
  worldPageDepth,
  type WorldDocument,
  type WorldPage,
} from "./world";

const page = (over: Partial<WorldPage> = {}): WorldPage => ({
  id: "page:city",
  name: "交汇港",
  parentPageId: null,
  image: null,
  kind: "region",
  defaultZoom: 1,
  ...over,
});

const world = (over: Partial<WorldDocument> = {}): WorldDocument => ({
  ...emptyWorld(),
  pages: [page()],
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
      sceneRefs: [],
      characterRefs: [],
      ambience: null,
      bgm: null,
      unlockCondition: null,
      icon: null,
    },
  ],
  ...over,
});

describe("世界志文档", () => {
  it("空文档合法；页深从 1 起算并检测嵌套", () => {
    expect(validateWorld(emptyWorld())).toEqual([]);
    const pages = [
      page({ id: "p1" }),
      page({ id: "p2", parentPageId: "p1" }),
      page({ id: "p3", parentPageId: "p2" }),
    ];
    expect(worldPageDepth("p3", pages)).toBe(3);
    expect(worldPageDepth("ghost", pages)).toBe(1);
  });

  it("重复 id、悬挂的页/地点与坏坐标都报错", () => {
    const doc = world({
      pages: [page(), page({ id: "page:city-2" })],
      places: [
        world().places[0]!,
        { ...world().places[0]!, id: "place:bad", pageId: "page:missing", x: 2 },
        { ...world().places[0]!, id: "place:dup" },
        { ...world().places[0]!, id: "place:dup" },
      ],
      routes: [
        { id: "r1", from: "place:shop", to: "place:missing", kind: "path", minutes: 3, label: "" },
      ],
    });
    const issues = validateWorld(doc);
    expect(issues.some((i) => i.message.includes("地点 id 重复"))).toBe(true);
    expect(issues.some((i) => i.message.includes("不存在的页"))).toBe(true);
    expect(issues.some((i) => i.message.includes("坐标不在"))).toBe(true);
    expect(issues.some((i) => i.message.includes("不存在的地点"))).toBe(true);
  });

  it("场景/角色引用按上下文校验，缺引用不阻断文档本身", () => {
    const doc = world({
      places: [
        {
          ...world().places[0]!,
          sceneRefs: ["scene:missing"],
          characterRefs: ["char:yansha", "char:other"],
        },
      ],
    });
    const issues = validateWorld(doc, {
      sceneIds: new Set(["scene:shop"]),
      characterRefs: new Set(["char:yansha"]),
    });
    expect(issues.filter((i) => i.level === "warning")).toHaveLength(2);
  });

  it("页循环报错；坏世界志读入时降级而不崩", () => {
    const cyclic = world({
      pages: [
        page({ id: "p1", parentPageId: "p2" }),
        page({ id: "p2", parentPageId: "p1" }),
      ],
    });
    expect(validateWorld(cyclic).some((issue) => issue.message.includes("成环"))).toBe(true);
    const normalized = normalizeWorldDocument({
      pages: [null, { id: "p1", name: "页" }, { id: "", name: "坏" }],
      places: [{ id: "place", pageId: "p1", name: "点", x: "bad", y: 2 }],
      routes: [{ id: "r", from: "place", to: "ghost" }],
    });
    expect(normalized.document?.pages).toHaveLength(1);
    expect(normalized.document?.places[0]).toMatchObject({ x: 0.5, y: 1 });
    expect(normalized.issues.length).toBeGreaterThan(0);
    expect(normalizeWorldDocument(null).document).toBeNull();
  });

  it("规范化保留完整字段，并降级缺数组/坏条目", () => {
    const complete = normalizeWorldDocument({
      version: 9,
      pages: [
        { id: "p1", name: "页", parentPageId: "p0", image: "assets/map.png", kind: "world", defaultZoom: 99 },
        { id: "p2", name: "室内", kind: "interior" },
      ],
      regions: [
        { id: "r1", pageId: "p1", name: "区", summary: "注", tags: ["a", 2], color: "#fff" },
      ],
      places: [
        {
          id: "pl1", pageId: "p1", name: "点", kind: "shop", x: -2, y: 4,
          regionIds: ["r1"], summary: "简介", sceneRefs: ["s1"], characterRefs: ["c1"],
          ambience: "assets/a.mp3", bgm: "group:shop", unlockCondition: { type: "flag" }, icon: "assets/i.png",
        },
      ],
      routes: [
        { id: "rt1", from: "pl1", to: "pl1", kind: "sea", minutes: 8, label: "水路" },
      ],
    });
    expect(complete.document?.pages[0]).toMatchObject({
      parentPageId: "p0", image: "assets/map.png", kind: "world", defaultZoom: 2.6,
    });
    expect(complete.document?.regions[0]?.tags).toEqual(["a"]);
    expect(complete.document?.places[0]).toMatchObject({ x: 0, y: 1, unlockCondition: { type: "flag" } });
    expect(complete.document?.routes[0]).toMatchObject({ kind: "sea", minutes: 8 });
    expect(normalizeWorldDocument([]).document).toEqual(emptyWorld());
    expect(normalizeWorldDocument("x").document).toEqual(emptyWorld());
    expect(normalizeWorldDocument({ pages: "bad", regions: [null], places: null }).document).toEqual(emptyWorld());
  });

  it("多根页只提示；路线自环提示", () => {
    const doc = world({
      pages: [page(), page({ id: "page:other", name: "另一页" })],
      routes: [
        { id: "r1", from: "place:shop", to: "place:shop", kind: "path", minutes: 1, label: "绕一圈" },
      ],
    });
    const issues = validateWorld(doc);
    expect(issues.some((i) => i.level === "info")).toBe(true);
    expect(issues.some((i) => i.message.includes("首尾是同一个地点"))).toBe(true);
  });
});
