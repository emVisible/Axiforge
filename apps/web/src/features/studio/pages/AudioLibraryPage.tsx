import { useEffect, useRef, useState } from "react";
import { AudioLines, Music2, Play, Square, Trash2, Upload, Volume2 } from "lucide-react";
import Shell from "@/shared/components/Shell";
import {
  Badge,
  Button,
  FilterChip,
  FilterToolbar,
  PageHeader,
} from "@/shared/components/ui";
import { getImageUrl } from "@/shared/lib/imageUrl";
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
} from "@/shared/storage/audioCatalog";

type Filter = "all" | "group" | "ambience" | "se" | "mine";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "group", label: "循环组合" },
  { key: "ambience", label: "环境声" },
  { key: "se", label: "一次性音效" },
  { key: "mine", label: "我的音频" },
];

export default function AudioLibraryPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [custom, setCustom] = useState<CustomAudioAsset[]>(() => loadCustomAudio());
  const [playing, setPlaying] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => () => audioRef.current?.pause(), []);

  const stop = () => {
    audioRef.current?.pause();
    audioRef.current = null;
    setPlaying(null);
  };

  const play = (key: string, src: string) => {
    if (playing === key) {
      stop();
      return;
    }
    stop();
    const url = getImageUrl(src);
    if (!url) {
      setError("这条音频没有可播放的本地文件。");
      return;
    }
    const audio = new Audio(url);
    audio.volume = 0.7;
    audio.onended = () => setPlaying(null);
    audioRef.current = audio;
    setPlaying(key);
    void audio.play().catch(() => {
      setPlaying(null);
      setError("浏览器没有允许播放这条音频。");
    });
  };

  const upload = async (file: File) => {
    setUploading(true);
    setError(null);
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
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setUploading(false);
    }
  };

  const matches = (text: string) =>
    !query.trim() || text.toLowerCase().includes(query.trim().toLowerCase());
  const show = (key: Filter) => filter === "all" || filter === key;

  return (
    <Shell>
      <PageHeader
        title="声音"
        description="角色、场景、道具和演出共用的声音资源库：循环组合、环境声、一次性音效与本机音频。"
        action={
          <Button
            size="sm"
            icon={<Upload className="h-4 w-4" strokeWidth={1.75} />}
            onClick={() => fileRef.current?.click()}
            loading={uploading}
          >
            添加本机音频
          </Button>
        }
      />
      <input
        ref={fileRef}
        type="file"
        accept="audio/*"
        className="hidden"
        aria-label="选择本机音频"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void upload(file);
        }}
      />

      <FilterToolbar className="mb-5">
        {FILTERS.map((item) => (
          <FilterChip
            key={item.key}
            label={item.label}
            active={filter === item.key}
            onClick={() => setFilter(item.key)}
          />
        ))}
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索声音名称或描述…"
          aria-label="搜索声音"
          className="ml-auto h-8 w-56 rounded-lg border border-border bg-surface px-2.5 text-xs text-ink outline-none placeholder:text-ink-muted/50 focus:border-accent/50"
        />
      </FilterToolbar>

      {error && (
        <p className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/[0.06] px-3 py-2 text-2xs text-amber-700">
          {error}
        </p>
      )}

      <div className="space-y-6">
        {show("group") && (
          <section>
            <SectionTitle icon={<Music2 className="h-3.5 w-3.5" />} title="循环组合" hint="由多层可独立调音的音乐/环境声组成；插入时使用 group:id。" count={AUDIO_GROUPS.length} />
            <div className="grid gap-3 md:grid-cols-2">
              {AUDIO_GROUPS.filter((group) => matches(`${group.name} ${group.description}`)).map((group) => {
                const key = `group:${group.id}`;
                return (
                  <article key={group.id} className="rounded-xl border border-border bg-surface p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-medium text-ink">{group.name}</h3>
                        <p className="mt-1 line-clamp-2 text-2xs leading-relaxed text-ink-muted">{group.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => play(key, group.src)}
                        aria-label={`试听 ${group.name}`}
                        className="shrink-0 rounded-lg border border-border p-2 text-ink-muted hover:border-accent/40 hover:text-accent"
                      >
                        {playing === key ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1">
                      <Badge>{group.layers.length} 层</Badge>
                      <Badge>{group.durationSec}s</Badge>
                      {group.layers.map((layer) => (
                        <span key={layer.label} className="rounded bg-ink/[0.04] px-1.5 py-0.5 text-3xs text-ink-muted">
                          {layer.label}
                        </span>
                      ))}
                    </div>
                    <p className="mt-3 truncate font-mono text-3xs text-ink-muted/60">{key}</p>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {show("ambience") && (
          <section>
            <SectionTitle icon={<Volume2 className="h-3.5 w-3.5" />} title="环境声" hint="可与任意 BGM 并行循环；插入时使用 audio-amb:id。" count={AUDIO_AMBIENCE.length} />
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {AUDIO_AMBIENCE.filter((item) => matches(`${item.name} ${item.description}`)).map((item) => {
                const key = `audio-amb:${item.id}`;
                return (
                  <ResourceRow key={item.id} name={item.name} detail={item.description} refText={key} playing={playing === key} onPlay={() => play(key, item.src)} />
                );
              })}
            </div>
          </section>
        )}

        {show("se") && (
          <section>
            <SectionTitle icon={<AudioLines className="h-3.5 w-3.5" />} title="一次性音效" hint="适合推门、铃响、翻页等单次动作；插入时使用 se:id。" count={AUDIO_ONE_SHOTS.length} />
            <div className="grid gap-2 sm:grid-cols-2">
              {AUDIO_ONE_SHOTS.filter((item) => matches(`${item.name} ${item.description}`)).map((item) => {
                const key = `se:${item.id}`;
                return (
                  <ResourceRow key={item.id} name={item.name} detail={item.description} refText={key} playing={playing === key} onPlay={() => play(key, item.src)} />
                );
              })}
            </div>
          </section>
        )}

        {show("mine") && (
          <section>
            <SectionTitle icon={<Music2 className="h-3.5 w-3.5" />} title="我的音频" hint="保存在本机；可在剪辑台与试玩中使用。" count={custom.length} />
            {custom.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-surface px-4 py-8 text-center text-xs text-ink-muted">
                还没有本机音频。用右上角「添加本机音频」上传一段。
              </p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {custom.filter((item) => matches(item.name)).map((item) => {
                  const key = `custom:${item.id}`;
                  return (
                    <article key={item.id} className="flex items-center gap-2 rounded-xl border border-border bg-surface p-3">
                      <button
                        type="button"
                        onClick={() => play(key, item.ref)}
                        aria-label={`试听 ${item.name}`}
                        className="rounded-lg border border-border p-2 text-ink-muted hover:border-accent/40 hover:text-accent"
                      >
                        {playing === key ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs text-ink">{item.name}</p>
                        <p className="truncate font-mono text-3xs text-ink-muted/60">{item.ref}</p>
                      </div>
                      <button
                        type="button"
                        aria-label={`删除 ${item.name}`}
                        onClick={() => {
                          if (playing === key) stop();
                          setCustom(removeCustomAudio(item.id));
                        }}
                        className="text-ink-muted/60 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </Shell>
  );
}

function SectionTitle({
  icon,
  title,
  hint,
  count,
}: {
  icon: React.ReactNode;
  title: string;
  hint: string;
  count: number;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="flex items-center gap-1.5 text-sm font-medium text-ink">
          {icon}
          {title}
          <span className="text-3xs font-normal text-ink-muted">{count}</span>
        </h2>
        <p className="mt-1 text-3xs text-ink-muted">{hint}</p>
      </div>
    </div>
  );
}

function ResourceRow({
  name,
  detail,
  refText,
  playing,
  onPlay,
}: {
  name: string;
  detail: string;
  refText: string;
  playing: boolean;
  onPlay: () => void;
}) {
  return (
    <article className="flex items-center gap-2 rounded-xl border border-border bg-surface p-3">
      <button
        type="button"
        onClick={onPlay}
        aria-label={`试听 ${name}`}
        className="rounded-lg border border-border p-2 text-ink-muted hover:border-accent/40 hover:text-accent"
      >
        {playing ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs text-ink">{name}</p>
        <p className="truncate text-3xs text-ink-muted">{detail}</p>
        <p className="truncate font-mono text-3xs text-ink-muted/60">{refText}</p>
      </div>
    </article>
  );
}
