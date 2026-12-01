import { applyEffects, cloneVariables } from "./conditions";
import { choose, proceed, restore, start, type RuntimeState, type StoryView } from "./engine";
import type { Effect, RuntimeVariables, StoryPackage } from "./ir";

export type FragmentMode = "stage" | "overlay" | "headless";

export interface FragmentExitEffects {
  readonly flags?: Readonly<Record<string, unknown>>;
  readonly memory?: Readonly<Record<string, unknown>>;
  readonly relations?: Readonly<Record<string, unknown>>;
}

export interface FragmentExit {
  readonly id: string;
  readonly label?: string;
  /** 匹配到达的 Beat id；缺省时按 endingLabel 匹配 */
  readonly beatId?: string;
  readonly endingLabel?: string;
  readonly effects?: FragmentExitEffects;
}

export interface FragmentManifest {
  readonly fragmentId: string;
  readonly version: number;
  readonly title: string;
  /** Beat id 或 `beat:<id>` */
  readonly entry: string;
  readonly exits: readonly FragmentExit[];
  readonly inputs?: {
    readonly flags?: readonly string[];
    readonly relations?: readonly string[];
    readonly devices?: readonly string[];
    readonly locales?: readonly string[];
  };
  readonly capabilities?: readonly string[];
  readonly assets?: readonly string[];
  readonly presentation?: {
    readonly modes?: readonly FragmentMode[];
    readonly skin?: string;
  };
  readonly save?: {
    readonly mode?: "host" | "none";
    readonly snapshot?: readonly ("flags" | "memory" | "relations")[];
  };
  readonly budget?: {
    readonly bytes?: number;
    readonly durationSec?: number;
  };
}

export type FragmentEvent =
  | {
      readonly type: "line";
      readonly lineId: string;
      readonly beatId: string | null;
      readonly characterId: string | null;
      readonly speaker: string | null;
      readonly text: string;
      readonly voice: string | null;
      readonly rich: boolean;
    }
  | {
      readonly type: "choice";
      readonly beatId: string | null;
      readonly options: readonly { index: number; label: string; disabled: boolean }[];
    }
  | { readonly type: "wait"; readonly ms: number }
  | {
      readonly type: "exit";
      readonly exitId: string;
      readonly effects: FragmentExitEffects;
      readonly snapshot: FragmentSnapshot;
    }
  | { readonly type: "error"; readonly code: string; readonly detail: string };

export interface FragmentSnapshot {
  readonly currentBeatId: string | null;
  readonly completedBeats: readonly string[];
  readonly vars: RuntimeVariables;
  readonly status: "active" | "ended";
}

/** 宿主保存的运行时检查点；对宿主是不透明 JSON，只在同一分片版本内恢复。 */
export interface FragmentCheckpoint {
  readonly version: 1;
  readonly state: RuntimeState;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

export function isFragmentCheckpoint(value: unknown): value is FragmentCheckpoint {
  if (!isRecord(value) || value.version !== 1) return false;
  const state = value.state;
  if (!isRecord(state)) return false;
  if (state.currentBeatId !== null && typeof state.currentBeatId !== "string") return false;
  if (
    typeof state.cursor !== "number" ||
    !Number.isInteger(state.cursor) ||
    state.cursor < 0
  ) {
    return false;
  }
  if (state.status !== "active" && state.status !== "ended") return false;
  if (
    !Array.isArray(state.completedBeats) ||
    !state.completedBeats.every((id) => typeof id === "string")
  ) {
    return false;
  }
  const vars = state.vars;
  if (!isRecord(vars)) return false;
  return (["memory", "flags", "characters", "relationships"] as const).every(
    (key) => isRecord(vars[key]),
  );
}

const BEAT_PREFIX = /^beat:/;

export function fragmentBeatId(ref: string): string {
  return ref.replace(BEAT_PREFIX, "");
}


function findExit(
  manifest: FragmentManifest,
  story: StoryPackage,
  view: StoryView,
): FragmentExit | null {
  const beatId = view.beatId;
  const beat = story.beats.find((item) => item.id === beatId);
  return (
    manifest.exits.find((exit) => exit.beatId === beatId) ??
    manifest.exits.find(
      (exit) => exit.endingLabel && beat?.endingLabel === exit.endingLabel,
    ) ??
    null
  );
}

function exitEffectsAsEffects(effects: FragmentExitEffects | undefined): Effect[] {
  if (!effects) return [];
  const out: Effect[] = [];
  for (const [key, value] of Object.entries(effects.flags ?? {})) {
    out.push({ type: "flag", key, value });
  }
  for (const [key, value] of Object.entries(effects.memory ?? {})) {
    out.push({ type: "memory", key, value });
  }
  for (const [key, value] of Object.entries(effects.relations ?? {})) {
    out.push({ type: "relationship", key, value });
  }
  return out;
}

/** 分片契约告警；空数组表示可以进入宿主。 */
export function validateFragmentManifest(
  manifest: FragmentManifest,
  story?: StoryPackage,
): string[] {
  const issues: string[] = [];
  if (!manifest.fragmentId.trim()) issues.push("fragmentId 不能为空");
  if (!Number.isInteger(manifest.version) || manifest.version < 1) {
    issues.push("version 必须是正整数");
  }
  if (!manifest.title.trim()) issues.push("title 不能为空");
  if (!manifest.entry.trim()) issues.push("entry 不能为空");
  if (manifest.exits.length === 0) issues.push("分片至少需要一个 exit");
  const ids = new Set<string>();
  for (const exit of manifest.exits) {
    if (!exit.id.trim()) issues.push("exit id 不能为空");
    if (ids.has(exit.id)) issues.push(`exit id 重复：${exit.id}`);
    ids.add(exit.id);
    if (!exit.beatId && !exit.endingLabel) {
      issues.push(`exit「${exit.id}」没有 beatId 或 endingLabel，宿主无法判断出口`);
    }
  }
  if (story) {
    const beatIds = new Set(story.beats.map((beat) => beat.id));
    const entryId = fragmentBeatId(manifest.entry);
    if (!beatIds.has(entryId)) issues.push(`entry Beat 不存在：${entryId}`);
    for (const exit of manifest.exits) {
      if (exit.beatId && !beatIds.has(exit.beatId)) {
        issues.push(`exit「${exit.id}」指向不存在的 Beat：${exit.beatId}`);
      }
    }
  }
  return issues;
}

function snapshotOf(state: RuntimeState): FragmentSnapshot {
  return {
    currentBeatId: state.currentBeatId,
    completedBeats: [...state.completedBeats],
    vars: cloneVariables(state.vars),
    status: state.status,
  };
}

/**
 * Headless presenter：只把引擎的暂停点翻译成宿主事件。
 * 宿主负责字体、打字机、历史、自动播放与存档。
 */
export class HeadlessFragmentRuntime {
  private readonly story: StoryPackage;
  private readonly manifest: FragmentManifest;
  private state: RuntimeState;
  private view: StoryView;

