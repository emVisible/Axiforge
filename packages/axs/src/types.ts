import type { Condition, Effect, Instruction } from "@axiforge/core";

/** 单个 Beat（桥段）的 AXS AST 节点 */
export interface AxsBeat {
  id: string;
  title: string;
  /** 标题行号（1-based） */
  line: number;
  stage?: string | null;
  key?: string | null;
  /** 章节归属（`[chapter: 名]`）；只用于组织，不参与运行 */
  chapter?: string | null;
  isEnding?: boolean;
  endingLabel?: string | null;
  trigger?: Condition | null;
  script: Instruction[];
  /** 每条指令对应的 AXS 源行号（1-based），与 script 平行 */
  lineMap?: number[];
  effects?: Effect[];
  /** `-> 目标标题` 显式跳转（标题文本，解析边时映射为 id） */
  jumps?: string[];
  /** 未知指令等原样保留行（round-trip 透传） */
  passthrough?: string[];
}

/** Beat 之间的有向边 */
export interface AxsEdge {
  from: string;
  to: string;
  label?: string | null;
}

export type AxsDiagnosticSeverity = "error" | "warning" | "info";

export interface AxsDiagnostic {
  line: number;
  message: string;
  severity: AxsDiagnosticSeverity;
}

/** AXS 文档根 */
export interface AxsDocument {
  beats: AxsBeat[];
  edges: AxsEdge[];
  diagnostics: AxsDiagnostic[];
}

export interface EverydayAsset {
  /** 规范背景引用（目录 id 或路径） */
  ref: string;
  layer?: "back" | "mid" | "front" | "cg";
}

/** 写作面简写 → 规范 AXS 的解析上下文（由宿主注入，axs 包不依赖素材目录） */
export interface EverydayContext {
  bg?: Record<string, EverydayAsset>;
  bgm?: Record<string, string>;
  ambience?: Record<string, string>;
  /** 中文表情名 → 规范 key（平静 → calm） */
  expressions?: Record<string, string>;
}

export interface ParseOptions {
  /** 显示名 → characterRefId */
  roles?: Record<string, string>;
  /** `/背景` 等日常写法的解析表 */
  everyday?: EverydayContext;
}
