import { useEffect, useRef } from "react";

/**
 * ⌘S / Ctrl+S：把「保存当前视图」这件事绑到一个快捷键上。
 *
 * 为什么放在 hook 而不是各视图里：快捷键不该随视图切换而失效，两份实现迟早会分叉；
 * 为什么用 ref：监听器只装一次，处理器要读**当下**的闭包（当前模式、saving 状态）。
 */
export function useSaveShortcut(handler: () => void) {
  const ref = useRef(handler);
  ref.current = handler;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        ref.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
