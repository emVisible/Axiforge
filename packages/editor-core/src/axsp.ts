/**
 * .axsp 工程容器 v2（ADR-024 决策 4；ADR-026 记容器格式变更）。
 *
 * 形态：zip = `manifest.json` + `project.json` + `characters.json` + `assets/<ref>`。
 * v0/v1 是纯 JSON 信封，只装工程束——两个致命缺口：素材只有引用清单没有字节，
 * 角色只有 `characterRefId` 没有数据本体，换台机器导入即丢图丢人物。v2 把
 * 「演员表 + 素材字节」一起装进去，工程包才真的可分发。
 *
 * zip 内路径直接等于 ref（`assets/<摘要>.<ext>`），故不需要额外的映射表；
 * 摘要即文件名，导入端天然幂等。v1 文本信封保留只读解析（历史包仍可打开）。
 */

import { unzipSync, zipSync } from "fflate";
import type { ProjectBundle, StoredCharacter } from "./storage/types";
import { err, ok, type StorageResult } from "./storage/types";
import { classifyAssetRef } from "./storage/assets";
import {
  normalizeManuscript,
  normalizeWorldDocument,
  parseWorldArtifact,
  serializeWorldArtifact,
  type WorldArtifact,
} from "@axiforge/core";

export const AXSP_FORMAT = "axsp";
export const AXSP_VERSION = 2;
const AXSP_V1_VERSION = 1;

const MANIFEST_ENTRY = "manifest.json";
const PROJECT_ENTRY = "project.json";
const CHARACTERS_ENTRY = "characters.json";
/**
 * 世界快照（ADR-032 §2 第 4 条）：`.axsp` 携带**导出时刻**的世界 JSON，读者不会因为
 * 作者后来改图而看到半截状态。可选条目——没有绑定世界的工程没有这一项，旧包也照样能读。
 * 读者发现状态**不进这里**：它是读层，不是作品内容。
 */
const WORLD_ENTRY = "world.json";

export interface AxspManifest {
  readonly format: typeof AXSP_FORMAT;
  readonly version: typeof AXSP_VERSION;
  /** 工程标题（容器外可读） */
  readonly name: string;
  /** ISO 导出时间 */
  readonly exportedAt: string;
  /** 包内素材清单（zip 路径 = ref） */
  readonly assets: readonly string[];
  /** 包内角色清单（character id） */
  readonly characters: readonly string[];
  /** 包内世界快照的 id；没有世界快照时缺席 */
  readonly world?: string;
}

export interface AxspBundle {
  readonly manifest: AxspManifest;
  readonly project: ProjectBundle;
  readonly characters: readonly StoredCharacter[];
  readonly assets: Readonly<Record<string, Uint8Array>>;
  /** 导出时刻的世界快照；旧包/未绑定世界的包没有这一项 */
  readonly world?: WorldArtifact;
}

export interface AxspInput {
  readonly project: ProjectBundle;
  readonly characters?: readonly StoredCharacter[];
  readonly assets?: Readonly<Record<string, Uint8Array>>;
  readonly world?: WorldArtifact;
}

const JSON_ENCODE = (text: string): Uint8Array => {
  const bytes = new TextEncoder().encode(text);
  return bytes;
};

const JSON_DECODE = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);

/** 打包 .axsp v2（zip 字节；序列化失败=io） */
export function packAxsp(input: AxspInput): StorageResult<Uint8Array> {
  const project = input.project;
  if (!project?.meta?.id) {
    return err({ code: "io", detail: "工程束缺 meta.id，拒绝打包" });
  }
  const characters = input.characters ?? [];
  const assets = input.assets ?? {};
  const refs = Object.keys(assets).filter(
    (ref) => classifyAssetRef(ref) === "local",
  );
  const manifest: AxspManifest = {
    format: AXSP_FORMAT,
    version: AXSP_VERSION,
    name: project.meta.title,
    exportedAt: new Date().toISOString(),
    assets: refs,
    characters: characters.map((c) => c.id),
    ...(input.world ? { world: input.world.world.id } : {}),
  };
  try {
    const entries: Record<string, Uint8Array> = {
      [MANIFEST_ENTRY]: JSON_ENCODE(JSON.stringify(manifest, null, 2)),
      [PROJECT_ENTRY]: JSON_ENCODE(JSON.stringify(project, null, 2)),
      [CHARACTERS_ENTRY]: JSON_ENCODE(JSON.stringify(characters, null, 2)),
    };
    if (input.world) {
      entries[WORLD_ENTRY] = JSON_ENCODE(serializeWorldArtifact(input.world));
    }
    for (const ref of refs) entries[ref] = assets[ref]!;
    return ok(zipSync(entries, { level: 6 }));
  } catch (cause) {
    return err({ code: "io", detail: "容器序列化失败", cause });
  }
}

