import {
  createWorldArtifact,
  normalizeWorldV2,
  parseWorldArtifact,
  type WorldArtifact,
  type WorldDocumentV2,
} from "@axiforge/core";
import { err, ok, type StorageError, type StorageResult } from "./storage/types";
import type { WorldLibrary } from "./storage/worldLibrary";

export interface WorldImportOptions {
  /** 默认 false：同 id 世界已存在时拒绝，避免导入静默覆盖作者现有正典 */
  readonly overwrite?: boolean;
}

export interface WorldImportResult {
  readonly artifact: WorldArtifact;
  readonly warnings: readonly string[];
}

function errorDetail(error: StorageError): string {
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
  const result = backup
    ? await library.save(backup)
    : await library.remove(id);
  if (result.ok) return null;
  if (!backup && result.error.code === "not_found") return null;
  return errorDetail(result.error);
}

/** 从世界库导出可独立分发的 `axiforge-world` JSON 包。 */
export async function exportWorldArtifact(
  library: WorldLibrary,
  worldId: string,
): Promise<StorageResult<WorldArtifact>> {
  const loaded = await library.load(worldId);
  if (!loaded.ok) return loaded;
  return ok(createWorldArtifact(loaded.data));
}

/**
 * 导入世界包。先解析并校验，再写入；写入后必须读回同一份世界。
 * 覆盖已有世界时先保留旧版本，失败就恢复；回滚失败如实报告。
 */
export async function importWorldArtifact(
  library: WorldLibrary,
  text: string,
  options: WorldImportOptions = {},
): Promise<StorageResult<WorldImportResult>> {
  const parsed = parseWorldArtifact(text);
  if (!parsed.artifact) {
    return err({
      code: "corrupted",
      entity: "world",
      detail: parsed.issues[0] ?? "世界包无法解析",
    });
  }
  const artifact = parsed.artifact;
  const id = artifact.world.id;
  const prior = await library.load(id);
  let backup: WorldDocumentV2 | null = null;
  if (prior.ok) {
    if (!options.overwrite) {
      return err({
        code: "io",
        detail: `世界「${id}」已存在；确认覆盖后再导入`,
      });
    }
    backup = prior.data;
  } else if (prior.error.code !== "not_found") {
    return err(prior.error);
  }

  const saved = await library.save(artifact.world);
  if (!saved.ok) {
    const rollbackError = await restore(library, id, backup);
    return err({
      code: "io",
      detail: `导入世界失败：${errorDetail(saved.error)}${rollbackError ? `；回滚失败：${rollbackError}` : "；已回滚"}`,
    });
  }

  const expected = normalizeWorldV2(artifact.world).world;
  const verified = await library.load(id);
  if (!expected || !verified.ok || !sameWorld(verified.data, expected)) {
    const rollbackError = await restore(library, id, backup);
    return err({
      code: "io",
      detail: `导入世界后读回不一致${rollbackError ? `；回滚失败：${rollbackError}` : "，已回滚"}`,
    });
  }

  return ok({ artifact, warnings: parsed.issues });
}
