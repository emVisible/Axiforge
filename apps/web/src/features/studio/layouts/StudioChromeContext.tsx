import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type StudioChromeContextValue = {
  sidebarRail: boolean;
  setSidebarRail: (v: boolean) => void;
  toggleSidebarRail: () => void;
};

const StudioChromeContext = createContext<StudioChromeContextValue | null>(null);

export function StudioChromeProvider({ children }: { children: ReactNode }) {
  /**
   * 沉浸工作区（工程编辑页）默认收成图标栏：那里每一寸横向空间都该让给画面与时间轴。
   * 非沉浸页不用这个值（`StudioSidebar` 只在沉浸态读它），所以改默认值不影响列表页。
   */
  const [sidebarRail, setSidebarRail] = useState(true);
  const toggleSidebarRail = useCallback(
    () => setSidebarRail((v) => !v),
    [],
  );
  const value = useMemo(
    () => ({ sidebarRail, setSidebarRail, toggleSidebarRail }),
    [sidebarRail, toggleSidebarRail],
  );
  return (
    <StudioChromeContext.Provider value={value}>
      {children}
    </StudioChromeContext.Provider>
  );
}

export function useStudioChrome() {
  const ctx = useContext(StudioChromeContext);
  if (!ctx) {
    throw new Error("useStudioChrome must be used within StudioChromeProvider");
  }
  return ctx;
}
