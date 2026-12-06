import { normalizeWorldReaderState, normalizeWorldV2, type WorldAccess, type WorldCanonStatus, type WorldDocumentV2, type WorldReaderState } from "@axiforge/core";
import { err, ok, type StorageResult } from "./types";

/**
 * 顶层世界库（World v2）。
 *
 * 与 `StorageProvider.saveWorld(projectId, world)` 的区别：后者是 V16/V17 的
 * 项目内 world.json，只在迁移期读取；这里是世界容器的真实归属，世界可以先于
 * 任何剧本存在，也可以被多个项目引用。
 *
 * 当前只有本地实现（Memory / SQLite）。HTTP 后端尚无世界接口，所以
 * `StorageProvider.worldLibrary` 缺席——缺席表示能力不存在，不表示空世界库。
 */
export const OFFICIAL_WORLD_PREFIX = "world:official/";

export function isOfficialWorldId(id: string): boolean {
  return id.startsWith(OFFICIAL_WORLD_PREFIX);
}

export interface WorldSaveOptions {
  /** 仅官方 seed 使用；普通保存不得覆盖官方世界 */
  readonly allowOfficial?: boolean;
}

export interface WorldSummary {
  readonly id: string;
  readonly title: string;
  readonly logline: string;
  readonly access: WorldAccess;
  readonly canonStatus: WorldCanonStatus;
  readonly entityCount: number;
  readonly mapCount: number;
  readonly storyCount: number;
  readonly updatedAt: string;
}

export type WorldBindingMode = "live" | "snapshot";

/** 项目 ↔ 世界的绑定记录；一个项目最多一条，世界可被多个项目绑定。 */
export interface WorldBinding {
  readonly worldId: string;
  readonly projectId: string;
  readonly mode: WorldBindingMode;
  readonly boundAt: string;
  readonly updatedAt: string;
}

export interface WorldLibrary {
  list(): Promise<StorageResult<WorldSummary[]>>;
  load(id: string): Promise<StorageResult<WorldDocumentV2>>;
  /** 归一化后 upsert；拒绝会让数据悄悄变少的坏文档，而不是替调用方吞掉 */
  save(world: WorldDocumentV2, options?: WorldSaveOptions): Promise<StorageResult<WorldSummary>>;
  /** 官方世界只读；需要编辑请先 Fork 出个人副本 */
  remove(id: string): Promise<StorageResult<void>>;

  /** 世界被哪些项目绑定；世界不存在时返回空清单 */
  listBindings(worldId: string): Promise<StorageResult<WorldBinding[]>>;
  /** 项目当前绑定的世界；未绑定=not_found */
  bindingForProject(projectId: string): Promise<StorageResult<WorldBinding>>;
  /** 绑定默认 live；项目已绑定时改为新世界，重复绑定不产生第二条记录 */
  bindProject(worldId: string, projectId: string): Promise<StorageResult<WorldBinding>>;
  /** 解绑；未绑定=not_found，不静默吞掉 */
  unbindProject(projectId: string): Promise<StorageResult<void>>;

  /**
   * 读者发现状态（读层）。刻意不进世界文档：世界会被导出成世界包、也可能公开，
   * 而「这个读者已经发现哪些地点」是运行时状态，公开端要按各自的读者状态过滤。
   * 从未记录 = not_found；官方世界同样可写——只读保护的是作者数据，不是读者进度。
   */
  loadReaderState(worldId: string): Promise<StorageResult<WorldReaderState>>;
  /** 世界不存在 = not_found；不写孤儿行 */
  saveReaderState(state: WorldReaderState): Promise<StorageResult<WorldReaderState>>;
  /** 从未记录 = not_found，不静默吞掉 */
  clearReaderState(worldId: string): Promise<StorageResult<void>>;
}

export function worldSummaryOf(world: WorldDocumentV2, updatedAt: string): WorldSummary {
  return {
    id: world.id,
    title: world.title,
    logline: world.logline,
    access: world.access,
    canonStatus: world.canon.status,
    entityCount: world.entities.length,
    mapCount: world.maps.length,
    storyCount: world.stories.length,
    updatedAt,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

/**
 * 存储边界的世界解码。store 与 load 共用一副口径：
 * 缺 id、错版本、归一化会丢条目的文档一律 corrupted，不把坏数据写成“成功”。
 */
export function worldForStorage(
  raw: unknown,
  expectedId?: string,
): StorageResult<WorldDocumentV2> {
  if (!isRecord(raw)) {
    return err({ code: "corrupted", entity: "world", detail: "世界不是对象" });
  }
  const rawId = typeof raw.id === "string" ? raw.id.trim() : "";
  if (!rawId) {
    return err({ code: "corrupted", entity: "world", id: "", detail: "世界 id 为空" });
  }
  const { world, issues } = normalizeWorldV2(raw);
  if (!world) {
    return err({
      code: "corrupted",
      entity: "world",
      id: rawId,
      detail: issues[0] ?? "世界无法归一化为 version 2",
    });
  }
  if (issues.length > 0) {
    return err({
      code: "corrupted",
      entity: "world",
      id: world.id,
      detail: `世界数据部分无效，拒绝静默丢弃：${issues[0]}`,
    });
  }
  if (expectedId !== undefined && world.id !== expectedId) {
    return err({
      code: "corrupted",
      entity: "world",
      id: expectedId,
      detail: `世界文档 id「${world.id}」与存储行 id「${expectedId}」不一致`,
    });
  }
  return ok(world);
}

/**
 * 读层的存储边界：身份不符判坏（不许把甲世界的进度挂到乙世界）；
 * 过期/脏的 pin id 归一化时丢掉——读者进度可以丢，但不能让读者预览打不开。
 */
export function readerStateForStorage(
  raw: unknown,
  worldId: string,
): StorageResult<WorldReaderState> {
  const state = normalizeWorldReaderState(raw, worldId);
  if (!state) {
    return err({
      code: "corrupted",
      entity: "world-reader-state",
      id: worldId,
      detail: "读者发现记录损坏或不属于这个世界",
    });
  }
  return ok(state);
}

/** 写入侧要在边界安全取 id：调用方传进 null 时，读属性会抛穿 StorageResult。 */
export function readerStateWorldIdOf(raw: unknown): string {
  return isRecord(raw) && typeof raw.worldId === "string" ? raw.worldId : "";
}
