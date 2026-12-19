import { createPortal } from "react-dom";

import { Modal, SegmentedControl } from "@/shared/components/ui";
import {
  AUTOSAVE_DELAY_OPTIONS,
  saveStudioPreferences,
  type EditorModePreference,
} from "@/shared/lib/studioPreferences";
import { useStudioPreferences } from "../hooks/useStudioPreferences";

/**
 * 工作室设置（侧栏左下角入口）。
 *
 * 只放**此刻就该生效**的东西：自动保存与默认视图。全站主题、快捷键表这类
 * 「说明书」性质的内容不往这里塞——它们属于文档，不属于设置。
 *
 * 面板用 portal 挂到 body：它挂在侧栏里，而侧栏在沉浸工作区只有 48px 宽，
 * 固定定位的对话框会被祖先的滚动容器裁掉。
 */
export default function StudioSettingsDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const preferences = useStudioPreferences();

  const setAutosaveEnabled = (enabled: boolean) => {
    saveStudioPreferences({ autosaveEnabled: enabled });
  };

  if (!open) return null;

  return createPortal(
    <Modal
      open={open}
      onClose={onClose}
      title="工作室设置"
      description="自动保存与默认视图。改动立刻生效，存在这台机器上。"
    >
      <div className="space-y-6">
        <section className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-ink">自动保存剧本</h3>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              停笔后自动存一次剧本。自动保存只在「剧本」视图里生效，
              画布与结构视图仍按原来的保存按钮走。⌘S 随时可以手动存。
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.autosaveEnabled}
            aria-label="自动保存剧本"
            onClick={() => setAutosaveEnabled(!preferences.autosaveEnabled)}
            className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${
              preferences.autosaveEnabled ? "bg-brand" : "bg-border"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                preferences.autosaveEnabled ? "translate-x-5" : "translate-x-0.5"
              }`}
            />
          </button>
        </section>

        {preferences.autosaveEnabled && (
          <section>
            <h3 className="text-sm font-medium text-ink">自动保存间隔</h3>
            <p className="mt-1 text-xs text-ink-muted">
              从最后一次键入算起。写得快就调短，边想边写就调长。
            </p>
            <div className="mt-3">
              <SegmentedControl
                value={String(preferences.autosaveDelayMs)}
                onChange={(value) =>
                  saveStudioPreferences({ autosaveDelayMs: Number(value) })
                }
                options={AUTOSAVE_DELAY_OPTIONS.map((option) => ({
                  value: String(option.value),
                  label: option.label,
                }))}
              />
            </div>
          </section>
        )}

        <section>
          <h3 className="text-sm font-medium text-ink">进工程默认视图</h3>
          <p className="mt-1 text-xs text-ink-muted">
            打开一个工程时先落在哪一屏。AXS 剧本是核心，剪辑与结构是从它派生出来的。
          </p>
          <div className="mt-3">
            <SegmentedControl
              value={preferences.defaultEditorMode}
              onChange={(value: EditorModePreference) =>
                saveStudioPreferences({ defaultEditorMode: value })
              }
              options={[
                { value: "cut", label: "剪辑" },
                { value: "writer", label: "剧本" },
              ]}
            />
          </div>
        </section>
      </div>
    </Modal>,
    document.body,
  );
}
