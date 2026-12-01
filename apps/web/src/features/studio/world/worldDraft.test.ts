import { describe, expect, it } from "vitest";
import { emptyWorld } from "@axiforge/core";
import {
  addRegion,
  createPage,
  createPlace,
  createPlaceFromScene,
  createRoute,
  createWorldWithRoot,
  deletePageCascade,
  deletePlaceCascade,
  deleteRegion,
  pageTree,
  updatePlace,
} from "./worldDraft";

describe("世界志草稿", () => {
  it("根页 → 子页树；删父页会级联子页、地点与路线", () => {
    const root = createWorldWithRoot();
    const child = createPage(root.doc, root.page.id);
    const place = createPlace(child.doc, child.page.id, 0.4, 0.6);
    const child2 = createPage(place.doc, child.page.id);
    const route = createRoute(place.doc, place.place.id, place.place.id);
    const doc = {
      ...child2.doc,
      routes: [
        { id: "r1", from: place.place.id, to: "ghost", kind: "path" as const, minutes: null, label: "" },
      ],
    };
    expect(pageTree(doc).map((item) => item.page.id)).toEqual([
      root.page.id,
      child.page.id,
      child2.page.id,
    ]);
    const removed = deletePageCascade(doc, child.page.id);
    expect(removed.pages.map((page) => page.id)).toEqual([root.page.id]);
    expect(removed.places).toEqual([]);
    expect(removed.routes).toEqual([]);
    expect(route.route).toBeNull();
  });

  it("新地点坐标夹在 0–1；删地点清掉两端路线", () => {
    const root = createWorldWithRoot();
    const a = createPlace(root.doc, root.page.id, -2, 3);
    const b = createPlace(a.doc, root.page.id, 0.8, 0.2);
    const linked = createRoute(b.doc, a.place.id, b.place.id).doc;
    const removed = deletePlaceCascade(linked, a.place.id);
    expect(a.place).toMatchObject({ x: 0, y: 1 });
    expect(removed.routes).toEqual([]);
    expect(updatePlace(linked, b.place.id, { name: "码头" }).places[1]?.name).toBe("码头");
  });

  it("删区域会同时从地点上摘掉引用", () => {
    const root = createWorldWithRoot();
    const place = createPlace(root.doc, root.page.id, 0.5, 0.5);
    const region = addRegion(place.doc, root.page.id);
    const linked = updatePlace(region.doc, place.place.id, {
      regionIds: [region.region.id],
    });
    const removed = deleteRegion(linked, region.region.id);
    expect(removed.regions).toEqual([]);
    expect(removed.places[0]?.regionIds).toEqual([]);
  });

  it("从场景生成地点：名称取场景标题，并自动挂上场景引用", () => {
    const root = createWorldWithRoot();
    const created = createPlaceFromScene(root.doc, root.page.id, {
      id: "scene:shop",
      title: "回声修复店",
    });
    expect(created.place).toMatchObject({
      name: "回声修复店",
      sceneRefs: ["scene:shop"],
      x: 0.5,
      y: 0.5,
    });
  });

  it("页面可多根；页循环仍列在树里供作者修复", () => {
    expect(pageTree(emptyWorld())).toEqual([]);
    const root = createWorldWithRoot();
    const second = createPage(root.doc, null);
    expect(pageTree(second.doc)).toHaveLength(2);
    const cyclic = {
      ...emptyWorld(),
      pages: [
        { id: "p1", name: "甲", parentPageId: "p2", image: null, kind: "region" as const, defaultZoom: 1 },
        { id: "p2", name: "乙", parentPageId: "p1", image: null, kind: "region" as const, defaultZoom: 1 },
      ],
    };
    expect(pageTree(cyclic)).toHaveLength(2);
  });
});
