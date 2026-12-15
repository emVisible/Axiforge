/**
 * Provider 工厂——按运行环境选择存储实现（ADR-024：云能力缺席时创作流可用）。
 *
 * - 桌面（Tauri webview）：SQLite（本地 DB 文件，断网全功能）
 * - 浏览器：HTTP（既有 FastAPI 后端）
 * 云同步/协作服务后期以装饰器形态叠加，不改变本工厂签名。
 */
import { collectAssetRefs, packAxsp } from "@axiforge/editor-core";
import type { ProjectBundle, StoredCharacter } from "@axiforge/editor-core";
import { createWorldArtifact, type WorldArtifact } from "@axiforge/core";
import {
  SqliteStorageProvider,
  MemoryStorageProvider,
  type ProjectMeta,
  type StorageResult,
  type StorageProvider,
} from "@axiforge/editor-core";
import type { Character, CharacterData } from "@/shared/types/character";
import { HttpStorageProvider } from "./httpStorageProvider";
import { isTauriEnvironment, TauriSqlBackend } from "./tauriSqlBackend";
import { TauriAssetStore } from "./tauriAssetStore";
import { setLocalAssetRoot } from "./assetContext";
import { seedDesktopIfEmpty, type SeedOutcome } from "./desktopSeed";
import { syncStarterCatalog, type StarterCatalogSyncOutcome } from "./starterCatalog";
import { getCreatorId } from "@/shared/lib/creatorId";
import { importProjectFromAxsp } from "./axspImport";
import { seedOfficialWorld } from "./officialWorlds";

// 外提到 axspImport.ts（G1 行数预算）；调用方的 import 路径保持不变
export { importProjectFromAxsp };
import type {
  ProjectEdgeResponse,
  ProjectNodeResponse,
  ProjectResponse,
  ProjectRoleResponse,
  ProjectAssetRefResponse,
  ProjectSceneResponse,
} from "@/shared/types/project";

const NOW = () => new Date().toISOString();

/** 存储态工程束 → 传输态 ProjectResponse（编辑器消费形态，字段对齐后端响应） */
export function bundleToResponse(b: ProjectBundle): ProjectResponse {
  const nodes: ProjectNodeResponse[] = b.nodes.map((n) => ({
    id: n.id,
    scene_id: null,
    stage_id: n.stageId,
    editor_data: n.editorData as ProjectNodeResponse["editor_data"],
    narrative_data: n.narrativeData as ProjectNodeResponse["narrative_data"],
    sort_order: n.sortOrder,
    created_at: NOW(),
    updated_at: b.meta.updatedAt,
  }));
  const scenes: ProjectSceneResponse[] = b.scenes.map((sc) => ({
    id: sc.id,
    project_id: b.meta.id,
    source: (sc.source ?? "inline") as ProjectSceneResponse["source"],
    scene_ref_id: sc.sceneRefId ?? null,
    title: sc.title,
    description: sc.description ?? "",
    parent_scene_id: null,
    location: sc.location ?? null,
    atmosphere: sc.atmosphere ?? null,
    sort_order: sc.sortOrder ?? 0,
    nodes: [],
    created_at: NOW(),
    updated_at: b.meta.updatedAt,
  }));
  const edges: ProjectEdgeResponse[] = b.edges.map((e) => ({
    id: e.id,
    project_id: b.meta.id,
    source_node_id: e.source,
    target_node_id: e.target,
    source_port: "output",
    label: e.label,
    condition: null,
    created_at: NOW(),
  }));
  const roles: ProjectRoleResponse[] = b.roles.map((r) => ({
    id: r.id,
    project_id: b.meta.id,
    character_ref_id: r.characterRefId,
    locked_version: null,
    importance: 0,
    role_description: null,
    created_at: NOW(),
  }));
  /**
   * 投影成传输态给页面用。`created_at` 本地没存到行级（引用表只有插入时刻的粗粒度），
   * 给的是 NOW()——消费方（道具列表、ref_count 角标）都不读它，读到的时间不该被当历史。
   */
  const assetRefs: ProjectAssetRefResponse[] = b.assetRefs.map((r) => ({
    id: r.id,
    project_id: r.projectId,
    asset_type: r.assetType,
    asset_id: r.assetId,
    locked_version: null,
    created_at: NOW(),
  }));
  return {
    id: b.meta.id,
    title: b.meta.title,
    description: b.meta.description,
    cover_image: b.meta.coverImage,
    mechanism: b.meta.mechanism,
    style_reference: null,
    theme_tags: [...b.meta.themeTags],
    genre: b.meta.genre,
    world_setting: b.meta.worldSetting,
    rules: b.meta.rules,
    play_meta: {
      ...(b.relations ? { relations: b.relations } : {}),
      ...(b.world ? { world: b.world } : {}),
      ...(b.manuscript ? { manuscript: b.manuscript } : {}),
    },
    is_public: b.meta.isPublic,
    is_meta: b.meta.isMeta,
    view_count: 0,
    author_id: "",
    scenes,
    roles,
    asset_refs: assetRefs,
    edges,
    nodes,
    axs_source: b.axsSource ?? undefined,
    created_at: NOW(),
    updated_at: b.meta.updatedAt,
  };
}



