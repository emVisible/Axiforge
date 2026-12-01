import { describe, expect, it } from "vitest";
import {
  HeadlessFragmentRuntime,
  isFragmentCheckpoint,
  validateFragmentManifest,
  type FragmentManifest,
} from "./fragment";
import type { StoryPackage } from "./ir";

const story: StoryPackage = {
  irVersion: 1,
  projectId: "fragment-demo",
  title: "分片",
  startBeatId: "intro",
  characters: [{ id: "c1", name: "晏纱" }],
  scenes: [],
  transitions: [
    { from: "intro", to: "good", label: "读" },
    { from: "intro", to: "bad", label: "忽略" },
  ],
  beats: [
    {
      id: "intro",
      script: [
        { op: "say", characterId: "c1", text: "你来了。" },
        { op: "choice", options: [{ label: "读", to: "good" }, { label: "忽略", to: "bad" }] },
      ],
    },
    { id: "good", script: [{ op: "say", characterId: "c1", text: "信里写着…" }], isEnding: true, endingLabel: "读" },
    { id: "bad", script: [{ op: "narration", text: "你把信收了起来。" }], isEnding: true, endingLabel: "忽略" },
  ],
};

const manifest: FragmentManifest = {
  fragmentId: "fragment:demo/letter",
  version: 1,
  title: "旧店来信",
  entry: "beat:intro",
  exits: [
    { id: "read", beatId: "good", endingLabel: "读", effects: { flags: { read_letter: true }, relations: { "c1.player.trust": 1 } } },
    { id: "ignored", beatId: "bad" },
  ],
  capabilities: ["headless", "relations"],
  presentation: { modes: ["headless", "overlay"] },
};

describe("可嵌入分片契约", () => {
  it("校验入口/出口/版本；缺映射出口要报清楚", () => {
    expect(validateFragmentManifest(manifest, story)).toEqual([]);
    const bad = {
      ...manifest,
      entry: "beat:missing",
      exits: [{ id: "x" }],
    };
    const issues = validateFragmentManifest(bad, story);
    expect(issues.some((issue) => issue.includes("entry Beat"))).toBe(true);
    expect(issues.some((issue) => issue.includes("宿主无法判断出口"))).toBe(true);
  });

  it("校验重复出口、缺入口/缺版本与不存在的 Beat；wait 事件可投影", () => {
    const issues = validateFragmentManifest(
      { ...manifest, fragmentId: " ", title: "", version: 0, entry: "", exits: [{ id: "x" }, { id: "x", beatId: "ghost" }] },
      story,
    );
    expect(issues.some((issue) => issue.includes("fragmentId"))).toBe(true);
    expect(issues.some((issue) => issue.includes("title"))).toBe(true);
    expect(issues.some((issue) => issue.includes("version"))).toBe(true);
    expect(issues.some((issue) => issue.includes("entry"))).toBe(true);
    expect(issues.some((issue) => issue.includes("重复"))).toBe(true);
    expect(issues.some((issue) => issue.includes("不存在的 Beat"))).toBe(true);

    const waitStory: StoryPackage = {
      ...story,
      beats: [{ id: "intro", script: [{ op: "wait", ms: 250 }] }],
      transitions: [],
    };
    const runtime = new HeadlessFragmentRuntime(waitStory, {
      ...manifest,
      exits: [{ id: "end", beatId: "intro" }],
    });
    expect(runtime.events()[0]).toEqual({ type: "wait", ms: 250 });
  });

  it("exit 可按 endingLabel 匹配；无 beatId 也能从结局出口离开", () => {
    const runtime = new HeadlessFragmentRuntime(story, {
      ...manifest,
      exits: [{ id: "read", endingLabel: "读", effects: { memory: { letter: "read" } } }],
    });
    runtime.advance();
    runtime.choose(0);
    const exit = runtime.advance()[0];
    expect(exit).toMatchObject({ type: "exit", exitId: "read" });
    if (exit.type === "exit") {
      expect(exit.snapshot.vars.memory.letter).toBe("read");
    }
  });

  it("headless：line → choice → exit，exit effects 写进快照", () => {
    const runtime = new HeadlessFragmentRuntime(story, manifest);
    expect(runtime.events()[0]).toMatchObject({ type: "line", speaker: "晏纱", text: "你来了。" });
    expect(runtime.advance()[0]).toMatchObject({ type: "choice", options: [{ label: "读" }, { label: "忽略" }] });
    expect(runtime.choose(0)[0]).toMatchObject({ type: "line", text: "信里写着…" });
    const exit = runtime.advance()[0];
    expect(exit).toMatchObject({
      type: "exit",
      exitId: "read",
      snapshot: { status: "ended" },
    });
    if (exit.type === "exit") {
      expect(exit.effects).toMatchObject({ flags: { read_letter: true } });
      expect(exit.snapshot.vars.flags.read_letter).toBe(true);
      expect(exit.snapshot.vars.relationships.c1?.player?.trust).toBe(1);
    }
  });

  it("没有匹配出口时给 error，而不是伪造一个 exit", () => {
    const runtime = new HeadlessFragmentRuntime(story, {
      ...manifest,
      exits: [{ id: "only", beatId: "bad" }],
    });
    runtime.advance();
    runtime.choose(0);
    expect(runtime.advance()[0]).toMatchObject({ type: "error", code: "exit_not_mapped" });
  });

  it("checkpoint 可从 choice 暂停点恢复，选择与出口不丢", () => {
    const first = new HeadlessFragmentRuntime(story, manifest);
    first.advance();
    const checkpoint = first.checkpoint();
    expect(isFragmentCheckpoint(checkpoint)).toBe(true);

    const resumed = new HeadlessFragmentRuntime(story, manifest, { checkpoint });
    expect(resumed.events()[0]).toMatchObject({
      type: "choice",
      options: [{ label: "读" }, { label: "忽略" }],
    });
    expect(resumed.choose(0)[0]).toMatchObject({ type: "line", text: "信里写着…" });
    expect(resumed.advance()[0]).toMatchObject({ type: "exit", exitId: "read" });
  });

  it("坏检查点被拒绝，不悄悄从头开始", () => {
    const base = new HeadlessFragmentRuntime(story, manifest).checkpoint();
    const bad = { version: 1, state: { cursor: -1 } };
    const cases: unknown[] = [
      bad,
      null,
      {},
      { version: 2, state: base.state },
      { version: 1, state: null },
      { version: 1, state: { ...base.state, currentBeatId: 3 } },
      { version: 1, state: { ...base.state, cursor: 1.5 } },
      { version: 1, state: { ...base.state, status: "done" } },
      { version: 1, state: { ...base.state, completedBeats: [1] } },
      { version: 1, state: { ...base.state, vars: null } },
      { version: 1, state: { ...base.state, vars: { memory: {}, flags: {}, characters: {} } } },
    ];
    for (const value of cases) expect(isFragmentCheckpoint(value)).toBe(false);
    expect(
      () =>
        new HeadlessFragmentRuntime(story, manifest, {
          checkpoint: bad as never,
        }),
    ).toThrow("检查点");
    expect(
      () =>
        new HeadlessFragmentRuntime(story, manifest, {
          checkpoint: { ...base, state: { ...base.state, status: "ended" } },
        }),
    ).toThrow("已结束");
  });
});
