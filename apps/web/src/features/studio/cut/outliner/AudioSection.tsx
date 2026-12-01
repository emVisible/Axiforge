import { useEffect, useRef, useState } from "react";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Music2,
  Play,
  Plus,
  Trash2,
} from "lucide-react";

import { getImageUrl } from "@/shared/lib/imageUrl";
import {
  MIX_BUSES,
  layerVolume,
  loadPlayerSettings,
  savePlayerSettings,
  type PlayerSettings,
} from "@/shared/lib/playerSettings";
import { uploadFileAsAsset } from "@/shared/storage/assetUpload";
import {
  addCustomAudio,
  loadCustomAudio,
  removeCustomAudio,
  type CustomAudioAsset,
} from "@/shared/storage/customAudio";
import {
  AUDIO_AMBIENCE,
  AUDIO_GROUPS,
  AUDIO_ONE_SHOTS,
  ambienceTrack,
  audioGroupTrack,
  audioLayerKey,
  type AudioGroup,
} from "@/shared/storage/audioCatalog";
import AudioLayerMixer from "./AudioLayerMixer";
import OutlinerSection from "./OutlinerSection";

interface PreviewVoice {
  audio: HTMLAudioElement;
  apply: (settings: PlayerSettings) => void;
}

/**
 * 剪辑台音频区：组合循环插入、音效一次性插入、本机音频上传。
 * 总线混音按作品存进播放器设置，试听即时套用同一套增益。
 */