/** 桌面空库首启播种：整进程一次，并发取 Provider 也只灌一遍；结果可观测 */
let seedOnce: Promise<SeedOutcome> | null = null;
let seedOutcome: SeedOutcome | null = null;
let catalogSyncOutcome: StarterCatalogSyncOutcome | null = null;

export function getSeedOutcome(): SeedOutcome | null {
  return seedOutcome;
}

export function getCatalogSyncOutcome(): StarterCatalogSyncOutcome | null {
  return catalogSyncOutcome;
}

/**
 * 工厂这次走了哪一支。桌面态的云端回落是整场重构最忌讳的失效形状——它不报错，只是"存到别处去了"，
 * 所以支名必须是**程序可读的事实**，而不是要人下断点才知道的秘密。
 */
export type StorageProviderBranch = "memory" | "shell" | "cloud";
let lastProviderBranch: StorageProviderBranch | null = null;

export function getStorageProviderBranch(): StorageProviderBranch | null {
  return lastProviderBranch;
}

/** DEV 的 `?storage=memory` 宿主：Tauri marker 只用于选 Provider，文件框仍走浏览器分支才可测。 */
export function isMemoryPreview(): boolean {
  return import.meta.env.DEV
    && typeof window !== "undefined"
    && (window as unknown as Record<string, string>).__AXIFORGE_PROVIDER_BRANCH__ === "memory";
}

function markStorageProviderBranch(branch: StorageProviderBranch) {
  lastProviderBranch = branch;
  // DEV 才挂给页面：e2e 的红消息要能直接说出"这一页其实没挂上本地库"，生产产物里不留这个句柄
  if (import.meta.env.DEV && typeof window !== "undefined") {
    (window as unknown as Record<string, string>).__AXIFORGE_PROVIDER_BRANCH__ = branch;
  }
}

