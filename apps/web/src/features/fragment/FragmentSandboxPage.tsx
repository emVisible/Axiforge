import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { Link } from "react-router";
import { Download, RotateCcw, Upload } from "lucide-react";
import {
  inspectFragmentArtifact,
  parseFragmentArtifact,
  serializeFragmentArtifact,
  type FragmentArtifact,
} from "@axiforge/core";
import { ASSET_CATALOG } from "@/shared/storage/assetCatalog";
import { routes } from "@/shared/lib/routes";
import { getImageUrl } from "@/shared/lib/imageUrl";
import { echoFragment } from "./echoFragment";
import { FragmentHostBridge } from "./fragmentHost";
import FragmentStage from "./FragmentStage";

type Mode = "stage" | "overlay" | "headless";

const KNOWN_ASSETS = new Set(ASSET_CATALOG.map((asset) => asset.id));

function formatBytes(bytes: number): string {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

function exportArtifact(artifact: FragmentArtifact): void {
  const blob = new Blob([serializeFragmentArtifact(artifact)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  const name = artifact.manifest.title.replace(/[\\/:*?"<>|]/g, "-").trim() || "fragment";
  anchor.href = url;
  anchor.download = `${name}.axiforge-fragment.json`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export default function FragmentSandboxPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [artifact, setArtifact] = useState<FragmentArtifact>(echoFragment);
  const [mode, setMode] = useState<Mode>("stage");
  const [bridge, setBridge] = useState(() => new FragmentHostBridge(echoFragment));
  const [events, setEvents] = useState(() => bridge.start());
  const [log, setLog] = useState<typeof events>([]);
  const [importError, setImportError] = useState<string | null>(null);
  const [finished, setFinished] = useState<{
    exitId: string;
    effects: unknown;
    snapshot: unknown;
  } | null>(null);

  const consume = (next: typeof events) => {
    setEvents(next);
    setLog((current) => [...current, ...next]);
    const exit = next.find((event) => event.type === "exit");
    if (exit && exit.type === "exit") {
      setFinished({ exitId: exit.exitId, effects: exit.effects, snapshot: exit.snapshot });
    }
  };
  const load = (next: FragmentArtifact) => {
    const nextBridge = new FragmentHostBridge(next);
    setArtifact(next);
    setBridge(nextBridge);
    setEvents(nextBridge.start());
    setLog([]);
    setFinished(null);
    setMode("stage");
    setImportError(null);
  };
  const restart = () => load(artifact);
  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const parsed = parseFragmentArtifact(await file.text());
    if (!parsed.artifact) {
      setImportError(parsed.issues.join("；") || "分片包无法解析");
      return;
    }
    try {
      load(parsed.artifact);
    } catch (cause) {
      setImportError(String(cause));
    }
  };
  const line = events.find((event) => event.type === "line");
  const choice = events.find((event) => event.type === "choice");
  const speaker =
    line?.type === "line" && line.characterId
      ? artifact.story.characters.find((character) => character.id === line.characterId)
      : undefined;
  const portrait = getImageUrl(
    speaker?.expressions?.neutral ?? speaker?.imagePath ?? undefined,
  );
  const background = useMemo(
    () => getImageUrl(artifact.story.scenes[0]?.backgroundImage ?? undefined),
    [artifact],
  );
  const inspection = useMemo(
    () => inspectFragmentArtifact(artifact, { knownAssets: KNOWN_ASSETS }),
    [artifact],
  );

  return (
    <div className="min-h-screen bg-canvas p-6">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-medium text-ink">分片沙盒</h1>
            <p className="mt-1 text-2xs text-ink-muted">
              同一份内容，三种宿主呈现：stage / overlay / headless；宿主只读 line、choice 与 exit。
            </p>
          </div>
          <div className="flex items-center gap-1">
            {(["stage", "overlay", "headless"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setMode(item)}
                className={`rounded-lg px-2.5 py-1 text-3xs ${
                  mode === item ? "bg-brand/10 text-brand" : "text-ink-muted hover:text-ink"
                }`}
              >
                {item}
              </button>
            ))}
            <Link
              to={routes.fragmentHost}
              className="ml-2 text-3xs text-ink-muted underline-offset-2 hover:text-ink hover:underline"
            >
              宿主协议示例
            </Link>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="导入分片包"
              title="导入分片包"
              className="ml-2 rounded-lg border border-border p-1.5 text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Upload className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => exportArtifact(artifact)}
              aria-label="导出分片包"
              title="导出分片包"
              className="rounded-lg border border-border p-1.5 text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Download className="h-3.5 w-3.5" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              aria-label="导入分片包文件"
              className="sr-only"
              onChange={handleImport}
            />
            <button
              type="button"
              onClick={restart}
              aria-label="重新开始分片"
              className="rounded-lg border border-border p-1.5 text-ink-muted hover:text-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        {importError && (
          <p className="mt-2 text-3xs text-amber-600">导入失败：{importError}</p>
        )}

        {mode === "headless" ? (
          <section className="mt-5 rounded-xl border border-border bg-surface p-4">
            <p className="text-2xs text-ink-muted">
              宿主完全自绘。下面是分片事件流；阅读器不需要知道舞台尺寸。
            </p>
            <pre className="mt-3 max-h-[360px] overflow-auto rounded-lg bg-canvas p-3 text-3xs text-ink-muted">
              {JSON.stringify(log, null, 2)}
            </pre>
          </section>
        ) : (
          <FragmentStage
            mode={mode}
            line={line?.type === "line" ? line : null}
            choice={choice?.type === "choice" ? choice : null}
            background={background}
            portrait={portrait}
            onAdvance={() => consume(bridge.advance())}
            onChoose={(index) => consume(bridge.choose(index))}
            className="mt-5"
            footer={
              finished && (
                <div className="mt-3 rounded-lg border border-amber-300/30 bg-amber-300/10 p-3">
                  <p className="text-xs text-amber-200">出口：{finished.exitId}</p>
                  <pre className="mt-1 max-h-24 overflow-auto text-3xs text-amber-100/70">
                    {JSON.stringify(finished.effects, null, 2)}
                  </pre>
                </div>
              )
            }
          />
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border bg-surface px-3 py-2 text-3xs text-ink-muted">
          <span className="text-ink">分片体检</span>
          <span>包体 {formatBytes(inspection.bytes)}</span>
          <span>
            预算{" "}
            {inspection.budgetBytes ? formatBytes(inspection.budgetBytes) : "未设"}
          </span>
          <span>
            资产 {artifact.manifest.assets?.length ?? 0} 项 · 缺失{" "}
            {inspection.missingAssets.length}
          </span>
          <span className={inspection.issues.length ? "text-amber-600" : "text-ink-muted"}>
            {inspection.issues.length ? `${inspection.issues.length} 个问题` : "通过"}
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between text-3xs text-ink-muted">
          <span>
            当前分片：{artifact.manifest.title} · {artifact.manifest.exits.length} 个出口
          </span>
          <span>{finished ? `已结束：${finished.exitId}` : "事件由 HeadlessFragmentRuntime 投影"}</span>
        </div>
      </div>
    </div>
  );
}
