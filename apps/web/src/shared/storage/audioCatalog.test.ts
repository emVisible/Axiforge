import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  AUDIO_AMBIENCE,
  AUDIO_GROUPS,
  AUDIO_ONE_SHOTS,
  ambienceTrack,
  audioLayerKey,
} from "./audioCatalog";

const PUBLIC = join(import.meta.dirname, "../../../public");

describe("官方音频目录", () => {
  it("每个组合与音效都指向随包音频，文件存在且非空", () => {
    for (const item of [...AUDIO_GROUPS, ...AUDIO_AMBIENCE, ...AUDIO_ONE_SHOTS]) {
      expect(item.src.startsWith("/media/audio/")).toBe(true);
      const file = join(PUBLIC, item.src);
      expect(existsSync(file), `${item.name} 缺文件`).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(1000);
      expect(readFileSync(file).subarray(0, 3).toString("latin1")).toBe("ID3");
    }
  });

  it("组合是真正的多层：每层有文件、音量与说明；音效不伪装成组合", () => {
    expect(AUDIO_GROUPS.length).toBeGreaterThanOrEqual(4);
    for (const group of AUDIO_GROUPS) {
      expect(group.layers.length).toBeGreaterThanOrEqual(2);
      expect(group.durationSec).toBeGreaterThan(0);
      for (const layer of group.layers) {
        expect(layer.volume).toBeGreaterThan(0);
        expect(layer.label).toBeTruthy();
        expect(existsSync(join(PUBLIC, layer.src)), `${group.name}/${layer.label} 缺文件`).toBe(true);
      }
    }
    expect(AUDIO_ONE_SHOTS.every((shot) => Boolean(shot.description))).toBe(true);
    for (const amb of AUDIO_AMBIENCE) {
      expect(ambienceTrack(amb)).toBe(`audio-amb:${amb.id}`);
      expect(existsSync(join(PUBLIC, amb.src)), `${amb.name} 缺文件`).toBe(true);
    }
  });

  it("逐层音量键稳定且唯一", () => {
    const keys = AUDIO_GROUPS.flatMap((group) =>
      group.layers.map((layer) => audioLayerKey(group, layer)),
    );
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.every((key) => key.includes("#/media/audio/"))).toBe(true);
  });

  it("每个组合同时喂音乐与环境总线；雨夜·轻钢琴有独立钢琴层", () => {
    for (const group of AUDIO_GROUPS) {
      const buses = new Set(group.layers.map((layer) => layer.bus));
      expect(buses.has("music"), `${group.name} 缺音乐层`).toBe(true);
      expect(buses.has("ambience"), `${group.name} 缺环境层`).toBe(true);
      for (const layer of group.layers) {
        expect(["music", "ambience"]).toContain(layer.bus);
      }
    }
    const piano = AUDIO_GROUPS.find((group) => group.id === "rain-piano");
    expect(piano).toBeTruthy();
    expect(piano?.layers.some((layer) => layer.src.endsWith("layers-piano.mp3"))).toBe(true);
    expect(piano?.layers.some((layer) => layer.bus === "ambience")).toBe(true);
  });
});
