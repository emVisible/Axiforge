/**
 * 工作室偏好（全局，不按作品）：自动保存与默认视图。
 *
 * 存 localStorage 的理由很实际：桌面离线态没有后端账号可挂，靠服务端存偏好等于
 * 让这个功能在真正需要它的地方（单机写作）不可用。网页端有账号，但偏好也该跟着
 * 人走而不是跟着机器走——所以这里刻意**不**放服务端，留作后续按 creator_id 同步。
 *
 * 这一层是「纯数据 + 订阅」，不含 React：React 那一半在
 * `features/studio/hooks/useStudioPreferences.ts`。
 */

export type EditorModePreference = "cut" | "writer";

export interface StudioPreferences {
  /** 剧本停笔后自动保存 */
  autosaveEnabled: boolean;
  /** 自动保存等待时间（毫秒），从最后一次键入算起 */
  autosaveDelayMs: number;
  /** 进工程时默认落在哪个视图 */
  defaultEditorMode: EditorModePreference;
}

export const DEFAULT_STUDIO_PREFERENCES: StudioPreferences = {
  autosaveEnabled: true,
  autosaveDelayMs: 5000,
  defaultEditorMode: "cut",
};

/** 自动保存间隔的可选值（毫秒 → 界面文案） */
export const AUTOSAVE_DELAY_OPTIONS: readonly {
  readonly value: number;
  readonly label: string;
}[] = [
  { value: 2000, label: "2 秒" },
  { value: 5000, label: "5 秒" },
  { value: 15000, label: "15 秒" },
  { value: 30000, label: "30 秒" },
];

/** 间隔下限：比这更短会把每次停顿都当成一次保存，磁盘和 toast 都受不了 */
const MIN_AUTOSAVE_DELAY_MS = 1000;

const KEY = "axiforge:studio-preferences";

function clampDelay(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_STUDIO_PREFERENCES.autosaveDelayMs;
  }
  return Math.max(MIN_AUTOSAVE_DELAY_MS, Math.round(value));
}

function readStored(): StudioPreferences {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_STUDIO_PREFERENCES };
    const saved = JSON.parse(raw) as Partial<StudioPreferences>;
    return {
      autosaveEnabled:
        typeof saved.autosaveEnabled === "boolean"
          ? saved.autosaveEnabled
          : DEFAULT_STUDIO_PREFERENCES.autosaveEnabled,
      autosaveDelayMs: clampDelay(saved.autosaveDelayMs),
      defaultEditorMode:
        saved.defaultEditorMode === "writer" ? "writer" : "cut",
    };
  } catch {
    // localStorage 不可用（隐私模式、无痕）或存了坏 JSON：退回默认值，不报错
    return { ...DEFAULT_STUDIO_PREFERENCES };
  }
}

let cache: StudioPreferences | null = null;
const listeners = new Set<() => void>();

/** 当前偏好（带缓存；快照引用稳定，可直接给 useSyncExternalStore） */
export function getStudioPreferences(): StudioPreferences {
  if (!cache) cache = readStored();
  return cache;
}

/** 写入偏好并通知订阅者；返回写入后的最终值 */
export function saveStudioPreferences(
  patch: Partial<StudioPreferences>,
): StudioPreferences {
  const current = getStudioPreferences();
  const rawMode = patch.defaultEditorMode ?? current.defaultEditorMode;
  const next: StudioPreferences = {
    autosaveEnabled: patch.autosaveEnabled ?? current.autosaveEnabled,
    autosaveDelayMs:
      patch.autosaveDelayMs === undefined
        ? current.autosaveDelayMs
        : clampDelay(patch.autosaveDelayMs),
    // 写入口也要校验：坏值若被存进去，只有下一次读才会被纠正，中间那段时间是坏的
    defaultEditorMode: rawMode === "writer" ? "writer" : "cut",
  };
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // 存不进去（配额满 / 隐私模式）：内存里仍然生效，这一轮会话不受影响
  }
  for (const listener of listeners) listener();
  return next;
}

/** 订阅偏好变化（返回取消订阅函数） */
export function subscribeStudioPreferences(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 测试用：清掉内存缓存，让下一次读取回到 localStorage */
export function resetStudioPreferencesCache(): void {
  cache = null;
}
