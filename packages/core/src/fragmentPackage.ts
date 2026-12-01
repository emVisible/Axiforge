import {
  validateFragmentManifest,
  type FragmentManifest,
} from "./fragment";
import type { StoryPackage } from "./ir";

export const FRAGMENT_FORMAT = "axiforge-fragment";
export const FRAGMENT_VERSION = 1 as const;

export interface FragmentArtifact {
  readonly format: typeof FRAGMENT_FORMAT;
  readonly version: typeof FRAGMENT_VERSION;
  readonly manifest: FragmentManifest;
  readonly story: StoryPackage;
}

export interface FragmentInspection {
  readonly bytes: number;
  readonly budgetBytes: number | null;
  readonly overBudget: boolean;
  readonly missingAssets: readonly string[];
  readonly issues: readonly string[];
}

function utf8ByteLength(text: string): number {
  let bytes = 0;
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    bytes += code <= 0x7f ? 1 : code <= 0x7ff ? 2 : code <= 0xffff ? 3 : 4;
  }
  return bytes;
}

export function createFragmentArtifact(
  manifest: FragmentManifest,
  story: StoryPackage,
): FragmentArtifact {
  return {
    format: FRAGMENT_FORMAT,
    version: FRAGMENT_VERSION,
    manifest,
    story,
  };
}

export function serializeFragmentArtifact(artifact: FragmentArtifact): string {
  return JSON.stringify(artifact);
}

export function inspectFragmentArtifact(
  artifact: FragmentArtifact,
  options: { knownAssets?: ReadonlySet<string> } = {},
): FragmentInspection {
  const bytes = utf8ByteLength(serializeFragmentArtifact(artifact));
  const budgetBytes = artifact.manifest.budget?.bytes ?? null;
  const overBudget = budgetBytes !== null && bytes > budgetBytes;
  const missingAssets = options.knownAssets
    ? (artifact.manifest.assets ?? []).filter((asset) => !options.knownAssets?.has(asset))
    : [];
  const issues = validateFragmentManifest(artifact.manifest, artifact.story);
  if (overBudget) issues.push(`包体 ${bytes} 字节超过预算 ${budgetBytes}`);
  if (missingAssets.length) issues.push(`缺失资产：${missingAssets.join("、")}`);
  return { bytes, budgetBytes, overBudget, missingAssets, issues };
}

export function parseFragmentArtifact(text: string): {
  artifact: FragmentArtifact | null;
  issues: string[];
} {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (cause) {
    return { artifact: null, issues: [`JSON 解析失败：${String(cause)}`] };
  }
  if (!raw || typeof raw !== "object") {
    return { artifact: null, issues: ["分片产物不是对象"] };
  }
  const value = raw as Partial<FragmentArtifact>;
  if (value.format !== FRAGMENT_FORMAT) {
    return { artifact: null, issues: ["format 不是 axiforge-fragment"] };
  }
  if (value.version !== FRAGMENT_VERSION) {
    return { artifact: null, issues: [`不支持的版本：${String(value.version)}`] };
  }
  if (!value.manifest || typeof value.manifest !== "object") {
    return { artifact: null, issues: ["缺 manifest"] };
  }
  if (!value.story || typeof value.story !== "object") {
    return { artifact: null, issues: ["缺 story"] };
  }
  const issues = validateFragmentManifest(value.manifest, value.story as StoryPackage);
  if (issues.length) return { artifact: null, issues };
  return {
    artifact: {
      format: FRAGMENT_FORMAT,
      version: FRAGMENT_VERSION,
      manifest: value.manifest,
      story: value.story as StoryPackage,
    },
    issues: [],
  };
}
