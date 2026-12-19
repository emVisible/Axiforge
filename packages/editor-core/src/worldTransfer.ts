import {
  createWorldArtifact,
  normalizeWorldV2,
  parseWorldArtifact,
  serializeWorldArtifact,
  toPublicWorld,
  type WorldArtifact,
  type WorldDocumentV2,
} from "@axiforge/core";
import { err, ok, type StorageError, type StorageResult } from "./storage/types";
import type { AssetInput, StoredAsset } from "./storage/types";
import type { WorldLibrary } from "./storage/worldLibrary";
import { unpackWorldArchive } from "./worldArchive";
import { remapWorldAssetRefs, worldAssetRefs } from "./worldAssets";

export interface WorldImportOptions {
  /** 默认 false：同 id 世界已存在时拒绝，避免导入静默覆盖作者现有正典 */
  readonly overwrite?: boolean;
}

export interface WorldImportResult {
  readonly artifact: WorldArtifact;
  readonly warnings: readonly string[];
}

/** 公开版导出时被剥掉的内容（供界面告诉作者「公开版里少了什么」）。 */
export interface WorldStrippedSummary {
  readonly pins: number;
  readonly routes: number;
  readonly entities: number;
}

export interface WorldExportResult {
  readonly artifact: WorldArtifact;
  /** 只在 `publicOnly` 导出时出现；完整导出不带这一格。 */
  readonly stripped?: WorldStrippedSummary;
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
  options: { readonly publicOnly?: boolean } = {},
): Promise<StorageResult<WorldExportResult>> {
  const loaded = await library.load(worldId);
  if (!loaded.ok) return loaded;
  if (!options.publicOnly) return ok({ artifact: createWorldArtifact(loaded.data) });
  // 公开版：导出这一刻就把 author/secret 的 pin、路线与只挂在它们上的实体剥掉
  const view = toPublicWorld(loaded.data);
  return ok({
    artifact: createWorldArtifact(view.world),
    stripped: {
      pins: view.removedPins,
      routes: view.removedRoutes,
      entities: view.removedEntities,
    },
  });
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

export interface WorldArchiveImportOptions extends WorldImportOptions {
  /** 把包内素材字节写进接收方素材库；带素材的包缺它会被拒绝（不能假装导入成功） */
  readonly saveAsset?: (input: AssetInput) => Promise<StorageResult<StoredAsset>>;
}

export interface WorldArchiveImportResult extends WorldImportResult {
  /** 成功写进接收方素材库的素材数 */
  readonly restoredAssets: number;
  /** 世界文档引用、但包内没有的本地素材数（旧 JSON 包/导出时缺图） */
  readonly missingAssets: number;
}

/**
 * 导入 `.axworld`（zip 容器）或旧 `.axworld.json` 文本。
 *
 * 包内素材先经 `saveAsset` 落进接收方的素材库，再把世界文档里的引用按新 ref 改写；
 * 世界本体仍交给 `importWorldArtifact`（同 id 冲突、覆盖回滚、读回校验全复用同一份）。
 */
export async function importWorldArchive(
  library: WorldLibrary,
  bytes: Uint8Array | string,
  options: WorldArchiveImportOptions = {},
): Promise<StorageResult<WorldArchiveImportResult>> {
  const unpacked = unpackWorldArchive(bytes);
  if (!unpacked.ok) return unpacked;
  const { artifact, assets } = unpacked.data;
  const missingAssets = worldAssetRefs(artifact.world).filter(
    (ref) => !(ref in assets),
  ).length;

  let world = artifact.world;
  let restoredAssets = 0;
  const entries = Object.entries(assets);
  if (entries.length > 0) {
    if (!options.saveAsset) {
      return err({ code: "io", detail: "当前环境无法保存世界包里的素材" });
    }
    const mapping: Record<string, string> = {};
    for (const [ref, raw] of entries) {
      const saved = await options.saveAsset({
        name: ref.split("/").pop() ?? ref,
        mime: "application/octet-stream",
        bytes: raw,
      });
      if (!saved.ok) {
        return err({
          code: "io",
          detail: `世界素材保存失败（${ref}）：${errorDetail(saved.error)}`,
        });
      }
      mapping[ref] = saved.data.ref;
      restoredAssets += 1;
    }
    world = remapWorldAssetRefs(world, mapping);
  }

  const imported = await importWorldArtifact(
    library,
    serializeWorldArtifact({ ...artifact, world }),
    options,
  );
  if (!imported.ok) return imported;
  return ok({ ...imported.data, restoredAssets, missingAssets });
}
