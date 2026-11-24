import { useState } from "react";
import { Plus, Sparkles } from "lucide-react";
import { useEditorStore } from "@/shared/stores/editorStore";
import { ImageUpload, Input } from "@/shared/components/ui";
import { getImageUrl } from "@/shared/lib/imageUrl";
import { avatarImageStyle } from "@/features/character/components/CharacterAvatar";
import type { CharacterAvatar } from "@/shared/types/character";

// 常用表情预设，点选即可快速新增一档差分
const EXPRESSION_PRESETS = [
  "neutral",
  "smile",
  "happy",
  "sad",
  "angry",
  "surprised",
  "shy",
  "cry",
];

/**
 * 立绘 / 表情差分编辑（桥5·D3）
 *
 * 维护 character_data.sprites = { 表情key: 图片路径 }。
 * 演出脚本 show(char, expression) 命中 key 即换对应差分立绘。
 */
export default function SpriteEditor({ imagePath }: { imagePath?: string }) {
  const { draft, updateField } = useEditorStore();
  const [newKey, setNewKey] = useState("");
  if (!draft) return null;

  const sprites: Record<string, string> = draft.sprites || {};
  const entries = Object.entries(sprites);
  const avatar = (draft.avatar ?? {}) as CharacterAvatar;
  const updateAvatar = (patch: Partial<CharacterAvatar>) =>
    updateField("avatar", { ...avatar, ...patch });

  const setSprites = (next: Record<string, string>) =>
    updateField("sprites", next);

  const addKey = (key: string) => {
    const k = key.trim();
    if (!k || sprites[k] !== undefined) return;
    setSprites({ ...sprites, [k]: "" });
    setNewKey("");
  };

  const setImage = (key: string, url: string) =>
    setSprites({ ...sprites, [key]: url });

  const rename = (oldKey: string, nextKey: string) => {
    const k = nextKey.trim();
    if (!k || k === oldKey || sprites[k] !== undefined) return;
    const next: Record<string, string> = {};
    for (const [kk, vv] of Object.entries(sprites))
      next[kk === oldKey ? k : kk] = vv;
    setSprites(next);
  };

  const remove = (key: string) => {
    const next = { ...sprites };
    delete next[key];
    setSprites(next);
  };

  const spriteOptions = entries.filter(([, url]) => Boolean(url));
  const selected =
    avatar.source === "sprite" && avatar.key && sprites[avatar.key] ? avatar.key : "image";
  const previewUrl = getImageUrl(selected === "image" ? imagePath : sprites[selected]);

  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 rounded-xl bg-brand-muted/60 px-3 py-2.5 text-xs leading-relaxed text-brand">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        <span>
          为角色上传不同表情的立绘差分。演出脚本里
          <code className="mx-1 rounded bg-surface px-1">立绘进场</code>
          选择的表情将直连这里的图片；未命中时回退到角色主立绘。
        </span>
      </p>

      <div className="rounded-xl border border-border p-4">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-ink">角色头像</p>
            <p className="text-2xs text-ink-muted">
              卡片与详情页使用这一块；选一张立绘，再调整显示区域。
            </p>
          </div>
          <button
            type="button"
            onClick={() => updateField("avatar", undefined)}
            className="text-2xs text-ink-muted hover:text-brand"
          >
            重置头像
          </button>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-border bg-canvas">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt=""
                className="h-full w-full object-cover"
                style={avatarImageStyle(avatar)}
              />
            ) : (
              <div className="flex h-full items-center justify-center px-2 text-center text-2xs text-ink-faint">
                先上传立绘
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <label className="block text-2xs text-ink-muted">
              取材
              <select
                value={selected}
                onChange={(e) => {
                  const value = e.target.value;
                  updateAvatar(
                    value === "image"
                      ? { source: "image", key: undefined }
                      : { source: "sprite", key: value },
                  );
                }}
                className="mt-1 w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs text-ink"
              >
                <option value="image">主立绘</option>
                {spriteOptions.map(([key]) => (
                  <option key={key} value={key}>
                    {key}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-2xs text-ink-muted">
              横向位置 {avatar.x ?? 50}%
              <input
                type="range"
                min={0}
                max={100}
                value={avatar.x ?? 50}
                onChange={(e) => updateAvatar({ x: Number(e.target.value) })}
                className="mt-1 w-full accent-brand"
              />
            </label>
            <label className="block text-2xs text-ink-muted">
              纵向位置 {avatar.y ?? 50}%
              <input
                type="range"
                min={0}
                max={100}
                value={avatar.y ?? 50}
                onChange={(e) => updateAvatar({ y: Number(e.target.value) })}
                className="mt-1 w-full accent-brand"
              />
            </label>
            <label className="block text-2xs text-ink-muted">
              缩放 {(avatar.zoom ?? 1).toFixed(1)}×
              <input
                type="range"
                min={1}
                max={3}
                step={0.1}
                value={avatar.zoom ?? 1}
                onChange={(e) => updateAvatar({ zoom: Number(e.target.value) })}
                className="mt-1 w-full accent-brand"
              />
            </label>
          </div>
        </div>
      </div>

      {entries.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {entries.map(([key, url]) => (
            <div
              key={key}
              className="flex flex-col items-center gap-2 rounded-xl border border-border p-3"
            >
              <ImageUpload value={url} onChange={(u) => setImage(key, u)} />
              <input
                value={key}
                onChange={(e) => rename(key, e.target.value)}
                className="w-full rounded-md border border-border px-2 py-1 text-center text-xs"
                aria-label="表情名"
              />
              <button
                type="button"
                onClick={() => remove(key)}
                className="text-2xs text-ink-muted hover:text-red-500"
              >
                删除该差分
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Input
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            placeholder="新表情名，如 smile"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addKey(newKey);
              }
            }}
          />
          <button
            type="button"
            onClick={() => addKey(newKey)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-brand-muted px-3.5 py-2.5 text-xs font-medium text-brand hover:bg-brand/20"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            添加
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {EXPRESSION_PRESETS.filter((p) => sprites[p] === undefined).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => addKey(p)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-2xs text-ink-muted transition-colors hover:border-brand hover:text-brand"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded bg-panel text-3xs font-semibold uppercase text-ink-faint">
                {p.slice(0, 1)}
              </span>
              {p}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
