/**
 * 道具 / 场景全局资产池的宿主侧读写分派（v0.8 · 宪章 Phase 7）。
 *
 * 与 playerSaves / achievementDefs 同一形状：分派与「写→回读」收在一处，
 * hook 层只负责 queryKey 与失效，不掺平台判断。
 * 之所以要有注入点：node 测试环境下没有 `window`，本地支若不可注入就等于永不被执行。
 *
 * 失败一律 throw——空列表必须真的意味着「没有条目」，不能意味着「我没读到」。
 */

import type {
  AssetItemCreate,
  AssetItemResponse,
  AssetItemUpdate,
  AssetSceneCreate,
  AssetSceneResponse,
  AssetSceneUpdate,
} from "@/shared/types/asset";
import { itemApi, sceneAssetApi } from "@/shared/api/editor";
import { searchApi } from "@/shared/api/search";
import type { SelectableItem } from "@/shared/api/search";
import { getCreatorId } from "@/shared/lib/creatorId";
import { getStorageProvider } from "@/shared/storage";
import { isTauriEnvironment } from "@/shared/storage/tauriSqlBackend";
import { storedItemToResponse, storedSceneToResponse } from "@/shared/storage/assetRecords";
import { isOfficialCatalog } from "@/shared/storage/starterCatalogFork";
import type {
  StorageProvider,
  StoredAssetItem,
  StoredAssetScene,
  VisibilityScope,
} from "@axiforge/editor-core";

export const assetPoolDeps: {
  isLocal: () => boolean;
  provider: () => Promise<StorageProvider>;
  /**
   * 检索支需要"我是谁"才能在本地池里圈出可见的那部分。
   * 放进注入点而不是就地调 getCreatorId()：node 测试里没有 localStorage，
   * 那个函数会退化成每次一个新的 ephemeral id，本地支的可见性筛就永远筛不出东西——
   * 于是这条支在测试里要么假绿、要么假红，两种都比没测更糟。
   */
  author: () => string;
} = {
  isLocal: isTauriEnvironment,
  provider: getStorageProvider,
  author: getCreatorId,
};

export interface PoolFilters {
  authorId?: string;
  search?: string;
  category?: string;
}

const unwrap = <T>(
  r: { ok: true; data: T } | { ok: false; error: { code: string } },
  what: string,
): T => {
  if (!r.ok) throw new Error(`${what}失败：${r.error.code}`);
  return r.data;
};

const scopeOf = (f: PoolFilters | undefined, includePublic = true): VisibilityScope => ({
  ...(f?.authorId ? { authorId: f.authorId } : {}),
  includePublic,
  ...(f?.search ? { search: f.search } : {}),
});

function pick<T extends { id: string }>(rows: T[], id: string, entity: string): T {
  const hit = rows.find((r) => r.id === id);
  if (!hit) throw new Error(`${entity}回读失败：not_found`);
  return hit;
}

// ---------- 道具 ----------

export async function readItems(filters?: PoolFilters): Promise<AssetItemResponse[]> {
  if (!assetPoolDeps.isLocal()) {
    return itemApi.list({
      ...(filters?.authorId ? { author_id: filters.authorId } : {}),
      ...(filters?.category ? { category: filters.category } : {}),
      ...(filters?.search ? { search: filters.search } : {}),
    });
  }
  const p = await assetPoolDeps.provider();
  const rows = unwrap(await p.listItems(scopeOf(filters)), "道具清单读取");
  const scoped = filters?.category ? rows.filter((i) => i.category === filters.category) : rows;
  return scoped.map(storedItemToResponse);
}

export async function readItem(id: string): Promise<AssetItemResponse> {
  if (!assetPoolDeps.isLocal()) return itemApi.get(id);
  const p = await assetPoolDeps.provider();
  return storedItemToResponse(unwrap(await p.getItem(id), "道具读取"));
}

const NEW_ITEM: Omit<StoredAssetItem, "name" | "authorId"> = {
  id: "",
  description: "",
  category: "日常",
  rarity: "普通",
  mechanismTags: [],
  effects: [],
  imagePath: null,
  soundBindings: {},
  isPublic: false,
  updatedAt: "",
};

