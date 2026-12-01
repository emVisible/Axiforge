import { layerVolume, type PlayerSettings } from "@/shared/lib/playerSettings";
import {
  audioLayerKey,
  type AudioGroup,
} from "@/shared/storage/audioCatalog";
import AudioWaveform from "./AudioWaveform";

/** 组合内逐层音量：与播放器共用 layerVolumes 覆盖键 */
export default function AudioLayerMixer({
  group,
  mix,
  onChange,
}: {
  group: AudioGroup;
  mix: PlayerSettings;
  onChange: (next: PlayerSettings) => void;
}) {
  return (
    <div className="mx-1 mb-1 rounded-lg border border-border/50 bg-surface/50 p-1.5">
      {group.layers.map((layer) => {
        const key = audioLayerKey(group, layer);
        const gain = layerVolume(mix, key);
        return (
          <label key={key} className="block px-0.5 py-1 text-3xs text-ink-muted">
            <span className="flex items-center justify-between">
              <span>
                {layer.label}
                <span className="ml-1 text-ink-faint">
                  {layer.bus === "music" ? "音乐" : "环境"}
                </span>
              </span>
              <span className="text-ink-faint">{Math.round(gain * 100)}%</span>
            </span>
            <AudioWaveform src={layer.src} className="my-0.5 h-4" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={gain}
              aria-label={`${group.name} ${layer.label} 层音量`}
              onChange={(e) =>
                onChange({
                  ...mix,
                  layerVolumes: {
                    ...mix.layerVolumes,
                    [key]: Number(e.target.value),
                  },
                })
              }
              className="w-full accent-brand"
            />
          </label>
        );
      })}
    </div>
  );
}
