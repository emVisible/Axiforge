import { useCallback, useEffect, useRef, type RefObject } from "react";
import type { ItemRef, StoryView } from "@axiforge/core";

import { getImageUrl } from "@/shared/lib/imageUrl";
import { layerVolume, type PlayerSettings } from "@/shared/lib/playerSettings";
import {
  audioLayerKey,
  resolveAudioGroup,
  type AudioBus,
} from "@/shared/storage/audioCatalog";
import { layerGain } from "../lib/audioMix";
import { extractItemSounds, extractOneShots } from "../lib/stage";

const FADE_MS = 450;
const DUCK_FALLBACK_MS = 12_000;

function fadeTo(
  audio: HTMLAudioElement,
  target: number,
  done?: () => void,
): void {
  const from = audio.volume;
  const steps = Math.max(1, Math.round(FADE_MS / 40));
  let i = 0;
  const timer = setInterval(() => {
    i += 1;
    audio.volume = Math.max(0, Math.min(1, from + ((target - from) * i) / steps));
    if (i >= steps) {
      clearInterval(timer);
      done?.();
    }
  }, 40);
}

interface BgmLayer {
  audio: HTMLAudioElement;
  base: number;
  bus: AudioBus;
  /** 组合层覆盖键；自定义单曲为 null */
  key: string | null;
}

/**
 * 播放器音频：BGM 单主轨或“官方音频组”的多层循环；SE / 语音一次性。
 * 每层按音乐/环境总线取音量；语音播放时音乐降到 35%、环境退到 70%，
 * 语音结束或超时后恢复。
 */
export function usePlayerAudio(
  settingsRef: RefObject<PlayerSettings>,
  settings: PlayerSettings,
) {
  const layersRef = useRef<BgmLayer[]>([]);
  const bgmTrackRef = useRef<string | null>(null);
  const ambienceRef = useRef<{ audio: HTMLAudioElement; base: number } | null>(null);
  const ambienceKeyRef = useRef("");
  const voiceRef = useRef<HTMLAudioElement | null>(null);
  const duckedRef = useRef(false);
  const duckTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const applyVolumes = useCallback(() => {
    for (const layer of layersRef.current) {
      layer.audio.volume =
        layer.base *
        layerVolume(settingsRef.current, layer.key) *
        layerGain(layer.bus, settingsRef.current, duckedRef.current);
    }
    const ambience = ambienceRef.current;
    if (ambience) {
      ambience.audio.volume =
        ambience.base * layerGain("ambience", settingsRef.current, duckedRef.current);
    }
  }, [settingsRef]);

  const setDucked = useCallback(
    (ducked: boolean) => {
      duckedRef.current = ducked;
      applyVolumes();
      if (duckTimerRef.current) clearTimeout(duckTimerRef.current);
      if (ducked) {
        duckTimerRef.current = setTimeout(() => {
          duckedRef.current = false;
          applyVolumes();
        }, DUCK_FALLBACK_MS);
      }
    },
    [applyVolumes],
  );

  const playOneShot = useCallback(
    (url: string, volume?: number) => {
      const src = getImageUrl(url);
      if (!src) return;
      try {
        const audio = new Audio(src);
        audio.volume = volume ?? settingsRef.current.seVolume;
        void audio.play().catch(() => {});
      } catch {
        /* 资产缺失时静默 */
      }
    },
    [settingsRef],
  );

  const playVoice = useCallback(
    (url: string) => {
      const src = getImageUrl(url);
      if (!src) return;
      voiceRef.current?.pause();
      try {
        const audio = new Audio(src);
        audio.volume = settingsRef.current.voiceVolume;
        audio.onended = () => setDucked(false);
        setDucked(true);
        void audio.play().catch(() => setDucked(false));
        voiceRef.current = audio;
      } catch {
        setDucked(false);
      }
    },
    [settingsRef, setDucked],
  );

  const syncBgm = useCallback(
    (track: string | null) => {
      if (track === bgmTrackRef.current) return;
      bgmTrackRef.current = track;

      const previous = layersRef.current;
      layersRef.current = [];
      for (const layer of previous) {
        fadeTo(layer.audio, 0, () => layer.audio.pause());
      }

      const group = resolveAudioGroup(track);
      const specs: { src: string; base: number; bus: AudioBus; key: string | null }[] = group
        ? group.layers.map((layer) => ({
            src: layer.src,
            base: layer.volume,
            bus: layer.bus,
            key: audioLayerKey(group, layer),
          }))
        : track
          ? [{ src: track, base: 1, bus: "music", key: null }]
          : [];

      for (const spec of specs) {
        const src = getImageUrl(spec.src);
        if (!src) continue;
        try {
          const audio = new Audio(src);
          audio.loop = true;
          audio.volume = 0;
          void audio.play().catch(() => {});
          fadeTo(
            audio,
            spec.base *
              layerVolume(settingsRef.current, spec.key) *
              layerGain(spec.bus, settingsRef.current, duckedRef.current),
          );
          layersRef.current.push({
            audio,
            base: spec.base,
            bus: spec.bus,
            key: spec.key,
          });
        } catch {
          /* 忽略单层失败，不阻塞其它层 */
        }
      }
    },
    [settingsRef],
  );

  /** 独立环境声：与 BGM 并行循环，换层时同样做淡出淡入；track 为 null 表示停 */
  const syncAmbience = useCallback(
    (track: string | null, volume?: number | null) => {
      const key = `${track ?? ""}|${volume ?? ""}`;
      if (key === ambienceKeyRef.current) return;
      ambienceKeyRef.current = key;

      const previous = ambienceRef.current;
      ambienceRef.current = null;
      if (previous) fadeTo(previous.audio, 0, () => previous.audio.pause());
      if (!track) return;

      const src = getImageUrl(track);
      if (!src) return;
      try {
        const audio = new Audio(src);
        audio.loop = true;
        audio.volume = 0;
        void audio.play().catch(() => {});
        const base = volume ?? 1;
        fadeTo(
          audio,
          base * layerGain("ambience", settingsRef.current, duckedRef.current),
        );
        ambienceRef.current = { audio, base };
      } catch {
        /* 资产缺失时静默 */
      }
    },
    [settingsRef],
  );

  const playOneShotsFromDirectives = useCallback(
    (view: StoryView, items: readonly ItemRef[] = []) => {
      const { se, voice } = extractOneShots(view.directives);
      se.forEach((sound) => playOneShot(sound));
      extractItemSounds(view.directives, items).forEach((cue) => playOneShot(cue.sound));
      if (voice !== null) playVoice(voice);
      if (view.waiting === "say" && view.line?.voice) playVoice(view.line.voice);
    },
    [playOneShot, playVoice],
  );

  useEffect(() => {
    applyVolumes();
  }, [settings.bgmVolume, settings.ambienceVolume, settings.layerVolumes, applyVolumes]);

  useEffect(
    () => () => {
      layersRef.current.forEach((layer) => layer.audio.pause());
      ambienceRef.current?.audio.pause();
      voiceRef.current?.pause();
      if (duckTimerRef.current) clearTimeout(duckTimerRef.current);
    },
    [],
  );

  /** 一个入口同步整帧的循环音频（音乐 + 环境声） */
  const syncStageAudio = useCallback(
    (stage: { bgm: string | null; ambience: string | null; ambienceVolume: number | null }) => {
      syncBgm(stage.bgm);
      syncAmbience(stage.ambience, stage.ambienceVolume);
    },
    [syncBgm, syncAmbience],
  );

  return { playOneShot, syncStageAudio, playOneShotsFromDirectives };
}