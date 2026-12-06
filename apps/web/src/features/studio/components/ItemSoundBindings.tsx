import { useEffect, useMemo, useRef, useState } from "react";
import { Play, Square } from "lucide-react";

import type { ItemSoundBindings as Bindings, ItemSoundEvent } from "@axiforge/core";
import { getImageUrl } from "@/shared/lib/imageUrl";
import { Button, Select } from "@/shared/components/ui";
import {
  ITEM_SOUND_EVENTS,
  itemSoundLabel,
  itemSoundOptions,
  itemSoundSrc,
} from "@/shared/storage/itemSounds";

export default function ItemSoundBindings({
  value,
  onChange,
  readOnly = false,
}: {
  value: Bindings;
  onChange?: (next: Bindings) => void;
  readOnly?: boolean;
}) {
  const options = useMemo(() => itemSoundOptions(), []);
  const [playing, setPlaying] = useState<ItemSoundEvent | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => () => audioRef.current?.pause(), []);

  const stop = () => {
    audioRef.current?.pause();
    audioRef.current = null;
    setPlaying(null);
  };

  const play = (event: ItemSoundEvent, ref: string | null | undefined) => {
    if (!ref) return;
    if (playing === event) {
      stop();
      return;
    }
    stop();
    const src = itemSoundSrc(ref);
    const url = getImageUrl(src ?? undefined);
    if (!url) return;
    const audio = new Audio(url);
    audio.onended = () => setPlaying(null);
    audioRef.current = audio;
    setPlaying(event);
    void audio.play().catch(() => setPlaying(null));
  };

  const update = (event: ItemSoundEvent, ref: string) => {
    if (!onChange) return;
    const next: Bindings = { ...value };
    if (ref) next[event] = ref;
    else delete next[event];
    onChange(next);
  };

  return (
    <div className="space-y-2">
      {ITEM_SOUND_EVENTS.map((event) => {
        const ref = value[event.key] ?? "";
        return (
          <div
            key={event.key}
            className="grid gap-2 rounded-lg border border-border/70 bg-surface/60 p-2.5 sm:grid-cols-[minmax(0,1fr)_12rem_auto] sm:items-end"
          >
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink">{event.label}</p>
              <p className="mt-0.5 text-2xs text-ink-muted">{event.description}</p>
              {readOnly && (
                <p className="mt-1 truncate text-2xs text-brand">
                  {itemSoundLabel(ref, options)}
                </p>
              )}
            </div>
            {!readOnly && (
              <Select
                label={`${event.label}音效`}
                value={ref}
                onChange={(e) => update(event.key, e.target.value)}
              >
                <option value="">无</option>
                {options.map((option) => (
                  <option key={`${event.key}:${option.value}`} value={option.value}>
                    {option.label} · {option.kind === "official" ? "官方" : "本机"}
                  </option>
                ))}
              </Select>
            )}
            <Button
              size="sm"
              variant="ghost"
              disabled={!ref}
              icon={
                playing === event.key ? (
                  <Square className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )
              }
              aria-label={`试听${event.label}音效`}
              onClick={() => play(event.key, ref)}
            >
              {playing === event.key ? "停止" : "试听"}
            </Button>
          </div>
        );
      })}
    </div>
  );
}