/** 解析 .axsp（zip=v2；JSON 文本=v1 只读；结构不符=corrupted，绝不静默兜底） */
export function unpackAxsp(bytes: Uint8Array | string): StorageResult<AxspBundle> {
  if (typeof bytes === "string") return unpackAxspV1(bytes);
  if (bytes.byteLength < 4) {
    return err({ code: "corrupted", entity: "axsp", detail: "包体过短" });
  }
  const isZip =
    bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  if (!isZip) return unpackAxspV1(JSON_DECODE(bytes));
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes);
  } catch (cause) {
    return err({ code: "corrupted", entity: "axsp", detail: "zip 解包失败", cause });
  }
  const manifest = readJson<AxspManifest>(entries, MANIFEST_ENTRY);
  if (!manifest.ok) return manifest;
  if (manifest.data.format !== AXSP_FORMAT) {
    return err({ code: "corrupted", entity: "axsp", detail: "manifest.format 不符" });
  }
  if (manifest.data.version !== AXSP_VERSION) {
    return err({
      code: "corrupted",
      entity: "axsp",
      detail: `不支持的容器版本: ${String(manifest.data.version)}`,
    });
  }
  const project = readJson<ProjectBundle>(entries, PROJECT_ENTRY);
  if (!project.ok) return project;
  // 形状校验必须**在使用之前**：解出来的 JSON 是外部输入，而 `readJson` 只保证「能 parse」。
  // 2026-10-01 复审补的：原实现直接 `project.data.meta?.id` 与 `for (… of manifest.data.assets)`，
  // 于是结构不合的包（`assets` 缺席/null/数字、`project.json` 是 null）抛 `TypeError` 穿越内核边界
  // ——而 `storage/types.ts` 的头一条设计裁决就是「禁止异常穿越内核边界」，
  // 本模块开头也写着「结构不符=corrupted，绝不静默兜底」。实测 6 个畸形形状里 4 个抛异常。
  // 顺带修掉一个误导：`assets` 是字符串时 `for…of` 会**逐字符迭代**，
  // 于是报「清单缺素材 a」（字符串的第一个字符）而不是「清单结构不对」。
  if (!project.data || typeof project.data !== "object") {
    return err({ code: "corrupted", entity: "axsp", detail: "project 束不是对象" });
  }
  if (!project.data.meta?.id) {
    return err({ code: "corrupted", entity: "axsp", detail: "project 束缺 meta.id" });
  }
  const characters = readJson<StoredCharacter[]>(entries, CHARACTERS_ENTRY);
  if (!characters.ok) return characters;
  if (!Array.isArray(characters.data)) {
    return err({ code: "corrupted", entity: "axsp", detail: "characters 不是数组" });
  }
  if (!Array.isArray(manifest.data.assets)) {
    return err({ code: "corrupted", entity: "axsp", detail: "manifest.assets 不是数组" });
  }
  const assets: Record<string, Uint8Array> = {};
  for (const ref of manifest.data.assets) {
    const raw = entries[ref];
    if (!raw) {
      return err({ code: "corrupted", entity: "axsp", detail: `清单缺素材 ${ref}` });
    }
    assets[ref] = raw;
  }
  const normalized = normalizeBundle(project.data);
  if (!normalized.ok) return normalized;
  /*
   * 世界快照：**存在就必须合法**。包内声明的世界读不出来，说明这个包不完整——
   * 与「清单缺素材」同一档，不能装作没看见把工程导进去（作者会以为地图跟着走了）。
   */
  let world: WorldArtifact | undefined;
  const worldEntry = entries[WORLD_ENTRY];
  if (worldEntry) {
    const parsed = parseWorldArtifact(JSON_DECODE(worldEntry));
    if (!parsed.artifact) {
      return err({
        code: "corrupted",
        entity: "axsp",
        detail: `世界快照损坏：${parsed.issues.join("；")}`,
      });
    }
    world = parsed.artifact;
  }
  return ok({
    manifest: manifest.data,
    project: normalized.data,
    characters: characters.data,
    assets,
    ...(world ? { world } : {}),
  });
}