export default function AudioSection({
  open,
  onToggle,
  projectId,
  onInsertAudio,
}: {
  open: boolean;
  onToggle: () => void;
  projectId: string;
  onInsertAudio: (kind: "bgm" | "se" | "ambience", src: string) => void;
}) {
  const previewRef = useRef<PreviewVoice[]>([]);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [custom, setCustom] = useState<CustomAudioAsset[]>(() => loadCustomAudio());
  const [mix, setMix] = useState<PlayerSettings>(() => loadPlayerSettings(projectId));
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  useEffect(() => () => previewRef.current.forEach((voice) => voice.audio.pause()), []);

  useEffect(() => {
    setMix(loadPlayerSettings(projectId));
  }, [projectId]);

  const applyMix = (next: PlayerSettings) => {
    setMix(next);
    savePlayerSettings(projectId, next);
    previewRef.current.forEach((voice) => voice.apply(next));
  };

  const uploadAudio = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    try {
      const ref = await uploadFileAsAsset(file);
      const name = file.name.replace(/\.[^.]+$/, "") || "自定义音频";
      setCustom(
        addCustomAudio({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name,
          ref,
        }),
      );
    } catch (cause) {
      setUploadError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setUploading(false);
    }
  };

  const stopPreview = () => {
    previewRef.current.forEach((voice) => voice.audio.pause());
    previewRef.current = [];
  };

  const previewGroup = (group: AudioGroup) => {
    stopPreview();
    previewRef.current = group.layers.flatMap((layer) => {
      const url = getImageUrl(layer.src);
      if (!url) return [];
      const audio = new Audio(url);
      audio.loop = true;
      const key = audioLayerKey(group, layer);
      const apply = (settings: PlayerSettings) => {
        audio.volume = Math.max(
          0,
          Math.min(
            1,
            layer.volume *
              layerVolume(settings, key) *
              (layer.bus === "music" ? settings.bgmVolume : settings.ambienceVolume),
          ),
        );
      };
      apply(mix);
      void audio.play().catch(() => {});
      return [{ audio, apply }];
    });
  };

  const previewAudio = (src: string, bus: "bgm" | "se") => {
    stopPreview();
    const url = getImageUrl(src);
    if (!url) return;
    const audio = new Audio(url);
    const apply = (settings: PlayerSettings) => {
      audio.volume = Math.max(
        0,
        Math.min(1, bus === "bgm" ? settings.bgmVolume : settings.seVolume),
      );
    };
    apply(mix);
    void audio.play().catch(() => {});
    previewRef.current = [{ audio, apply }];
  };

  return (
    <OutlinerSection
      title="音频"
      icon={<Music2 className="h-3 w-3 text-accent-soft" />}
      count={AUDIO_GROUPS.length + AUDIO_AMBIENCE.length + AUDIO_ONE_SHOTS.length}
      open={open}
      onToggle={onToggle}
    >
      <p className="px-1 pb-1.5 text-3xs leading-relaxed text-ink-faint">
        组合音频循环播放；音效按一次触发。插入到当前片段之后。
      </p>

      <div className="mx-1 mb-2 rounded-lg border border-border/60 bg-surface/60 p-2">
        <div className="mb-1.5 flex items-center justify-between text-3xs text-ink-faint">
          <span>总线混音</span>
          <span>按作品保存</span>
        </div>
        <div className="grid grid-cols-2 gap-x-2.5 gap-y-1.5">
          {MIX_BUSES.map((bus) => (
            <label key={bus.key} className="block text-3xs text-ink-muted">
              <span className="flex items-center justify-between">
                <span>{bus.label}</span>
                <span className="text-ink-faint">{Math.round(mix[bus.key] * 100)}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={mix[bus.key]}
                aria-label={`${bus.label}总线音量`}
                onChange={(e) => applyMix({ ...mix, [bus.key]: Number(e.target.value) })}
                className="mt-0.5 w-full accent-brand"
              />
            </label>
          ))}
        </div>
      </div>

      {AUDIO_GROUPS.map((group) => {
        const expanded = expandedGroup === group.id;
        return (
          <div key={group.id}>
            <div className="group flex items-center gap-1 rounded px-1.5 py-1 hover:bg-surface-raised">
              <button
                type="button"
                onClick={() => setExpandedGroup(expanded ? null : group.id)}
                className="flex h-6 w-5 shrink-0 items-center justify-center rounded text-ink-faint hover:bg-border/40 hover:text-ink"
                aria-label={`${expanded ? "收起" : "展开"} ${group.name} 层`}
                aria-expanded={expanded}
                title={expanded ? "收起逐层音量" : "展开逐层音量"}
              >
                {expanded ? (
                  <ChevronDown className="h-3 w-3" />
                ) : (
                  <ChevronRight className="h-3 w-3" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onInsertAudio("bgm", audioGroupTrack(group))}
                className="min-w-0 flex-1 text-left"
                title={`插入 BGM 组「${group.name}」`}
              >
                <span className="flex items-center gap-1.5 text-2xs text-ink-muted group-hover:text-ink">
                  <span className="truncate">{group.name}</span>
                  <span className="shrink-0 rounded bg-brand/10 px-1 text-3xs text-brand">
                    组合 · {group.layers.length} 层
                  </span>
                </span>
                <span className="block truncate text-3xs text-ink-faint">
                  {group.description}
                </span>
              </button>
              <button
                type="button"
                onClick={() => previewGroup(group)}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-ink-faint hover:bg-border/40 hover:text-ink"
                aria-label={`试听 ${group.name}`}
                title="试听"
              >
                <Play className="h-3 w-3" fill="currentColor" />
              </button>
            </div>
            {expanded && (
              <AudioLayerMixer group={group} mix={mix} onChange={applyMix} />
            )}
          </div>
        );
      })}
      {custom.length > 0 && (
        <p className="px-1 pt-2 pb-1 text-3xs font-medium uppercase tracking-wider text-ink-faint">
          我的音频
        </p>
      )}
      {custom.map((asset) => (
        <div
          key={asset.id}
          className="group flex items-center gap-1 rounded px-1.5 py-1 hover:bg-surface-raised"
        >
          <button
            type="button"
            onClick={() => onInsertAudio("bgm", asset.ref)}
            className="min-w-0 flex-1 text-left"
            title={`插入「${asset.name}」为 BGM`}
          >
            <span className="flex items-center gap-1.5 text-2xs text-ink-muted group-hover:text-ink">
              <Music2 className="h-3 w-3 shrink-0 text-ink-faint" strokeWidth={1.75} />
              <span className="truncate">{asset.name}</span>
            </span>
            <span className="block truncate text-3xs text-ink-faint">
              本地音频 · 插入为 BGM
            </span>
          </button>
          <button
            type="button"
            onClick={() => previewAudio(asset.ref, "bgm")}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-ink-faint hover:bg-border/40 hover:text-ink"
            aria-label={`试听 ${asset.name}`}
            title="试听"
          >
            <Play className="h-3 w-3" fill="currentColor" />
          </button>
          <button
            type="button"
            onClick={() => setCustom(removeCustomAudio(asset.id))}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-ink-faint hover:bg-danger/10 hover:text-danger"
            aria-label={`移除 ${asset.name}`}
            title="从我的音频移除"
          >
            <Trash2 className="h-3 w-3" strokeWidth={1.75} />
          </button>
        </div>
      ))}

      <p className="px-1 pt-2 pb-1 text-3xs font-medium uppercase tracking-wider text-ink-faint">
        环境声
      </p>
      {AUDIO_AMBIENCE.map((amb) => (
        <div
          key={amb.id}
          className="group flex items-center gap-1 rounded px-1.5 py-1 hover:bg-surface-raised"
        >
          <button
            type="button"
            onClick={() => onInsertAudio("ambience", ambienceTrack(amb))}
            className="min-w-0 flex-1 text-left"
            title={`插入环境声「${amb.name}」`}
          >
            <span className="flex items-center gap-1.5 text-2xs text-ink-muted group-hover:text-ink">
              <span className="truncate">{amb.name}</span>
              <span className="shrink-0 rounded bg-brand/10 px-1 text-3xs text-brand">
                循环
              </span>
            </span>
            <span className="block truncate text-3xs text-ink-faint">
              {amb.description}
            </span>
          </button>
          <button
            type="button"
            onClick={() => previewAudio(amb.src, "se")}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-ink-faint hover:bg-border/40 hover:text-ink"
            aria-label={`试听 ${amb.name}`}
            title="试听"
          >
            <Play className="h-3 w-3" fill="currentColor" />
          </button>
        </div>
      ))}

      {AUDIO_ONE_SHOTS.map((shot) => (
        <div
          key={shot.id}
          className="group flex items-center gap-1 rounded px-1.5 py-1 hover:bg-surface-raised"
        >
          <button
            type="button"
            onClick={() => onInsertAudio("se", `audio-se:${shot.id}`)}
            className="min-w-0 flex-1 text-left"
            title={`插入音效「${shot.name}」`}
          >
            <span className="flex items-center gap-1.5 text-2xs text-ink-muted group-hover:text-ink">
              <Bell className="h-3 w-3 shrink-0 text-ink-faint" strokeWidth={1.75} />
              <span className="truncate">{shot.name}</span>
            </span>
            <span className="block truncate text-3xs text-ink-faint">
              {shot.description}
            </span>
          </button>
          <button
            type="button"
            onClick={() => previewAudio(shot.src, "se")}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-ink-faint hover:bg-border/40 hover:text-ink"
            aria-label={`试听 ${shot.name}`}
            title="试听"
          >
            <Play className="h-3 w-3" fill="currentColor" />
          </button>
        </div>
      ))}

      <div className="mt-2 border-t border-border/60 pt-2">
        <input
          ref={fileRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void uploadAudio(file);
          }}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-border px-2 py-1.5 text-3xs text-ink-muted hover:border-brand/40 hover:text-brand disabled:opacity-50"
        >
          <Plus className="h-3 w-3" />
          {uploading ? "保存音频中…" : "添加本机音频"}
        </button>
        {uploadError && (
          <p role="alert" className="mt-1 text-3xs text-danger">
            {uploadError}
          </p>
        )}
      </div>
    </OutlinerSection>
  );
}
