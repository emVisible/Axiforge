import { MousePointer2, Plus, Redo2, Save, Undo2 } from "lucide-react";

type Tool = "select" | "place" | "route";

export default function WorldToolbar({
  tool,
  onToolChange,
  onConnect,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  dirty,
  saving,
  onSave,
}: {
  tool: Tool;
  onToolChange: (tool: Tool) => void;
  onConnect: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onToolChange("select")}
          aria-pressed={tool === "select"}
          className={`flex items-center gap-1 rounded-lg px-2 py-1 text-3xs ${
            tool === "select" ? "bg-accent/10 text-accent" : "text-ink-muted hover:text-ink"
          }`}
        >
          <MousePointer2 className="h-3 w-3" />
          选择 / 拖动
        </button>
        <button
          type="button"
          onClick={() => onToolChange("place")}
          aria-pressed={tool === "place"}
          className={`flex items-center gap-1 rounded-lg px-2 py-1 text-3xs ${
            tool === "place" ? "bg-accent/10 text-accent" : "text-ink-muted hover:text-ink"
          }`}
        >
          <Plus className="h-3 w-3" />
          放地点
        </button>
        <button
          type="button"
          onClick={onConnect}
          aria-pressed={tool === "route"}
          className={`flex items-center gap-1 rounded-lg px-2 py-1 text-3xs ${
            tool === "route" ? "bg-accent/10 text-accent" : "text-ink-muted hover:text-ink"
          }`}
        >
          连线
        </button>
        <span className="ml-2 text-3xs text-ink-muted">
          {tool === "place" ? "点画布放地点" : tool === "route" ? "再点一个地点" : "拖地点 / 拖画布平移"}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          aria-label="撤销世界志"
          className="rounded p-1 text-ink-muted hover:bg-ink/[0.05] hover:text-ink disabled:opacity-30"
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          aria-label="重做世界志"
          className="rounded p-1 text-ink-muted hover:bg-ink/[0.05] hover:text-ink disabled:opacity-30"
        >
          <Redo2 className="h-3.5 w-3.5" />
        </button>
        <span className="text-3xs text-ink-muted">{dirty ? "有未保存的改动" : "已保存"}</span>
        <button
          type="button"
          onClick={onSave}
          disabled={!dirty || saving}
          className="flex items-center gap-1.5 rounded-lg border border-accent/40 bg-accent/10 px-3 py-1.5 text-xs text-accent hover:bg-accent/15 disabled:opacity-40"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? "保存中..." : "保存世界志"}
        </button>
      </div>
    </div>
  );
}
