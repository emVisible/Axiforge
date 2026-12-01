import { describe, expect, it } from "vitest";
import {
  applyMapInstruction,
  initialMapState,
  normalizeMapState,
  type MapRuntimeState,
} from "./map";
import { emptyWorld, type WorldDocument } from "./world";

const world: WorldDocument = {
  ...emptyWorld(),
  pages: [
    { id: "p1", name: "港", parentPageId: null, image: null, kind: "region", defaultZoom: 1 },
    { id: "p2", name: "岛", parentPageId: null, image: null, kind: "region", defaultZoom: 1 },
  ],
  places: [
    {
      id: "a", pageId: "p1", name: "店", kind: "shop", x: 0.4, y: 0.5,
      regionIds: [], summary: "", sceneRefs: [], characterRefs: [],
      ambience: null, bgm: null, unlockCondition: null, icon: null,
    },
    {
      id: "b", pageId: "p2", name: "码头", kind: "port", x: 0.5, y: 0.5,
      regionIds: [], summary: "", sceneRefs: [], characterRefs: [],
      ambience: null, bgm: null, unlockCondition: null, icon: null,
    },
  ],
  routes: [{ id: "r", from: "a", to: "b", kind: "path", minutes: 3, label: "" }],
};

describe("世界志运行时", () => {
  it("初始状态取第一页与全部 known routes", () => {
    const state = initialMapState(world);
    expect(state).toMatchObject({ pageId: "p1", currentPlaceId: null });
    expect(state.knownRouteIds).toEqual(["r"]);
  });

  it("goto 按 id 或显示名解析、解锁并切页；open 可指定页", () => {
    const initial = initialMapState(world);
    const moved = applyMapInstruction(initial, world, "goto", "码头");
    expect(moved).toMatchObject({ currentPlaceId: "b", pageId: "p2" });
    expect(moved.unlockedPlaceIds).toEqual(["b"]);
    expect(applyMapInstruction(moved, world, "unlock", "店").unlockedPlaceIds).toEqual(["b", "a"]);
    expect(applyMapInstruction(moved, world, "open", "港").pageId).toBe("p1");
    expect(applyMapInstruction(moved, world, "close", null).pageId).toBe("p2");
    expect(initial.currentPlaceId).toBeNull();
  });

  it("open 无目标取当前页/首页；close 不跳页；未知目标不写入", () => {
    const state = initialMapState(world);
    expect(applyMapInstruction(state, world, "open", null).pageId).toBe("p1");
    const moved = applyMapInstruction(state, world, "goto", "码头");
    expect(applyMapInstruction(moved, world, "close", null).pageId).toBe("p2");
    expect(applyMapInstruction(moved, world, "unlock", "ghost")).toEqual(moved);
    expect(applyMapInstruction(state, world, "open", "不存在").pageId).toBe("p1");
  });

  it("坏存档状态归一为可用状态", () => {
    expect(normalizeMapState(null, world)).toMatchObject({ pageId: "p1", unlockedPlaceIds: [] });
    expect(normalizeMapState({ unlockedPlaceIds: ["a", 2], knownRouteIds: [] }, world)).toEqual({
      currentPlaceId: null,
      pageId: "p1",
      unlockedPlaceIds: ["a"],
      knownRouteIds: [],
    });
    expect(normalizeMapState({}, world)).toMatchObject({ pageId: "p1", currentPlaceId: null });
    const state: MapRuntimeState = { currentPlaceId: "a", pageId: "p1", unlockedPlaceIds: ["a"], knownRouteIds: [] };
    expect(applyMapInstruction(state, null, "goto", "b")).toBe(state);
  });
});
