import { describe, expect, it, beforeEach, vi } from "vitest";

import {
  DEFAULT_STUDIO_PREFERENCES,
  getStudioPreferences,
  resetStudioPreferencesCache,
  saveStudioPreferences,
  subscribeStudioPreferences,
} from "./studioPreferences";

/**
 * web 档 vitest 跑在 `environment: "node"`（无 localStorage），故自带一份可检查的替身。
 * 替身的行为必须接近真的：setItem 覆盖、getItem 读回、removeItem 清空。
 */
function stubStorage() {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
    clear: () => store.clear(),
  });
  return store;
}

describe("工作室偏好", () => {
  beforeEach(() => {
    stubStorage();
    resetStudioPreferencesCache();
  });

  it("没有存过时用默认值", () => {
    expect(getStudioPreferences()).toEqual(DEFAULT_STUDIO_PREFERENCES);
  });

  it("写入后读回的是新值，并且落进了 localStorage", () => {
    saveStudioPreferences({ autosaveEnabled: false, autosaveDelayMs: 15000 });
    expect(getStudioPreferences().autosaveEnabled).toBe(false);
    expect(getStudioPreferences().autosaveDelayMs).toBe(15000);

    resetStudioPreferencesCache();
    expect(getStudioPreferences().autosaveEnabled).toBe(false);
    expect(getStudioPreferences().autosaveDelayMs).toBe(15000);
  });

  it("只改一格时其余保持原值", () => {
    saveStudioPreferences({ defaultEditorMode: "writer" });
    const next = saveStudioPreferences({ autosaveDelayMs: 2000 });
    expect(next.defaultEditorMode).toBe("writer");
    expect(next.autosaveDelayMs).toBe(2000);
    expect(next.autosaveEnabled).toBe(DEFAULT_STUDIO_PREFERENCES.autosaveEnabled);
  });

  it("坏值被夹回合法范围，不把 NaN 存进去", () => {
    const next = saveStudioPreferences({
      autosaveDelayMs: Number.NaN,
      defaultEditorMode: "bogus" as never,
    });
    expect(next.autosaveDelayMs).toBe(DEFAULT_STUDIO_PREFERENCES.autosaveDelayMs);
    expect(next.defaultEditorMode).toBe("cut");

    const tiny = saveStudioPreferences({ autosaveDelayMs: 10 });
    expect(tiny.autosaveDelayMs).toBeGreaterThanOrEqual(1000);
  });

  it("存了坏 JSON 时退回默认值而不是抛错", () => {
    localStorage.setItem("axiforge:studio-preferences", "{not-json");
    resetStudioPreferencesCache();
    expect(getStudioPreferences()).toEqual(DEFAULT_STUDIO_PREFERENCES);
  });

  it("改动会通知订阅者", () => {
    let hits = 0;
    const off = subscribeStudioPreferences(() => {
      hits += 1;
    });
    saveStudioPreferences({ autosaveEnabled: false });
    saveStudioPreferences({ autosaveDelayMs: 30000 });
    off();
    saveStudioPreferences({ autosaveDelayMs: 2000 });
    expect(hits).toBe(2);
  });
});
