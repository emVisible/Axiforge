/**
 * `.axworld` 独立世界包容器（zip）：`manifest.json` + `world.json` + `assets/<ref>`。
 *
 * 为什么要有它：`axiforge-world` JSON 信封只装世界文档，地图底图/图层图/图标
 * 只有引用没有字节——换台机器导入就是一张空画布（见 PLAN-official-world 的已知缺口）。
 * 容器把素材字节与世界文档装在一起，zip 内路径直接等于 ref，导入端按清单核对。
 *
 * 兼容：旧 `.axworld.json` 纯 JSON 信封（以及只有文本的调用方）仍可读，
 * 走 `unpackWorldArchive` 的非 zip 分支；新导出一律是 zip。
 */
import { unzipSync, zipSync } from "fflate";
import {
  parseWorldArtifact,
  serializeWorldArtifact,
  type WorldArtifact,
} from "@axiforge/core";
import { classifyAssetRef } from "./storage/assets";
import { err, ok, type StorageResult } from "./storage/types";

export const AXWORLD_FORMAT = "axworld";
export const AXWORLD_VERSION = 1 as const;

const MANIFEST_ENTRY = "manifest.json";
const WORLD_ENTRY = "world.json";

export interface AxworldManifest {
  readonly format: typeof AXWORLD_FORMAT;
  readonly version: typeof AXWORLD_VERSION;
  /** 世界 id（容器外可读） */
  readonly world: string;
  readonly title: string;
  readonly exportedAt: string;
  /** 包内素材清单（zip 路径 = ref） */
  readonly assets: readonly string[];
}

export interface AxworldArchive {
  readonly manifest: AxworldManifest;
  readonly artifact: WorldArtifact;
  readonly assets: Readonly<Record<string, Uint8Array>>;
}

export interface PackAxworldInput {
  readonly artifact: WorldArtifact;
  readonly assets?: Readonly<Record<string, Uint8Array>>;
  readonly exportedAt?: string;
}

const ENCODE = (text: string): Uint8Array => new TextEncoder().encode(text);
const DECODE = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);

/** 打包 `.axworld`（zip 字节；只收本地素材 ref，序列化失败 = io） */
export function packAxworld(input: PackAxworldInput): StorageResult<Uint8Array> {
  const world = input.artifact?.world;
  if (!world?.id) {
    return err({ code: "io", detail: "世界包缺 world.id，拒绝打包" });
  }
  const assets = input.assets ?? {};
  const refs = Object.keys(assets).filter((ref) => classifyAssetRef(ref) === "local");
  const manifest: AxworldManifest = {
    format: AXWORLD_FORMAT,
    version: AXWORLD_VERSION,
    world: world.id,
    title: world.title,
    exportedAt: input.exportedAt ?? new Date().toISOString(),
    assets: refs,
  };
  try {
    const entries: Record<string, Uint8Array> = {
      [MANIFEST_ENTRY]: ENCODE(JSON.stringify(manifest, null, 2)),
      [WORLD_ENTRY]: ENCODE(serializeWorldArtifact(input.artifact)),
    };
    for (const ref of refs) entries[ref] = assets[ref]!;
    return ok(zipSync(entries, { level: 6 }));
  } catch (cause) {
    return err({ code: "io", detail: "世界包序列化失败", cause });
  }
}

function unpackLegacyJson(text: string): StorageResult<AxworldArchive> {
  const parsed = parseWorldArtifact(text);
  if (!parsed.artifact) {
    return err({
      code: "corrupted",
      entity: "world",
      detail: parsed.issues[0] ?? "世界包无法解析",
    });
  }
  const world = parsed.artifact.world;
  return ok({
    manifest: {
      format: AXWORLD_FORMAT,
      version: AXWORLD_VERSION,
      world: world.id,
      title: world.title,
      exportedAt: parsed.artifact.exportedAt ?? "",
      assets: [],
    },
    artifact: parsed.artifact,
    assets: {},
  });
}

/** 解析 `.axworld`（zip）；非 zip 字节/文本走旧 JSON 信封；结构不符 = corrupted，不静默兜底 */
export function unpackWorldArchive(bytes: Uint8Array | string): StorageResult<AxworldArchive> {
  if (typeof bytes === "string") return unpackLegacyJson(bytes);
  if (bytes.byteLength < 4) {
    return err({ code: "corrupted", entity: "world", detail: "世界包过短" });
  }
  const isZip =
    bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  if (!isZip) return unpackLegacyJson(DECODE(bytes));

  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes);
  } catch (cause) {
    return err({ code: "corrupted", entity: "world", detail: "zip 解包失败", cause });
  }

  const manifestBytes = entries[MANIFEST_ENTRY];
  if (!manifestBytes) {
    return err({ code: "corrupted", entity: "world", detail: "包内缺 manifest.json" });
  }
  let rawManifest: unknown;
  try {
    rawManifest = JSON.parse(DECODE(manifestBytes));
  } catch (cause) {
    return err({ code: "corrupted", entity: "world", detail: "manifest.json 不是合法 JSON", cause });
  }
  if (!rawManifest || typeof rawManifest !== "object") {
    return err({ code: "corrupted", entity: "world", detail: "manifest 不是对象" });
  }
  const manifest = rawManifest as Partial<AxworldManifest>;
  if (manifest.format !== AXWORLD_FORMAT) {
    return err({ code: "corrupted", entity: "world", detail: "manifest.format 不符" });
  }
  if (manifest.version !== AXWORLD_VERSION) {
    return err({
      code: "corrupted",
      entity: "world",
      detail: `不支持的容器版本: ${String(manifest.version)}`,
    });
  }
  if (!Array.isArray(manifest.assets)) {
    return err({ code: "corrupted", entity: "world", detail: "manifest.assets 不是数组" });
  }

  const worldBytes = entries[WORLD_ENTRY];
  if (!worldBytes) {
    return err({ code: "corrupted", entity: "world", detail: "包内缺 world.json" });
  }
  const parsed = parseWorldArtifact(DECODE(worldBytes));
  if (!parsed.artifact) {
    return err({
      code: "corrupted",
      entity: "world",
      detail: `世界数据损坏：${parsed.issues.join("；")}`,
    });
  }

  const assets: Record<string, Uint8Array> = {};
  for (const ref of manifest.assets) {
    if (typeof ref !== "string" || classifyAssetRef(ref) !== "local") {
      return err({
        code: "corrupted",
        entity: "world",
        detail: `清单含不合法素材路径：${String(ref)}`,
      });
    }
    const raw = entries[ref];
    if (!raw) {
      return err({ code: "corrupted", entity: "world", detail: `清单缺素材 ${ref}` });
    }
    assets[ref] = raw;
  }

  return ok({
    manifest: {
      format: AXWORLD_FORMAT,
      version: AXWORLD_VERSION,
      world: typeof manifest.world === "string" ? manifest.world : parsed.artifact.world.id,
      title: typeof manifest.title === "string" ? manifest.title : parsed.artifact.world.title,
      exportedAt: typeof manifest.exportedAt === "string" ? manifest.exportedAt : "",
      assets: [...manifest.assets],
    },
    artifact: parsed.artifact,
    assets,
  });
}