/** v1 纯 JSON 信封只读解析（归一化为 v2 束形态：无角色、无内嵌素材） */
export function unpackAxspV1(text: string): StorageResult<AxspBundle> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (cause) {
    return err({ code: "corrupted", entity: "axsp", detail: "非合法 JSON 或 zip", cause });
  }
  if (typeof raw !== "object" || raw === null) {
    return err({ code: "corrupted", entity: "axsp", detail: "根不是对象" });
  }
  const obj = raw as { manifest?: AxspManifestV1; project?: ProjectBundle };
  const manifest = obj.manifest;
  if (!manifest || manifest.format !== AXSP_FORMAT) {
    return err({ code: "corrupted", entity: "axsp", detail: "manifest.format 缺失或不符" });
  }
  if (manifest.version !== AXSP_V1_VERSION) {
    return err({
      code: "corrupted",
      entity: "axsp",
      detail: `不支持的容器版本: ${String(manifest.version)}`,
    });
  }
  if (!obj.project || typeof obj.project !== "object" || !obj.project.meta?.id) {
    return err({ code: "corrupted", entity: "axsp", detail: "project 束缺失或无 meta.id" });
  }
  // v1 出口同样走 `normalizeBundle`：它同样是"外部 JSON"，同样要把缺键与形状错分开
  const normalized = normalizeBundle(obj.project);
  if (!normalized.ok) return normalized;
  return ok({
    manifest: {
      format: AXSP_FORMAT,
      version: AXSP_VERSION,
      name: manifest.name ?? obj.project.meta.title,
      exportedAt: manifest.exportedAt ?? "",
      assets: manifest.assets ?? [],
      characters: [],
    },
    project: normalized.data,
    characters: [],
    assets: {},
  });
}

interface AxspManifestV1 {
  readonly format: string;
  readonly version: number;
  readonly name?: string;
  readonly exportedAt?: string;
  readonly assets?: readonly string[];
}

export {
  remapCharacterIds,
  remapInstructionAssets,
  remapManuscriptSceneRefs,
  remapNodeIds,
  remapWorldSceneRefs,
} from "./axspRemap";

function readJson<T>(
  entries: Record<string, Uint8Array>,
  name: string,
): StorageResult<T> {
  const raw = entries[name];
  if (!raw) return err({ code: "corrupted", entity: "axsp", detail: `缺 ${name}` });
  try {
    return ok(JSON.parse(JSON_DECODE(raw)) as T);
  } catch (cause) {
    return err({ code: "corrupted", entity: "axsp", detail: `${name} 非法 JSON`, cause });
  }
}

/**
 * 包内工程束是外部 JSON，键的有无取决于导出它的那一版代码。
 * S13-2c 之前的容器没有 `assetRefs`——**缺键**是旧版本而不是坏输入，按「包内没有引用」补齐，
 * 且只在这一处补：让每个调用方各自 `?? []` 早晚会有一个漏掉，漏掉的那处直接抛异常。
 *
 * **2026-10-01 复审把「缺键」与「键存在但类型错」分开**：原实现是
 * `Array.isArray(project.assetRefs) ? project : { ...project, assetRefs: [] }`，
 * 于是 `assetRefs` 是对象 / `null` / 字符串时**一律被归一成 `[]` 并返回 `ok:true`**，
 * 与合法的旧版本缺键**不可区分**（实测四种形状读回来都是 `[]`）。
 * 代价不是"看起来干净"：这个字段**有消费者**——`axspImport.ts` 逐条 `addAssetRef`，
 * 所以归一等于**道具引用静默消失且零信号**。
 * 现在只把**真的缺键**当旧版本；键在而形状不对一律 `corrupted`。
 *
 * **与 `manifest.characters` 那条的区别要写清楚**（同一天审出来的两条，结论相反）：
 * 那条**没有任何消费者**，在它上面加拒绝只会让书写松散的外部包导不进来 ⇒ 不改；
 * 这条有消费者、且「缺键」与「形状错」本来就分得开 ⇒ 改。
 * **判据是「字段有没有消费者」，不是「看起来严不严」。**
 */
