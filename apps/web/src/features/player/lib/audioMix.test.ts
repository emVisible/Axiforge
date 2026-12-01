import { describe, expect, it } from "vitest";

import { DEFAULT_PLAYER_SETTINGS, layerVolume } from "@/shared/lib/playerSettings";
import { DUCK_AMBIENCE, DUCK_MUSIC, layerGain } from "./audioMix";

const settings = { ...DEFAULT_PLAYER_SETTINGS, bgmVolume: 0.5, ambienceVolume: 0.6 };

describe("音频总线增益", () => {
  it("未 duck 时按总线音量直通", () => {
    expect(layerGain("music", settings, false)).toBeCloseTo(0.5);
    expect(layerGain("ambience", settings, false)).toBeCloseTo(0.6);
  });

  it("语音时音乐让位更多，环境只轻退", () => {
    expect(layerGain("music", settings, true)).toBeCloseTo(0.5 * DUCK_MUSIC);
    expect(layerGain("ambience", settings, true)).toBeCloseTo(0.6 * DUCK_AMBIENCE);
    expect(layerGain("music", settings, true)).toBeLessThan(
      layerGain("ambience", settings, true),
    );
  });

  it("逐层音量缺省为 1，按组/层键覆盖", () => {
    expect(layerVolume(settings, null)).toBe(1);
    expect(layerVolume(settings, "rain-night#/media/audio/layers-rain.mp3")).toBe(1);
    const mixed = {
      ...settings,
      layerVolumes: { "rain-night#/media/audio/layers-rain.mp3": 0.25 },
    };
    expect(layerVolume(mixed, "rain-night#/media/audio/layers-rain.mp3")).toBe(0.25);
  });

  it("增益夹在 0..1，不越界", () => {
    const loud = { ...settings, bgmVolume: 2, ambienceVolume: -1 };
    expect(layerGain("music", loud, false)).toBe(1);
    expect(layerGain("ambience", loud, false)).toBe(0);
  });
});