export async function createStorageProvider(): Promise<StorageProvider> {
  /*
   * S13-5 的测试宿主：`?storage=memory` 在浏览器里挂一个内存本地库。
   * 为什么需要它：E14/E15 注入的 `__TAURI_INTERNALS__` 只骗得过 `isTauriEnvironment()`、
   * 骗不过 Rust 连接，所以「桌面点击路径」（新建/删除剧本）结构上无法被 e2e 断言——
   * 有了一条真能读写的路径，才谈得上测它。
   * 只在 DEV 生效：`import.meta.env.DEV` 在生产构建里被静态替换成 `false`，整段成为死代码，
   * 发布产物里连这个查询参数的字面量都不留（构建后可 grep dist 验证，见 REFACTOR 的 S13-5 条）。
   */
  if (
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get("storage") === "memory"
  ) {
    markStorageProviderBranch("memory");
    setLocalAssetRoot(null);
    const provider = new MemoryStorageProvider();
    if (new URLSearchParams(window.location.search).get("official") === "1" && provider.worldLibrary) {
      await seedOfficialWorld(provider.worldLibrary);
    }
    return provider;
  }
  if (isTauriEnvironment()) {
    markStorageProviderBranch("shell");
    const assets = await TauriAssetStore.create();
    setLocalAssetRoot(assets.rootDir);
    const provider = new SqliteStorageProvider(
      new TauriSqlBackend(),
      assets,
      getCreatorId(),
    );
    await provider.init();
    catalogSyncOutcome = await syncStarterCatalog(provider);
    if (provider.worldLibrary) await seedOfficialWorld(provider.worldLibrary);
    if (!seedOnce) seedOnce = seedDesktopIfEmpty(provider, importProjectFromAxsp);
    seedOutcome = await seedOnce;
    return provider;
  }
  markStorageProviderBranch("cloud");
  setLocalAssetRoot(null);
  return new HttpStorageProvider(getCreatorId());
}

/** 记忆化 Provider：hooks 每次查询都要取，重建 SQLite 连接没有意义 */
let providerPromise: Promise<StorageProvider> | null = null;

export function getStorageProvider(): Promise<StorageProvider> {
  if (!providerPromise) providerPromise = createStorageProvider();
  return providerPromise;
}

/**
 * 工程元信息 → 传输态 ProjectResponse（桌面离线列表用）。
 *
 * v0.8 起描述/封面/机制/题材/标签/元作标记都是本地库的真实列（宪章 Phase 7），
 * 因此这里逐字段透传，不再填假值。仍然缺席的是：浏览计数、场景与角色计数、
 * fork 血统与图结构——这些在卡片上本就不显示，留空是如实而非遮掩。
 */
export function projectMetaToResponse(m: ProjectMeta, authorId: string): ProjectResponse {
  return {
    id: m.id,
    title: m.title,
    description: m.description,
    cover_image: m.coverImage,
    mechanism: m.mechanism,
    style_reference: null,
    theme_tags: [...m.themeTags],
    genre: m.genre,
    world_setting: m.worldSetting,
    rules: m.rules,
    is_public: m.isPublic,
    is_meta: m.isMeta,
    view_count: 0,
    author_id: authorId,
    scenes: [],
    roles: [],
    asset_refs: [],
    edges: [],
    created_at: m.updatedAt,
    updated_at: m.updatedAt,
  };
}

/**
 * 存储态角色 → 传输态 Character，让同一批角色组件在桌面离线态复用。
 * 本地尚无标签域 / Fork 血统 / 浏览计数 / 时间戳列，此处给的是**真实的空值**而非猜测值；
 * 消费方（角色列表·详情·选角目录）实测不读这四个字段，读到的 tags 为空即标签搜索无结果。
 */
export function storedCharacterToResponse(c: StoredCharacter): Character {
  return {
    id: c.id,
    name: c.name,
    author_id: c.authorId ?? "",
    character_data: c.characterData as unknown as CharacterData,
    is_public: c.isPublic,
    tags: [],
    image_path: c.imagePath ?? undefined,
    fork_from: null,
    created_at: "",
    updated_at: "",
    catalog_key: c.catalogKey ?? null,
    catalog_version: c.catalogVersion ?? null,
    view_count: 0,
  };
}

// ============================================================
// .axsp 导出 / 导入（容器 v2：工程束 + 演员表 + 素材字节）
// ============================================================

/**
 * 导出：工程束 + 其演员表 + 表内引用的素材字节 → .axsp zip。
 * 素材读不到时跳过而不中断导出（清单只记实际入包者，包体自洽）；
 * 角色取不到（已删）同理跳过，导入端会看到引用缺席。
 */
