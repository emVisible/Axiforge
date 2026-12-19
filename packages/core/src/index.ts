/**
 * @axiforge/core — Narrative IR + 运行时引擎（桥1/桥2/桥3 的语义内核）
 *
 * 单一真相源：IR 类型、条件/效果语义、renderer-agnostic 叙事引擎。
 * 被 Lite Player 与未来任意渲染器复用（ADR-008 / ADR-009 / ADR-010）。
 */

export * from "./ir";
export * from "./itemSounds";
export * from "./relationMeta";
export * from "./world";
export * from "./map";
export * from "./fragment";
export * from "./fragmentPackage";
export * from "./manuscript";
export * from "./worldV2";
export * from "./worldV2Normalize";
export * from "./worldV2Validate";
export * from "./worldV2Migrate";
export * from "./worldV2Package";
export * from "./worldV2Public";
export * from "./worldSearch";
export * from "./worldReaderState";
export * from "./worldReaderReveal";
export * from "./conditions";
export * from "./engine";
export * from "./compiler";
