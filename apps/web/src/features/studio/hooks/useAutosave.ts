import { useEffect, useRef } from "react";

export interface AutosaveOptions {
  /** 偏好里「自动保存」是否打开 */
  enabled: boolean;
  /** 从最后一次键入算起等多久（毫秒） */
  delayMs: number;
  /** 有未保存改动 */
  dirty: boolean;
  /** 只在剧本视图里生效（画布视图有自己的保存语义） */
  active: boolean;
  /** 正在保存时不重复触发 */
  saving: boolean;
  /** 每次键入都会变：用来把计时器推回去 */
  revision: string;
  onSave: () => void;
}

/**
 * 停笔后自动保存。
 *
 * 三条规矩：
 * 1. **计时器从最后一次键入算起**（`revision` 进依赖）。不这么做的话，连打一段话
 *    会在中途就存一次，存的是半截。
 * 2. **保存期间不再触发**（`saving` 进依赖）。否则会排起一串保存。
 * 3. **回调走 ref**。`onSave` 每次渲染都是新函数，若进依赖会让计时器永远重置，
 *    自动保存就成了永不发生的事。
 */
export function useAutosave({
  enabled,
  delayMs,
  dirty,
  active,
  saving,
  revision,
  onSave,
}: AutosaveOptions): void {
  const handler = useRef(onSave);
  handler.current = onSave;

  useEffect(() => {
    if (!enabled || !active || !dirty || saving) return;
    const wait = Math.max(1000, delayMs);
    const timer = setTimeout(() => handler.current(), wait);
    return () => clearTimeout(timer);
  }, [enabled, delayMs, dirty, active, saving, revision]);
}