function normalizeBundle(project: ProjectBundle): StorageResult<ProjectBundle> {
  if (project.assetRefs === undefined) return ok({ ...project, assetRefs: [] });
  if (!Array.isArray(project.assetRefs)) {
    return err({
      code: "corrupted",
      entity: "axsp",
      detail: "project.assetRefs 存在但不是数组（键缺失才是旧版本；键在而形状错是坏输入）",
    });
  }
  const normalized = { ...project };
  if (project.world !== undefined) {
    normalized.world = normalizeWorldDocument(project.world).document;
  }
  if (project.manuscript !== undefined) {
    normalized.manuscript = normalizeManuscript(project.manuscript).document;
  }
  return ok(normalized);
}

/**
 * 收集工程束引用的素材路径：节点指令里的 bg/bgm/se、`meta.coverImage`，
 * 以及角色立绘（`imagePath` + `character_data.sprites` 全值）。
 *
 * **2026-10-01 复审补上 `meta.coverImage`**：它此前完全不在这个函数里，
 * 于是封面图那条 ref 被序列化进 `project.json`、导入时又被原样写回
 * （`axspImport.ts` 的 `metaPatch.coverImage`），但**字节从来没进过包**——
 * 导出侧压根没对它调过 `readAsset`。收件机上 `resolveAssetUrl` 找不到文件 ⇒ 封面空白，
 * 而 `ok: true` 走完全程，零诊断。这与本模块已有的那条不变量正好是镜像：
 * 已声明的素材必须真在包里，而这一条是**ref 已声明、字节没跟**。
 * 分母：随包三份 `.axsp` 的封面都是空，所以今天没有作品因此坏掉。
 */
export function collectAssetRefs(
  project: ProjectBundle,
  characters: readonly StoredCharacter[] = [],
): string[] {
  const refs = new Set<string>();
  const addLocal = (value: unknown) => {
    if (typeof value === "string" && classifyAssetRef(value) === "local") refs.add(value);
  };
  addLocal(project.meta?.coverImage);
  for (const page of project.world?.pages ?? []) addLocal(page.image);
  for (const place of project.world?.places ?? []) {
    addLocal(place.icon);
    addLocal(place.ambience);
    addLocal(place.bgm);
  }
  for (const node of project.nodes) {
    const nd = node.narrativeData as Record<string, unknown> | null;
    if (!nd) continue;
    for (const inst of (nd.script as { op?: string }[]) || []) {
      if (inst?.op === "bg" && typeof (inst as { image?: unknown }).image === "string") {
        refs.add((inst as { image: string }).image);
      }
      if (inst?.op === "bgm" && typeof (inst as { track?: unknown }).track === "string") {
        refs.add((inst as { track: string }).track);
      }
      if (inst?.op === "ambience" && typeof (inst as { track?: unknown }).track === "string") {
        refs.add((inst as { track: string }).track);
      }
      if (inst?.op === "se" && typeof (inst as { sound?: unknown }).sound === "string") {
        refs.add((inst as { sound: string }).sound);
      }
      if (inst?.op === "voice" && typeof (inst as { sound?: unknown }).sound === "string") {
        refs.add((inst as { sound: string }).sound);
      }
    }
  }
  for (const c of characters) {
    if (classifyAssetRef(c.imagePath) === "local") refs.add(c.imagePath!);
    const sprites = (c.characterData as { sprites?: unknown } | undefined)?.sprites;
    if (sprites && typeof sprites === "object") {
      for (const url of Object.values(sprites as Record<string, unknown>)) {
        if (typeof url === "string" && classifyAssetRef(url) === "local") refs.add(url);
      }
    }
  }
  return [...refs];
}
