import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, RotateCcw } from "lucide-react";
import {
  isFragmentCheckpoint,
  type FragmentCheckpoint,
  type FragmentMode,
} from "@axiforge/core";
import { routes } from "@/shared/lib/routes";
import { echoFragment } from "./echoFragment";
import { FragmentHostClient } from "./fragmentHostClient";
import type { FragmentProtocolEvent } from "./protocol";

const CHECKPOINT_KEY = `axiforge:fragment-checkpoint:${echoFragment.manifest.fragmentId}`;

function readCheckpoint(): FragmentCheckpoint | null {
  try {
    const raw = localStorage.getItem(CHECKPOINT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isFragmentCheckpoint(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function storeCheckpoint(checkpoint: FragmentCheckpoint): boolean {
  try {
    localStorage.setItem(CHECKPOINT_KEY, JSON.stringify(checkpoint));
    return true;
  } catch {
    // 宿主存储不可用时仍允许继续游玩
    return false;
  }
}

function clearCheckpoint(): void {
  try {
    localStorage.removeItem(CHECKPOINT_KEY);
  } catch {
    // 同上
  }
}

export default function FragmentHostPage() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const clientRef = useRef<FragmentHostClient | null>(null);
  const logRef = useRef<HTMLPreElement>(null);
  const [generation, setGeneration] = useState(0);
  const [mode, setMode] = useState<FragmentMode>("stage");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [events, setEvents] = useState<FragmentProtocolEvent[]>([]);
  const [hasCheckpoint, setHasCheckpoint] = useState(() => Boolean(readCheckpoint()));

  const sendInitial = (client: FragmentHostClient) => {
    const checkpoint = readCheckpoint();
    const options = { locale: "zh-CN", reducedMotion };
    if (checkpoint?.state.status === "active") {
      client.resume(checkpoint, options);
    } else {
      if (checkpoint) clearCheckpoint();
      client.start(options);
    }
  };

  const connect = () => {
    const frame = iframeRef.current?.contentWindow;
    if (!frame) return;
    clientRef.current?.dispose();
    const client = new FragmentHostClient({
      fragmentId: echoFragment.manifest.fragmentId,
      frameWindow: frame,
    });
    clientRef.current = client;
    client.subscribe((event) => {
      setEvents((current) => {
        if (event.type === "ready" && current.some((item) => item.type === "ready")) {
          return current;
        }
        return [...current, event];
      });
      if (event.type === "ready") sendInitial(client);
      if (event.type === "state") {
        setHasCheckpoint(storeCheckpoint(event.checkpoint));
      }
      if (event.type === "exit") {
        clearCheckpoint();
        setHasCheckpoint(false);
      }
    });
    sendInitial(client);
  };

  useEffect(() => () => clientRef.current?.dispose(), []);
  useEffect(() => {
    const node = logRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [events]);

  const restart = () => {
    clearCheckpoint();
    setHasCheckpoint(false);
    setEvents([]);
    setMode("stage");
    setGeneration((current) => current + 1);
  };
  const changeMode = (next: FragmentMode) => {
    setMode(next);
    clientRef.current?.setMode(next);
  };
  const changeReducedMotion = (next: boolean) => {
    setReducedMotion(next);
    clientRef.current?.setEnvironment({ reducedMotion: next });
  };

  const last = [...events].reverse().find((event) => event.type !== "state");
  const connected = events.length > 0;

  return (
    <div className="min-h-screen bg-canvas p-6">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-medium text-ink">分片宿主</h1>
            <p className="mt-1 text-2xs text-ink-muted">
              iframe 内是分片；推进、选项与模式全部经 postMessage 发给分片，出口由事件返回。
            </p>
            <p className="mt-1 text-3xs text-ink-muted">
              {hasCheckpoint
                ? "检查点已保存：刷新页面会从上次暂停恢复。"
                : "暂停时自动保存检查点，出口后清除。"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to={routes.fragmentSandbox}
              className="text-3xs text-ink-muted underline-offset-2 hover:text-ink hover:underline"
            >
              返回分片沙盒
            </Link>
            <button
              type="button"
              onClick={restart}
              className="flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-3xs text-ink-muted hover:text-ink"
            >
              <RotateCcw className="h-3 w-3" /> 重新开始
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            <div className="flex items-center gap-1">
              {(["stage", "overlay", "headless"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  disabled={!connected}
                  onClick={() => changeMode(item)}
                  className={`rounded-lg px-2.5 py-1 text-3xs disabled:opacity-40 ${
                    mode === item ? "bg-brand/10 text-brand" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {item}
                </button>
              ))}
              <label className="ml-2 flex items-center gap-1 text-3xs text-ink-muted">
                <input
                  type="checkbox"
                  checked={reducedMotion}
                  onChange={(event) => changeReducedMotion(event.target.checked)}
                  className="accent-brand"
                />
                减少动效
              </label>
            </div>
            <iframe
              key={generation}
              ref={iframeRef}
              title="分片嵌入"
              src={routes.fragmentEmbed}
              onLoad={connect}
              className="mt-2 aspect-video w-full rounded-2xl border border-border bg-black"
            />
            <div className="mt-3 rounded-xl border border-border bg-surface p-4">
              <p className="text-3xs text-ink-muted">宿主控制</p>
              {!last && <p className="mt-2 text-xs text-ink-muted">等待分片就绪…</p>}
              {last?.type === "ready" && (
                <p className="mt-2 text-xs text-ink-muted">已连接，等待第一行…</p>
              )}
              {connected && (
                <button
                  type="button"
                  disabled={last?.type !== "line"}
                  onClick={() => clientRef.current?.advance()}
                  className="mt-2 flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs text-ink hover:bg-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40"
                >
                  继续 <ArrowRight className="h-3 w-3" />
                </button>
              )}
              {last?.type === "choice" && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {last.options.map((option) => (
                    <button
                      key={option.index}
                      type="button"
                      disabled={option.disabled}
                      onClick={() => clientRef.current?.choose(option.index)}
                      className="rounded-lg border border-border px-3 py-1.5 text-xs text-ink hover:bg-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-40"
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
              {last?.type === "exit" && (
                <div className="mt-2 rounded-lg border border-amber-300/30 bg-amber-300/10 p-3">
                  <p className="text-xs text-amber-200">出口：{last.exitId}</p>
                  <pre className="mt-1 max-h-24 overflow-auto text-3xs text-amber-100/70">
                    {JSON.stringify(last.effects, null, 2)}
                  </pre>
                </div>
              )}
              {last?.type === "wait" && (
                <p className="mt-2 text-xs text-ink-muted">分片等待 {last.ms}ms；宿主决定何时继续。</p>
              )}
            </div>
          </div>

          <section className="rounded-xl border border-border bg-surface p-4">
            <p className="text-3xs text-ink-muted">事件流（postMessage）</p>
            <pre
              ref={logRef}
              className="mt-2 max-h-[420px] overflow-auto text-3xs text-ink-muted"
            >
              {JSON.stringify(events, null, 2)}
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
}
