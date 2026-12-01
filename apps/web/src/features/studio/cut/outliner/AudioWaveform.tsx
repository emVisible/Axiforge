import { useEffect, useState } from "react";

import { getImageUrl } from "@/shared/lib/imageUrl";

const BARS = 48;
const peakCache = new Map<string, number[]>();

async function computePeaks(url: string): Promise<number[]> {
  const cached = peakCache.get(url);
  if (cached) return cached;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`waveform ${res.status}`);
  const buffer = await res.arrayBuffer();
  const Ctx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) throw new Error("no AudioContext");
  const ctx = new Ctx();
  try {
    const audio = await ctx.decodeAudioData(buffer);
    const data = audio.getChannelData(0);
    const block = Math.max(1, Math.floor(data.length / BARS));
    const raw = Array.from({ length: BARS }, (_, i) => {
      let max = 0;
      const start = i * block;
      const end = Math.min(data.length, start + block);
      const step = Math.max(1, Math.floor(block / 64));
      for (let j = start; j < end; j += step) {
        max = Math.max(max, Math.abs(data[j] ?? 0));
      }
      return max;
    });
    const top = Math.max(...raw, 0.0001);
    const peaks = raw.map((p) => Math.max(0.08, p / top));
    peakCache.set(url, peaks);
    return peaks;
  } finally {
    void ctx.close();
  }
}

/** 音频波形：按需解码并缓存峰值；失败时保留占位，不阻塞列表 */
export default function AudioWaveform({
  src,
  className = "",
}: {
  src: string;
  className?: string;
}) {
  const [peaks, setPeaks] = useState<number[] | null>(() => {
    const url = getImageUrl(src);
    return url ? (peakCache.get(url) ?? null) : null;
  });

  useEffect(() => {
    const url = getImageUrl(src);
    if (!url) return;
    const cached = peakCache.get(url);
    if (cached) {
      setPeaks(cached);
      return;
    }
    let alive = true;
    computePeaks(url)
      .then((next) => {
        if (alive) setPeaks(next);
      })
      .catch(() => {
        /* 波形是装饰，解码失败不报错 */
      });
    return () => {
      alive = false;
    };
  }, [src]);

  return (
    <div
      className={`flex items-end gap-px overflow-hidden ${className}`}
      aria-hidden
    >
      {Array.from({ length: BARS }, (_, i) => (
        <span
          key={i}
          className="min-w-px flex-1 rounded-full bg-ink-faint/60"
          style={{ height: `${Math.round((peaks?.[i] ?? 0.12) * 100)}%` }}
        />
      ))}
    </div>
  );
}
