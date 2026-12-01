import { useState } from "react";
import { History, Link2, Plus, Trash2 } from "lucide-react";
import type { ManuscriptChapter, ManuscriptRef } from "@axiforge/core";
import { Button } from "@/shared/components/ui";
import type { ManuscriptRefOption } from "./manuscriptRefs";

interface BeatOption {
  readonly id: string;
  readonly title: string;
}

interface ManuscriptInspectorProps {
  chapter: ManuscriptChapter | null;
  beatOptions: readonly BeatOption[];
  refOptions: readonly ManuscriptRefOption[];
  onPatch: (patch: Partial<Omit<ManuscriptChapter, "id">>) => void;
  onAddRef: (ref: ManuscriptRef) => void;
  onRemoveRef: (ref: ManuscriptRef) => void;
  onAddNote: (text: string) => void;
  onToggleNote: (noteId: string) => void;
  onRemoveNote: (noteId: string) => void;
  onSnapshot: () => void;
  onRestoreVersion: (versionId: string) => void;
  onOpenBeat: () => void;
}

function formatWhen(iso: string): string {
  if (!iso) return "未记时间";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ManuscriptInspector({
  chapter,
  beatOptions,
  refOptions,
  onPatch,
  onAddRef,
  onRemoveRef,
  onAddNote,
  onToggleNote,
  onRemoveNote,
  onSnapshot,
  onRestoreVersion,
  onOpenBeat,
}: ManuscriptInspectorProps) {
  const [noteText, setNoteText] = useState("");
  const [refKey, setRefKey] = useState("");
  if (!chapter) {
    return (
      <aside className="w-72 shrink-0 border-l border-border bg-surface p-4 text-2xs text-ink-muted">
        选中章节后，这里可以绑定 Beat、引用资料、写批注和存版本。
      </aside>
    );
  }
  const selectedRef = refOptions.find((option) => option.key === refKey);
  return (
    <aside className="w-72 shrink-0 overflow-y-auto border-l border-border bg-surface">
      <div className="space-y-5 p-4">
        <section>
          <h2 className="text-2xs font-medium text-ink">映射到 Beat</h2>
          <select
            value={chapter.beatId ?? ""}
            onChange={(event) => onPatch({ beatId: event.target.value || null })}
            aria-label="映射到 Beat"
            className="mt-2 w-full rounded-md border border-border bg-canvas px-2 py-1.5 text-xs text-ink"
          >
            <option value="">不映射</option>
            {beatOptions.map((beat) => (
              <option key={beat.id} value={beat.id}>
                {beat.title}
              </option>
            ))}
          </select>
          {chapter.beatId && (
            <Button
              variant="ghost"
              size="toolbar"
              className="mt-1"
              onClick={onOpenBeat}
            >
              在结构中定位
            </Button>
          )}
          <p className="mt-1 text-3xs text-ink-faint">
            稿本不会自动生成剧本；绑定只用于对照与定位。
          </p>
        </section>

        <section>
          <h2 className="text-2xs font-medium text-ink">摘要</h2>
          <textarea
            value={chapter.summary ?? ""}
            onChange={(event) => onPatch({ summary: event.target.value || null })}
            rows={3}
            placeholder="这一章发生了什么？"
            className="mt-2 w-full resize-none rounded-md border border-border bg-canvas px-2 py-1.5 text-xs text-ink"
          />
        </section>

        <section>
          <h2 className="flex items-center gap-1 text-2xs font-medium text-ink">
            <Link2 className="h-3 w-3" /> 引用
          </h2>
          <div className="mt-2 flex flex-wrap gap-1">
            {(chapter.refs ?? []).length === 0 && (
              <span className="text-3xs text-ink-faint">还没有引用。</span>
            )}
            {(chapter.refs ?? []).map((ref) => (
              <span
                key={`${ref.kind}:${ref.id}`}
                className="inline-flex max-w-full items-center gap-1 rounded-full border border-border bg-canvas px-2 py-0.5 text-3xs text-ink-muted"
              >
                <span className="truncate">
                  {refOptions.find((option) => option.key === `${ref.kind}:${ref.id}`)
                    ?.label ?? ref.label ?? ref.id}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveRef(ref)}
                  aria-label={`移除引用 ${ref.id}`}
                  className="text-ink-faint hover:text-ink"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="mt-2 flex gap-1">
            <select
              value={refKey}
              onChange={(event) => setRefKey(event.target.value)}
              aria-label="选择引用"
              className="min-w-0 flex-1 rounded-md border border-border bg-canvas px-2 py-1 text-3xs text-ink"
            >
              <option value="">选择角色 / 舞台 / 道具 / 地点 / 关系</option>
              {refOptions.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.kindLabel} · {option.label}
                </option>
              ))}
            </select>
            <Button
              variant="ghost"
              size="toolbar"
              icon={<Plus className="h-3 w-3" />}
              disabled={!selectedRef}
              aria-label="添加引用"
              onClick={() => {
                if (!selectedRef) return;
                onAddRef(selectedRef.ref);
                setRefKey("");
              }}
            >
              加
            </Button>
          </div>
        </section>

        <section>
          <h2 className="text-2xs font-medium text-ink">批注</h2>
          <div className="mt-2 flex gap-1">
            <input
              value={noteText}
              onChange={(event) => setNoteText(event.target.value)}
              placeholder="给这一章留一句"
              aria-label="新批注"
              className="min-w-0 flex-1 rounded-md border border-border bg-canvas px-2 py-1 text-3xs text-ink"
            />
            <Button
              variant="ghost"
              size="toolbar"
              icon={<Plus className="h-3 w-3" />}
              disabled={!noteText.trim()}
              aria-label="添加批注"
              onClick={() => {
                onAddNote(noteText);
                setNoteText("");
              }}
            >
              加
            </Button>
          </div>
          <ul className="mt-2 space-y-1">
            {(chapter.notes ?? []).map((note) => (
              <li
                key={note.id}
                className="flex items-start gap-1 rounded-md border border-border bg-canvas px-2 py-1"
              >
                <input
                  type="checkbox"
                  checked={note.resolved === true}
                  onChange={() => onToggleNote(note.id)}
                  aria-label="标记批注已解决"
                  className="mt-0.5 accent-brand"
                />
                <span
                  className={`min-w-0 flex-1 text-3xs ${
                    note.resolved ? "text-ink-faint line-through" : "text-ink-muted"
                  }`}
                >
                  {note.text}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveNote(note.id)}
                  aria-label="删除批注"
                  className="text-ink-faint hover:text-ink"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="flex items-center justify-between text-2xs font-medium text-ink">
            <span className="flex items-center gap-1">
              <History className="h-3 w-3" /> 版本
            </span>
            <Button variant="ghost" size="toolbar" onClick={onSnapshot}>
              存快照
            </Button>
          </h2>
          <ul className="mt-2 space-y-1">
            {(chapter.versions ?? []).length === 0 && (
              <li className="text-3xs text-ink-faint">还没有快照。</li>
            )}
            {[...(chapter.versions ?? [])].reverse().map((version) => (
              <li
                key={version.id}
                className="flex items-center justify-between gap-2 rounded-md border border-border bg-canvas px-2 py-1"
              >
                <div className="min-w-0">
                  <p className="truncate text-3xs text-ink-muted">
                    {version.label ?? "快照"}
                  </p>
                  <p className="text-3xs text-ink-faint">
                    {formatWhen(version.createdAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRestoreVersion(version.id)}
                  className="shrink-0 rounded border border-border px-1.5 py-0.5 text-3xs text-ink-muted hover:text-ink"
                >
                  恢复
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </aside>
  );
}
