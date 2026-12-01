import { normalizeWorldV2, type WorldArtifact, type WorldDocumentV2 } from "@axiforge/core";
import type { ProjectBundle } from "./storage/records";
import type { StorageError } from "./storage/types";
import type { WorldLibrary } from "./storage/worldLibrary";
import {
  migrateProjectWorld,
  type ProjectWorldMigrationOptions,
} from "./worldMigration";

export interface SavedProjectWorldMigration {
  readonly world: WorldDocumentV2 | null;
  readonly artifact: WorldArtifact | null;
  readonly issues: string[];
  readonly saved: boolean;
}

export interface SaveProjectWorldOptions extends ProjectWorldMigrationOptions {
  /** Gate 2 迁移入口传 true：世界写入成功后同时建立项目绑定 */
  readonly bindProject?: boolean;
}

function errorText(error: StorageError): string {
  if (error.code === "not_found") return `未找到 ${error.entity} ${error.id}`;
  if (error.code === "corrupted") return `${error.entity} 数据损坏：${error.detail}`;
  return error.detail;
}

function sameWorld(a: WorldDocumentV2, b: WorldDocumentV2): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

async function restore(
  library: WorldLibrary,
  id: string,
  backup: WorldDocumentV2 | null,
): Promise<string | null> {
  if (backup) {
    const restored = await library.save(backup);
    return restored.ok ? null : errorText(restored.error);
  }
  const removed = await library.remove(id);
  if (removed.ok) return null;
  return removed.error.code === "not_found" ? null : errorText(removed.error);
}

/**
 * 迁移并落库。写入后必须读回同一份归一世界；失败时恢复旧世界或删掉本次新写入。
 * 纯迁移仍由 `migrateProjectWorld` 负责，这里只处理存储边界。
 */
export async function saveMigratedProjectWorld(
  library: WorldLibrary,
  project: ProjectBundle,
  options: SaveProjectWorldOptions = {},
): Promise<SavedProjectWorldMigration> {
  const migrated = migrateProjectWorld(project, options);
  if (!migrated.world || !migrated.artifact) {
    return { ...migrated, saved: false };
  }
  const target = migrated.world;
  const prior = await library.load(target.id);
  let backup: WorldDocumentV2 | null = null;
  if (prior.ok) {
    backup = prior.data;
  } else if (prior.error.code !== "not_found") {
    return {
      ...migrated,
      issues: [...migrated.issues, `读取旧世界失败：${errorText(prior.error)}`],
      saved: false,
    };
  }

  const written = await library.save(target);
  if (!written.ok) {
    const rollbackError = await restore(library, target.id, backup);
    return {
      ...migrated,
      issues: [
        ...migrated.issues,
        `写入世界失败：${errorText(written.error)}${rollbackError ? `；回滚失败：${rollbackError}` : "；已回滚"}`,
      ],
      saved: false,
    };
  }

  const expected = normalizeWorldV2(target).world;
  const verified = await library.load(target.id);
  if (!expected || !verified.ok || !sameWorld(verified.data, expected)) {
    const rollbackError = await restore(library, target.id, backup);
    return {
      ...migrated,
      issues: [
        ...migrated.issues,
        `写入世界后读回不一致${rollbackError ? `；回滚失败：${rollbackError}` : "，已回滚"}`,
      ],
      saved: false,
    };
  }

  if (options.bindProject) {
    const bound = await library.bindProject(target.id, project.meta.id);
    if (!bound.ok) {
      const rollbackError = await restore(library, target.id, backup);
      return {
        ...migrated,
        issues: [
          ...migrated.issues,
          `写入世界后绑定项目失败：${errorText(bound.error)}${rollbackError ? `；回滚失败：${rollbackError}` : "，已回滚世界"}`,
        ],
        saved: false,
      };
    }
  }

  return { ...migrated, saved: true };
}