  constructor(
    story: StoryPackage,
    manifest: FragmentManifest,
    options: { checkpoint?: FragmentCheckpoint } = {},
  ) {
    const issues = validateFragmentManifest(manifest, story);
    if (issues.length > 0) {
      throw new Error(`分片契约不合法：${issues.join("；")}`);
    }
    if (options.checkpoint && !isFragmentCheckpoint(options.checkpoint)) {
      throw new Error("分片检查点不合法");
    }
    if (options.checkpoint?.state.status === "ended") {
      throw new Error("分片检查点已结束");
    }
    this.story = { ...story, startBeatId: fragmentBeatId(manifest.entry) };
    this.manifest = manifest;
    const started = options.checkpoint
      ? restore(this.story, options.checkpoint.state)
      : start(this.story);
    this.state = started.state;
    this.view = started.view;
  }

  get snapshot(): FragmentSnapshot {
    return snapshotOf(this.state);
  }

  checkpoint(): FragmentCheckpoint {
    return {
      version: 1,
      state: JSON.parse(JSON.stringify(this.state)) as RuntimeState,
    };
  }

  /** 返回当前暂停点对应的事件；exit 时同时带上宿主可写回的状态快照。 */
  events(): FragmentEvent[] {
    const view = this.view;
    if (view.waiting === "end") {
      const exit = findExit(this.manifest, this.story, view);
      if (!exit) {
        return [{
          type: "error",
          code: "exit_not_mapped",
          detail: "到达了没有声明出口的 Beat",
        }];
      }
      const applied = applyEffects(
        this.state.vars,
        exitEffectsAsEffects(exit.effects),
      );
      return [{
        type: "exit",
        exitId: exit.id,
        effects: exit.effects ?? {},
        snapshot: {
          ...snapshotOf(this.state),
          vars: applied,
          status: "ended",
        },
      }];
    }
    if (view.waiting === "say" && view.line) {
      return [{
        type: "line",
        lineId: `${view.beatId ?? "beat"}:${this.state.cursor}`,
        beatId: view.beatId,
        characterId: view.line.characterId ?? null,
        speaker: view.line.speaker ?? null,
        text: view.line.text,
        voice: view.line.voice ?? null,
        rich: Boolean(view.line.rich),
      }];
    }
    if (view.waiting === "choice") {
      return [{
        type: "choice",
        beatId: view.beatId,
        options: (view.choices ?? []).map((choice) => ({
          index: choice.index,
          label: choice.label,
          disabled: choice.disabled,
        })),
      }];
    }
    if (view.waiting === "wait") {
      return [{ type: "wait", ms: view.waitMs ?? 0 }];
    }
    return [];
  }

  advance(): FragmentEvent[] {
    if (this.view.waiting === "end") return this.events();
    const next = proceed(this.story, this.state);
    this.state = next.state;
    this.view = next.view;
    return this.events();
  }

  choose(index: number): FragmentEvent[] {
    const next = choose(this.story, this.state, index);
    this.state = next.state;
    this.view = next.view;
    return this.events();
  }
}
