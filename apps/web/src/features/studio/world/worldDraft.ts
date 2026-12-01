import {
  emptyWorld,
  type WorldDocument,
  type WorldPage,
  type WorldPageKind,
  type WorldPlace,
  type WorldPlaceKind,
  type WorldRegion,
  type WorldRoute,
  type WorldRouteKind,
} from "@axiforge/core";

export const PAGE_KIND_LABEL: Record<WorldPageKind, string> = {
  world: "世界图",
  region: "区域图",
  interior: "室内图",
};

export const PLACE_KIND_LABEL: Record<WorldPlaceKind, string> = {
  town: "城镇",
  shop: "店铺",
  station: "站台",
  port: "码头",
  forest: "林地",
  ruin: "遗迹",
  home: "住处",
  other: "其它",
};

export const ROUTE_KIND_LABEL: Record<WorldRouteKind, string> = {
  path: "小径",
  road: "道路",
  sea: "水路",
  rail: "轨道",
  portal: "门径",
};

function newId(prefix: string): string {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}:${random}`;
}

export function createWorldWithRoot(): { doc: WorldDocument; page: WorldPage } {
  const page: WorldPage = {
    id: newId("page"),
    name: "世界图",
    parentPageId: null,
    image: null,
    kind: "world",
    defaultZoom: 1,
  };
  return { doc: { ...emptyWorld(), pages: [page] }, page };
}

export function createPage(
  doc: WorldDocument,
  parentPageId: string | null,
): { doc: WorldDocument; page: WorldPage } {
  const page: WorldPage = {
    id: newId("page"),
    name: parentPageId ? "新区域图" : "新地图页",
    parentPageId,
    image: null,
    kind: parentPageId ? "region" : "world",
    defaultZoom: 1,
  };
  return { doc: { ...doc, pages: [...doc.pages, page] }, page };
}

export function updatePage(
  doc: WorldDocument,
  pageId: string,
  patch: Partial<Omit<WorldPage, "id">>,
): WorldDocument {
  return {
    ...doc,
    pages: doc.pages.map((page) => (page.id === pageId ? { ...page, ...patch } : page)),
  };
}

export function deletePageCascade(doc: WorldDocument, pageId: string): WorldDocument {
  const removedPages = new Set<string>();
  const collect = (id: string) => {
    if (removedPages.has(id)) return;
    removedPages.add(id);
    for (const child of doc.pages) {
      if (child.parentPageId === id) collect(child.id);
    }
  };
  collect(pageId);
  const removedPlaces = new Set(
    doc.places.filter((place) => removedPages.has(place.pageId)).map((place) => place.id),
  );
  return {
    ...doc,
    pages: doc.pages.filter((page) => !removedPages.has(page.id)),
    regions: doc.regions.filter((region) => !removedPages.has(region.pageId)),
    places: doc.places.filter((place) => !removedPages.has(place.pageId)),
    routes: doc.routes.filter(
      (route) => !removedPlaces.has(route.from) && !removedPlaces.has(route.to),
    ),
  };
}

export function createPlace(
  doc: WorldDocument,
  pageId: string,
  x: number,
  y: number,
): { doc: WorldDocument; place: WorldPlace } {
  const place: WorldPlace = {
    id: newId("place"),
    pageId,
    name: "新地点",
    kind: "other",
    x: Math.min(1, Math.max(0, x)),
    y: Math.min(1, Math.max(0, y)),
    regionIds: [],
    summary: "",
    sceneRefs: [],
    characterRefs: [],
    ambience: null,
    bgm: null,
    unlockCondition: null,
    icon: null,
  };
  return { doc: { ...doc, places: [...doc.places, place] }, place };
}

export function createPlaceFromScene(
  doc: WorldDocument,
  pageId: string,
  scene: { id: string; title: string },
): { doc: WorldDocument; place: WorldPlace } {
  const created = createPlace(doc, pageId, 0.5, 0.5);
  const next = updatePlace(created.doc, created.place.id, {
    name: scene.title,
    sceneRefs: [scene.id],
  });
  return { doc: next, place: next.places.find((place) => place.id === created.place.id)! };
}

export function updatePlace(
  doc: WorldDocument,
  placeId: string,
  patch: Partial<Omit<WorldPlace, "id">>,
): WorldDocument {
  return {
    ...doc,
    places: doc.places.map((place) =>
      place.id === placeId ? { ...place, ...patch } : place,
    ),
  };
}

export function deletePlaceCascade(doc: WorldDocument, placeId: string): WorldDocument {
  return {
    ...doc,
    places: doc.places.filter((place) => place.id !== placeId),
    routes: doc.routes.filter((route) => route.from !== placeId && route.to !== placeId),
  };
}

export function createRoute(
  doc: WorldDocument,
  from: string,
  to: string,
): { doc: WorldDocument; route: WorldRoute | null } {
  if (from === to) return { doc, route: null };
  const route: WorldRoute = {
    id: newId("route"),
    from,
    to,
    kind: "path",
    minutes: null,
    label: "",
  };
  return { doc: { ...doc, routes: [...doc.routes, route] }, route };
}

export function updateRoute(
  doc: WorldDocument,
  routeId: string,
  patch: Partial<Omit<WorldRoute, "id">>,
): WorldDocument {
  return {
    ...doc,
    routes: doc.routes.map((route) =>
      route.id === routeId ? { ...route, ...patch } : route,
    ),
  };
}

export function deleteRoute(doc: WorldDocument, routeId: string): WorldDocument {
  return { ...doc, routes: doc.routes.filter((route) => route.id !== routeId) };
}

export function addRegion(doc: WorldDocument, pageId: string): { doc: WorldDocument; region: WorldRegion } {
  const region: WorldRegion = {
    id: newId("region"),
    pageId,
    name: "新区域",
    summary: "",
    tags: [],
    color: null,
  };
  return { doc: { ...doc, regions: [...doc.regions, region] }, region };
}

export function updateRegion(
  doc: WorldDocument,
  regionId: string,
  patch: Partial<Omit<WorldRegion, "id">>,
): WorldDocument {
  return {
    ...doc,
    regions: doc.regions.map((region) =>
      region.id === regionId ? { ...region, ...patch } : region,
    ),
  };
}

export function deleteRegion(doc: WorldDocument, regionId: string): WorldDocument {
  return {
    ...doc,
    regions: doc.regions.filter((region) => region.id !== regionId),
    places: doc.places.map((place) => ({
      ...place,
      regionIds: place.regionIds.filter((id) => id !== regionId),
    })),
  };
}

export interface PageTreeItem {
  readonly page: WorldPage;
  readonly depth: number;
}

export function pageTree(doc: WorldDocument): PageTreeItem[] {
  const byParent = new Map<string | null, WorldPage[]>();
  for (const page of doc.pages) {
    const key = page.parentPageId && doc.pages.some((p) => p.id === page.parentPageId)
      ? page.parentPageId
      : null;
    byParent.set(key, [...(byParent.get(key) ?? []), page]);
  }
  const out: PageTreeItem[] = [];
  const seen = new Set<string>();
  const visit = (parentId: string | null, depth: number) => {
    for (const page of byParent.get(parentId) ?? []) {
      if (seen.has(page.id)) continue;
      seen.add(page.id);
      out.push({ page, depth });
      visit(page.id, depth + 1);
    }
  };
  visit(null, 0);
  // 页循环或坏父引用会让整棵分支没有根；仍然把它们作为根列出来，作者才能在体检提示下修回去。
  for (const page of doc.pages) {
    if (!seen.has(page.id)) {
      seen.add(page.id);
      out.push({ page, depth: 0 });
    }
  }
  return out;
}

export function pagePlaces(doc: WorldDocument, pageId: string): WorldPlace[] {
  return doc.places.filter((place) => place.pageId === pageId);
}

export function pageRoutes(doc: WorldDocument, pageId: string): WorldRoute[] {
  const ids = new Set(pagePlaces(doc, pageId).map((place) => place.id));
  return doc.routes.filter((route) => ids.has(route.from) || ids.has(route.to));
}

export function pageDescendantIds(doc: WorldDocument, pageId: string): Set<string> {
  const out = new Set<string>();
  const visit = (id: string) => {
    for (const page of doc.pages) {
      if (page.parentPageId === id && !out.has(page.id)) {
        out.add(page.id);
        visit(page.id);
      }
    }
  };
  visit(pageId);
  return out;
}

export function pageBreadcrumb(doc: WorldDocument, pageId: string): WorldPage[] {
  const byId = new Map(doc.pages.map((page) => [page.id, page]));
  const out: WorldPage[] = [];
  const seen = new Set<string>();
  let current = byId.get(pageId);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    out.unshift(current);
    current = current.parentPageId ? byId.get(current.parentPageId) : undefined;
  }
  return out;
}
