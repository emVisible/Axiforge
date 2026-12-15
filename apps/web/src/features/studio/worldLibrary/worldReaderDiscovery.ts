/**
 * 读者侧可见性与揭示规则。
 *
 * 2026-12-12 起规则本体下沉到 `@axiforge/core`（`worldReaderReveal.ts`）：播放器也要用
 * 「走到哪点亮哪」，而播放器不能反向依赖 studio 的 UI 模块。这里只保留原有导出形状，
 * 读者预览的调用点不必改。
 */
export {
  pinsInActiveLens,
  readerPinsOf,
  readerRoutesOf,
  revealedBy,
  revealPin,
  startPinOf,
} from "@axiforge/core";
