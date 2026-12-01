import type { WorldDocumentV2 } from "./worldV2";
import { normalizeWorldV2 } from "./worldV2Normalize";
import { validateWorldV2 } from "./worldV2Validate";

export const WORLD_FORMAT = "axiforge-world";
export const WORLD_PACKAGE_VERSION = 1 as const;

export interface WorldArtifact {
  readonly format: typeof WORLD_FORMAT;
  readonly version: typeof WORLD_PACKAGE_VERSION;
  readonly exportedAt?: string;
  readonly world: WorldDocumentV2;
}

export interface WorldArtifactParseResult {
  readonly artifact: WorldArtifact | null;
  readonly issues: string[];
}

export function createWorldArtifact(
  world: WorldDocumentV2,
  exportedAt?: string,
): WorldArtifact {
  return {
    format: WORLD_FORMAT,
    version: WORLD_PACKAGE_VERSION,
    ...(exportedAt ? { exportedAt } : {}),
    world,
  };
}

export function serializeWorldArtifact(artifact: WorldArtifact): string {
  return JSON.stringify(artifact, null, 2);
}

export function parseWorldArtifact(text: string): WorldArtifactParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (cause) {
    return { artifact: null, issues: [`JSON 解析失败：${String(cause)}`] };
  }
  if (!raw || typeof raw !== "object") {
    return { artifact: null, issues: ["世界包不是对象"] };
  }
  const value = raw as Partial<WorldArtifact>;
  if (value.format !== WORLD_FORMAT) {
    return { artifact: null, issues: ["format 不是 axiforge-world"] };
  }
  if (value.version !== WORLD_PACKAGE_VERSION) {
    return { artifact: null, issues: [`不支持的世界包版本：${String(value.version)}`] };
  }
  const normalized = normalizeWorldV2(value.world);
  if (!normalized.world) {
    return { artifact: null, issues: normalized.issues.length ? normalized.issues : ["缺 world"] };
  }
  const errors = validateWorldV2(normalized.world).filter(
    (issue) => issue.level === "error",
  );
  const issues = [...normalized.issues, ...errors.map((issue) => issue.message)];
  if (errors.length > 0) return { artifact: null, issues };
  return {
    artifact: {
      format: WORLD_FORMAT,
      version: WORLD_PACKAGE_VERSION,
      ...(typeof value.exportedAt === "string" ? { exportedAt: value.exportedAt } : {}),
      world: normalized.world,
    },
    issues,
  };
}
