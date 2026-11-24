/**
 * 官方起始目录的浏览与 Fork（云端 / 桌面同一实现）。
 *
 * 两条约束：
 * - 官方条目**只读**：写路径按 `catalogKey + OFFICIAL_AUTHOR` 拒绝，不以界面藏按钮为唯一防线；
 * - Fork 是**新记录 + 复制素材**：新 id、归当前创作者、私有、不带 catalogKey；
 *   立绘/差分/背景字节经当前 Provider 的 readAsset→saveAsset 复制（内容寻址下同图天然去重）。
 *
 * 平台差异只留在 Provider 里：浏览器是 HTTP（saveAsset 会重新上传），桌面是 SQLite + 本地文件。
 */

import type {
  StorageProvider,
  StoredAssetItem,
  StoredAssetScene,
  StoredCharacter,
} from "@axiforge/editor-core";
import type { Character } from "@/shared/types/character";
import type { AssetItemResponse, AssetSceneResponse } from "@/shared/types/asset";
import { getStorageProvider, storedCharacterToResponse } from "@/shared/storage";
import { getCreatorId } from "@/shared/lib/creatorId";
import { storedItemToResponse, storedSceneToResponse } from "./assetRecords";

export const OFFICIAL_AUTHOR = "axiforge-official";
export type StarterKind = "character" | "item" | "scene";

export function isOfficialCatalog(
  catalogKey: string | null | undefined,
  authorId: string | null | undefined,
): boolean {
  return Boolean(catalogKey) && authorId === OFFICIAL_AUTHOR;
}

export const starterForkDeps: {
  provider: () => Promise<StorageProvider>;
  author: () => string;
} = {
  provider: getStorageProvider,
  author: getCreatorId,
};

const unwrap = <T>(
  r: { ok: true; data: T } | { ok: false; error: { code: string } },
  what: string,
): T => {
  if (!r.ok) throw new Error(`${what}失败：${r.error.code}`);
  return r.data;
};

function copyName(name: string): string {
  return `${name}（我的副本）`;
}

function mimeOf(ref: string): string {
  const ext = ref.split(".").pop()?.toLowerCase();
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "webp") return "image/webp";
  if (ext === "gif") return "image/gif";
  if (ext === "svg") return "image/svg+xml";
  if (ext === "mp3") return "audio/mpeg";
  if (ext === "ogg") return "audio/ogg";
  if (ext === "wav") return "audio/wav";
  return "image/png";
}

/** 直链素材（随包媒体 / 上传 URL / data URI）不归 Provider 管，原样保留即可 */
function isDirectRef(ref: string): boolean {
  return ref.startsWith("/") || /^(https?:|data:)/.test(ref);
}

/** 复制一个素材 ref；空引用原样返回（没有素材不是错误） */
async function copyRef(p: StorageProvider, ref: string | null): Promise<string | null> {
  if (!ref) return null;
  const bytes = await p.readAsset(ref);
  if (!bytes.ok) {
    // `/media/...` 随应用分发、`/uploads/...` 可直连：读不到时保留原 ref，
    // 不要因为 Provider 本地没有这份字节就判整个 Fork 失败。
    if (isDirectRef(ref)) return ref;
    throw new Error(`官方素材读取失败：${bytes.error.code}`);
  }
  const saved = unwrap(
    await p.saveAsset({
      name: ref.split("/").pop() || "starter-asset",
      mime: mimeOf(ref),
      bytes: bytes.data,
    }),
    "副本素材保存",
  );
  return saved.ref;
}

async function copySprites(
  p: StorageProvider,
  characterData: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const sprites = characterData.sprites as Record<string, string> | undefined;
  if (!sprites || typeof sprites !== "object") return characterData;
  const copied: Record<string, string> = {};
  for (const [key, ref] of Object.entries(sprites)) {
    copied[key] = (await copyRef(p, ref)) ?? ref;
  }
  return { ...characterData, sprites: copied };
}

export async function listStarterCharacters(): Promise<Character[]> {
  const p = await starterForkDeps.provider();
  const rows = unwrap(await p.listCharacters({ includePublic: true }), "官方角色清单读取");
  return rows
    .filter((r) => isOfficialCatalog(r.catalogKey, r.authorId))
    .map(storedCharacterToResponse);
}

export async function listStarterItems(): Promise<AssetItemResponse[]> {
  const p = await starterForkDeps.provider();
  const rows = unwrap(await p.listItems({ includePublic: true }), "官方道具清单读取");
  return rows
    .filter((r) => isOfficialCatalog(r.catalogKey, r.authorId))
    .map(storedItemToResponse);
}

export async function listStarterScenes(): Promise<AssetSceneResponse[]> {
  const p = await starterForkDeps.provider();
  const rows = unwrap(await p.listScenes({ includePublic: true }), "官方场景清单读取");
  return rows
    .filter((r) => isOfficialCatalog(r.catalogKey, r.authorId))
    .map(storedSceneToResponse);
}

async function forkCharacter(p: StorageProvider, src: StoredCharacter): Promise<string> {
  if (!isOfficialCatalog(src.catalogKey, src.authorId)) {
    throw new Error("只能 Fork 官方目录条目");
  }
  const saved = await p.saveCharacter({
    ...src,
    id: "",
    name: copyName(src.name),
    characterData: await copySprites(p, src.characterData),
    imagePath: await copyRef(p, src.imagePath),
    isPublic: false,
    authorId: starterForkDeps.author(),
    catalogKey: null,
    catalogVersion: null,
  });
  return unwrap(saved, "角色副本保存").id;
}

async function forkItem(p: StorageProvider, src: StoredAssetItem): Promise<string> {
  if (!isOfficialCatalog(src.catalogKey, src.authorId)) {
    throw new Error("只能 Fork 官方目录条目");
  }
  const saved = await p.saveItem({
    ...src,
    id: "",
    name: copyName(src.name),
    imagePath: await copyRef(p, src.imagePath),
    isPublic: false,
    authorId: starterForkDeps.author(),
    catalogKey: null,
    catalogVersion: null,
  });
  return unwrap(saved, "道具副本保存").id;
}

async function forkScene(p: StorageProvider, src: StoredAssetScene): Promise<string> {
  if (!isOfficialCatalog(src.catalogKey, src.authorId)) {
    throw new Error("只能 Fork 官方目录条目");
  }
  const states = src.states
    ? await Promise.all(
        src.states.map(async (state) => ({
          ...state,
          imagePath: await copyRef(p, state.imagePath),
        })),
      )
    : src.states;
  const saved = await p.saveScene({
    ...src,
    id: "",
    name: copyName(src.name),
    states,
    imagePath: await copyRef(p, src.imagePath),
    isPublic: false,
    authorId: starterForkDeps.author(),
    catalogKey: null,
    catalogVersion: null,
  });
  return unwrap(saved, "场景副本保存").id;
}

/** Fork 官方条目，返回新副本 id；源记录不会被改写 */
export async function forkStarter(kind: StarterKind, id: string): Promise<string> {
  const p = await starterForkDeps.provider();
  if (kind === "character") {
    return forkCharacter(p, unwrap(await p.getCharacter(id), "官方角色读取"));
  }
  if (kind === "item") {
    return forkItem(p, unwrap(await p.getItem(id), "官方道具读取"));
  }
  return forkScene(p, unwrap(await p.getScene(id), "官方场景读取"));
}