export async function exportProjectAsAxsp(
  provider: StorageProvider,
  projectId: string,
  /**
   * 可选的世界快照（ADR-032 §2 第 4 条：`.axsp` 带走**导出时刻**的世界）。
   * 组装留在这里而不是内部查库：调用方才知道「世界读失败时要不要提示」。
   */
  options?: {
    readonly world?: WorldArtifact;
    /**
     * 世界快照自己引用的素材（底图 / 图层图 / pin 图标）。
     * 它们不属于工程的 `collectAssetRefs`，不额外塞进来就会出现「JSON 跟着走了、图没走」
     * ——导入到另一台机器看到的世界是一张没有底图的空画布。
     */
    readonly extraAssets?: Readonly<Record<string, Uint8Array>>;
  },
): Promise<StorageResult<Uint8Array>> {
  const bundle = await provider.loadProject(projectId);
  if (!bundle.ok) return bundle;

  const characters: StoredCharacter[] = [];
  for (const role of bundle.data.roles) {
    const got = await provider.getCharacter(role.characterRefId);
    if (got.ok) characters.push(got.data);
  }
  const assets: Record<string, Uint8Array> = {
    ...options?.extraAssets,
  };
  for (const ref of collectAssetRefs(bundle.data, characters)) {
    const read = await provider.readAsset(ref);
    if (read.ok) assets[ref] = read.data;
  }
  return packAxsp({
    project: bundle.data,
    characters,
    assets,
    ...(options?.world ? { world: options.world } : {}),
  });
}

/**
 * 组装项目当前绑定的世界快照。没有世界库（HTTP 后端）或项目未绑定 → `null`。
 *
 * 读失败与「未绑定」分开返回：前者要提示作者「这次导出没带上世界」，后者是正常状态。
 */
export async function loadBoundWorldSnapshot(
  provider: StorageProvider,
  projectId: string,
): Promise<{ ok: true; world: WorldArtifact | null } | { ok: false; detail: string }> {
  const library = provider.worldLibrary;
  if (!library) return { ok: true, world: null };
  const binding = await library.bindingForProject(projectId);
  if (!binding.ok) {
    if (binding.error.code === "not_found") return { ok: true, world: null };
    return { ok: false, detail: `读绑定失败：${binding.error.code}` };
  }
  const world = await library.load(binding.data.worldId);
  if (!world.ok) return { ok: false, detail: `读世界失败：${world.error.code}` };
  return { ok: true, world: createWorldArtifact(world.data) };
}

/** 平台二进制保存：桌面 dialog+fs；浏览器 blob 下载 */
export async function saveBinaryFile(
  defaultName: string,
  bytes: Uint8Array,
  mime = "application/zip",
): Promise<boolean> {
  if (isTauriEnvironment() && !isMemoryPreview()) {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const fs = await import("@tauri-apps/plugin-fs");
    const path = await save({ defaultPath: defaultName });
    if (!path) return false;
    await fs.writeFile(path, bytes);
    return true;
  }
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy as unknown as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = defaultName;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}

/** 平台二进制读取：桌面 dialog+fs；浏览器 file input（返回 null=用户取消） */
export async function openBinaryFile(accept: string): Promise<Uint8Array | null> {
  if (isTauriEnvironment() && !isMemoryPreview()) {
    const { open } = await import("@tauri-apps/plugin-dialog");
    const fs = await import("@tauri-apps/plugin-fs");
    const path = await open({
      multiple: false,
      filters: [{ name: "Axiforge 工程", extensions: ["axsp"] }],
    });
    if (typeof path !== "string") return null;
    return await fs.readFile(path);
  }
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      file.arrayBuffer().then(
        (buf) => resolve(new Uint8Array(buf)),
        () => resolve(null),
      );
    };
    input.click();
  });
}