export async function createItem(
  data: AssetItemCreate,
  authorId: string,
): Promise<AssetItemResponse> {
  if (!assetPoolDeps.isLocal()) return itemApi.create(data);
  const p = await assetPoolDeps.provider();
  const owner = data.author_id ?? authorId;
  const stored: StoredAssetItem = {
    ...NEW_ITEM,
    name: data.name,
    description: data.description ?? "",
    category: data.category ?? NEW_ITEM.category,
    rarity: data.rarity ?? NEW_ITEM.rarity,
    mechanismTags: data.mechanism_tags ?? [],
    effects: data.effects ?? [],
    imagePath: data.image_path ?? null,
    soundBindings: data.sound_bindings ?? {},
    isPublic: data.is_public ?? false,
    authorId: owner,
  };
  const saved = unwrap(await p.saveItem(stored), "道具保存");
  const rows = unwrap(await p.listItems(scopeOf({ authorId: owner })), "道具回读");
  return storedItemToResponse(pick(rows, saved.id, "道具"));
}

export async function updateItem(
  id: string,
  data: AssetItemUpdate,
  authorId: string,
): Promise<AssetItemResponse> {
  if (!assetPoolDeps.isLocal()) return itemApi.update(id, data);
  const p = await assetPoolDeps.provider();
  const rows = unwrap(await p.listItems(scopeOf({ authorId }, true)), "道具读取");
  const current = pick(rows, id, "道具");
  if (isOfficialCatalog(current.catalogKey, current.authorId)) {
    throw new Error("官方目录条目只读，请先 Fork 再编辑");
  }
  const merged: StoredAssetItem = {
    ...current,
    name: data.name ?? current.name,
    description: data.description ?? current.description,
    category: data.category ?? current.category,
    rarity: data.rarity ?? current.rarity,
    mechanismTags: data.mechanism_tags ?? current.mechanismTags,
    effects: data.effects ?? current.effects,
    imagePath: data.image_path === undefined ? current.imagePath : data.image_path,
    soundBindings: data.sound_bindings ?? current.soundBindings ?? {},
    isPublic: data.is_public ?? current.isPublic,
  };
  const saved = unwrap(await p.saveItem(merged), "道具保存");
  const after = unwrap(await p.listItems(scopeOf({ authorId: current.authorId ?? authorId })), "道具回读");
  return storedItemToResponse(pick(after, saved.id, "道具"));
}

export async function removeItem(id: string): Promise<void> {
  if (!assetPoolDeps.isLocal()) {
    await itemApi.delete(id);
    return;
  }
  const p = await assetPoolDeps.provider();
  const current = unwrap(await p.getItem(id), "道具读取");
  if (isOfficialCatalog(current.catalogKey, current.authorId)) {
    throw new Error("官方目录条目只读，不能删除");
  }
  unwrap(await p.deleteItem(id), "道具删除");
}

// ---------- 场景 ----------

export async function readScenes(filters?: PoolFilters): Promise<AssetSceneResponse[]> {
  if (!assetPoolDeps.isLocal()) {
    return sceneAssetApi.list({
      ...(filters?.authorId ? { author_id: filters.authorId } : {}),
      ...(filters?.search ? { search: filters.search } : {}),
    });
  }
  const p = await assetPoolDeps.provider();
  const rows = unwrap(await p.listScenes(scopeOf(filters)), "场景清单读取");
  return rows.map(storedSceneToResponse);
}

export async function readScene(id: string): Promise<AssetSceneResponse> {
  if (!assetPoolDeps.isLocal()) return sceneAssetApi.get(id);
  const p = await assetPoolDeps.provider();
  return storedSceneToResponse(unwrap(await p.getScene(id), "场景读取"));
}

const NEW_SCENE: Omit<StoredAssetScene, "name" | "authorId"> = {
  id: "",
  description: "",
  location: null,
  atmosphere: null,
  era: null,
  worldSetting: null,
  rules: null,
  tags: [],
  nodeTemplates: [],
  imagePath: null,
  isPublic: false,
  updatedAt: "",
};

export async function createScene(
  data: AssetSceneCreate,
  authorId: string,
): Promise<AssetSceneResponse> {
  if (!assetPoolDeps.isLocal()) return sceneAssetApi.create(data);
  const p = await assetPoolDeps.provider();
  const owner = data.author_id ?? authorId;
  const stored: StoredAssetScene = {
    ...NEW_SCENE,
    name: data.name,
    description: data.description ?? "",
    location: data.location ?? null,
    atmosphere: data.atmosphere ?? null,
    era: data.era ?? null,
    worldSetting: data.world_setting ?? null,
    rules: data.rules ?? null,
    tags: data.tags ?? [],
    nodeTemplates: data.node_templates ?? [],
    states: (data.states ?? []).map((state) => ({
      key: state.key,
      name: state.name,
      imagePath: state.image_path,
      ...(state.description ? { description: state.description } : {}),
    })),
    imagePath: data.image_path ?? null,
    isPublic: data.is_public ?? false,
    authorId: owner,
  };
  const saved = unwrap(await p.saveScene(stored), "场景保存");
  const rows = unwrap(await p.listScenes(scopeOf({ authorId: owner })), "场景回读");
  return storedSceneToResponse(pick(rows, saved.id, "场景"));
}

