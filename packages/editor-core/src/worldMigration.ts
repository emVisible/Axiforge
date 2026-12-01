import {
  createWorldArtifact,
  migrateWorldV1,
  validateWorldV2,
  type WorldArtifact,
  type WorldDocumentV2,
  type WorldStoryRefV2,
} from "@axiforge/core";
import type { ProjectBundle } from "./storage/records";

export interface ProjectWorldMigrationOptions {
  readonly worldId?: string;
  readonly title?: string;
  readonly includeProjectAsStory?: boolean;
}

export interface ProjectWorldMigrationResult {
  readonly world: WorldDocumentV2 | null;
  readonly artifact: WorldArtifact | null;
  readonly issues: string[];
}

/**
 * 项目级 world.json → V21 顶层世界包。
 * 不写存储、不改项目；只做迁移与开放导出，调用方决定何时落库/提示。
 */
export function migrateProjectWorld(
  project: ProjectBundle,
  options: ProjectWorldMigrationOptions = {},
): ProjectWorldMigrationResult {
  if (!project.world) {
    return { world: null, artifact: null, issues: [] };
  }
  const stories: WorldStoryRefV2[] =
    options.includeProjectAsStory === false
      ? []
      : [{ projectId: project.meta.id, title: project.meta.title }];
  const migrated = migrateWorldV1(project.world, {
    worldId: options.worldId ?? `world:${project.meta.id}`,
    title: options.title ?? project.meta.title,
    stories,
  });
  const errors = validateWorldV2(migrated.world, {
    sceneIds: new Set(project.scenes.map((scene) => scene.id)),
    characterRefs: new Set(project.roles.map((role) => role.characterRefId)),
    itemIds: new Set(project.assetRefs.map((ref) => ref.assetId)),
  }).filter((issue) => issue.level === "error");
  const issues = [
    ...migrated.issues,
    ...errors.map((issue) => issue.message),
  ];
  return {
    world: migrated.world,
    artifact:
      migrated.issues.length === 0 && errors.length === 0
        ? createWorldArtifact(migrated.world)
        : null,
    issues,
  };
}
