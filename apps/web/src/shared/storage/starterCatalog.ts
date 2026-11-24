import type {
  StorageProvider,
  StorageResult,
  StoredAssetItem,
  StoredAssetScene,
  StoredCharacter,
} from "@axiforge/editor-core";
import catalog from "../../../../../content/starter-catalog/manifest.json";

const OFFICIAL_AUTHOR = "axiforge-official";

type CatalogCharacter = (typeof catalog.characters)[number];
type CatalogScene = (typeof catalog.scenes)[number];
type CatalogItem = (typeof catalog.items)[number];

export type StarterCatalogSyncOutcome = {
  synced: number;
  conflicts: string[];
  errors: string[];
};

function isOfficial<T extends { catalogKey?: string | null; authorId: string | null }>(
  record: T,
  key: string,
): boolean {
  return record.catalogKey === key && record.authorId === OFFICIAL_AUTHOR;
}

/**
 * 官方立绘在离线目录里必须落成本地 ref（`/uploads/...` 在桌面不可显示）。
 * `?inline` 让 Vite 把源图打成 data URL，测试与桌面走同一份字节；
 * 动态 import 保证云端的 renderer 不会为首启目录预先加载这份 ~750 KB 资源。
 */
async function loadPortraitBytes(): Promise<Uint8Array> {
  const { default: dataUrl } = await import(
    "../../../public/media/characters/yansha/neutral.png?inline"
  );
  const comma = dataUrl.indexOf(",");
  if (!dataUrl.startsWith("data:") || comma < 0) {
    throw new Error("官方立绘内联资源格式不符");
  }
  const binary = atob(dataUrl.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export async function syncStarterCatalog(
  provider: StorageProvider,
): Promise<StarterCatalogSyncOutcome> {
  const outcome: StarterCatalogSyncOutcome = { synced: 0, conflicts: [], errors: [] };
  const scope = { authorId: OFFICIAL_AUTHOR, includePublic: true };

  // 目录自带直链立绘时不必把内联母版写进本地仓；只有缺 neutral 的旧目录才需要
  const needsInlinePortrait = catalog.characters.some(
    (entry) => !entry.character_data.sprites?.neutral && !entry.image_path,
  );
  let portraitRef: string | null = null;
  if (needsInlinePortrait) {
    try {
      const saved = await provider.saveAsset({
        name: "yansha-neutral.png",
        mime: "image/png",
        bytes: await loadPortraitBytes(),
      });
      if (saved.ok) portraitRef = saved.data.ref;
      else outcome.errors.push(`官方立绘保存失败：${saved.error.code}`);
    } catch (cause) {
      outcome.errors.push(
        `官方立绘不可用：${cause instanceof Error ? cause.message : String(cause)}`,
      );
    }
  }

  const characters = await provider.listCharacters(scope);
  const scenes = await provider.listScenes(scope);
  const items = await provider.listItems(scope);
  if (!characters.ok) outcome.errors.push(`角色清单读取失败：${characters.error.code}`);
  if (!scenes.ok) outcome.errors.push(`场景清单读取失败：${scenes.error.code}`);
  if (!items.ok) outcome.errors.push(`道具清单读取失败：${items.error.code}`);

  const save = async <
    T extends {
      id: string;
      catalogKey?: string | null;
      catalogVersion?: string | null;
      authorId: string | null;
    },
  >(
    key: string,
    current: readonly T[],
    value: T,
    persist: (record: T) => Promise<StorageResult<{ id: string }>>,
  ) => {
    const conflicting = current.find(
      (record) => record.catalogKey === key && !isOfficial(record, key),
    );
    if (conflicting) {
      /*
       * 旧版 `.axsp` 导入会把官方目录身份一起带到个人副本上。这条记录不是官方条目，
       * 却占着官方 key；过去这里直接判冲突，结果是官方内容永远同步不回来。
       * 正确修法不是覆盖用户记录，而是摘掉它错拿的目录身份，再让官方条目落地。
       */
      // 用空串而不是 null：SQLite 的更新语句是 COALESCE(?, catalog_key)，
      // null 会被当成“保持原值”，空串才能真正摘掉目录身份
      const released = await persist({
        ...conflicting,
        catalogKey: "",
        catalogVersion: null,
      });
      if (!released.ok) {
        outcome.errors.push(`${key} 释放旧身份失败：${released.error?.code ?? "unknown"}`);
        return;
      }
    }
    const existing = current.find((record) => isOfficial(record, key));
    const result = await persist({ ...value, id: existing?.id ?? "" } as T);
    if (result.ok) outcome.synced += 1;
    else outcome.errors.push(`${key} 保存失败：${result.error?.code ?? "unknown"}`);
  };

  if (characters.ok) {
    for (const entry of catalog.characters as CatalogCharacter[]) {
      const sprites = { ...entry.character_data.sprites };
      if (!sprites.neutral && portraitRef) sprites.neutral = portraitRef;
      const record: StoredCharacter = {
        id: "",
        name: entry.name,
        characterData: { ...entry.character_data, sprites },
        imagePath: entry.image_path ?? portraitRef,
        isPublic: true,
        authorId: OFFICIAL_AUTHOR,
        catalogKey: entry.key,
        catalogVersion: catalog.version,
      };
      await save(entry.key, characters.data, record, (value) => provider.saveCharacter(value));
    }
  }
  if (scenes.ok) {
    for (const entry of catalog.scenes as CatalogScene[]) {
      const record: StoredAssetScene = {
        id: "",
        name: entry.name,
        description: entry.description,
        location: entry.location,
        atmosphere: entry.atmosphere,
        era: entry.era,
        worldSetting: entry.world_setting,
        rules: entry.rules,
        tags: entry.tags,
        nodeTemplates: entry.node_templates,
        states: entry.states.map((state) => ({
          key: state.key,
          name: state.name,
          imagePath: state.image_path,
          ...(state.description ? { description: state.description } : {}),
        })),
        imagePath: entry.image_path,
        isPublic: true,
        authorId: OFFICIAL_AUTHOR,
        catalogKey: entry.key,
        catalogVersion: catalog.version,
        updatedAt: "",
      };
      await save(entry.key, scenes.data, record, (value) => provider.saveScene(value));
    }
  }
  if (items.ok) {
    for (const entry of catalog.items as CatalogItem[]) {
      const record: StoredAssetItem = {
        id: "",
        name: entry.name,
        description: entry.description,
        category: entry.category,
        rarity: entry.rarity,
        mechanismTags: entry.mechanism_tags,
        effects: entry.effects,
        imagePath: entry.image_path,
        isPublic: true,
        authorId: OFFICIAL_AUTHOR,
        catalogKey: entry.key,
        catalogVersion: catalog.version,
        updatedAt: "",
      };
      await save(entry.key, items.data, record, (value) => provider.saveItem(value));
    }
  }
  return outcome;
}
