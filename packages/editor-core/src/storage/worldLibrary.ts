import { normalizeWorldV2, type WorldAccess, type WorldCanonStatus, type WorldDocumentV2 } from "@axiforge/core";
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