export async function updateScene(
  id: string,
  data: AssetSceneUpdate,
  authorId: string,
): Promise<AssetSceneResponse> {
  if (!assetPoolDeps.isLocal()) return sceneAssetApi.update(id, data);
  const p = await assetPoolDeps.provider();
  const rows = unwrap(await p.listScenes(scopeOf({ authorId })), "场景读取");
  const current = pick(rows, id, "场景");
  if (isOfficialCatalog(current.catalogKey, current.authorId)) {
    throw new Error("官方目录条目只读，请先 Fork 再编辑");
  }
  const merged: StoredAssetScene = {
    ...current,
    name: data.name ?? current.name,
    description: data.description ?? current.description,
    location: data.location === undefined ? current.location : data.location,
    atmosphere: data.atmosphere === undefined ? current.atmosphere : data.atmosphere,
    era: data.era === undefined ? current.era : data.era,
    worldSetting: data.world_setting === undefined ? current.worldSetting : data.world_setting,
    rules: data.rules === undefined ? current.rules : data.rules,
    tags: data.tags ?? current.tags,
    nodeTemplates: data.node_templates ?? current.nodeTemplates,
    states: data.states
      ? data.states.map((state) => ({
          key: state.key,
          name: state.name,
          imagePath: state.image_path,
          ...(state.description ? { description: state.description } : {}),
        }))
      : current.states,
    imagePath: data.image_path === undefined ? current.imagePath : data.image_path,
    isPublic: data.is_public ?? current.isPublic,
  };
  const saved = unwrap(await p.saveScene(merged), "场景保存");
  const after = unwrap(await p.listScenes(scopeOf({ authorId: current.authorId ?? authorId })), "场景回读");
  return storedSceneToResponse(pick(after, saved.id, "场景"));
}

export async function removeScene(id: string): Promise<void> {
  if (!assetPoolDeps.isLocal()) {
    await sceneAssetApi.delete(id);
    return;
  }
  const p = await assetPoolDeps.provider();
  const current = unwrap(await p.getScene(id), "场景读取");
  if (isOfficialCatalog(current.catalogKey, current.authorId)) {
    throw new Error("官方目录条目只读，不能删除");
  }
  unwrap(await p.deleteScene(id), "场景删除");
}

// ---------- 编排台「从舞台库导入」的候选检索 ----------

/**
 * 后端口径（`platform/search_router.py:140`/`:157`）：空白查询返回空、按 name 子串匹配、上限 8 条。
 * 桌面没有"别人的公开池"，候选换成**本地池里我可见的那一份**（自有 + 已公开）；
 * 空白与上限两条口径逐字保留——候选集不同是有意的，返回形状与截断长度不该再不同。
 *
 * 这一格只有在导入本身也本地化之后才成立：只把 fetcher 换掉会得到"搜得到、点下去必败"，
 * 宪章 S13-2b 记的就是这个顺序问题。S13-2c 的道具侧同一形状：
 * `project_asset_refs` 建表 + 读路径 + `addItemRef` 改线在这一批一起落了，检索才不再是空转。
 */
const IMPORT_LIMIT = 8;

export async function searchImportScenes(q: string): Promise<SelectableItem[]> {
  if (!q.trim()) return [];
  if (!assetPoolDeps.isLocal()) return searchApi.scenes(q);
  const rows = await readScenes({ authorId: assetPoolDeps.author(), search: q });
  return rows.slice(0, IMPORT_LIMIT).map((r) => ({ id: r.id, name: r.name }));
}

export async function searchImportItems(q: string): Promise<SelectableItem[]> {
  if (!q.trim()) return [];
  if (!assetPoolDeps.isLocal()) return searchApi.items(q);
  const rows = await readItems({ authorId: assetPoolDeps.author(), search: q });
  return rows.slice(0, IMPORT_LIMIT).map((r) => ({ id: r.id, name: r.name }));
}
