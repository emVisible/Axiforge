import { describe, expect, it } from "vitest";
import {
  FRAGMENT_CHANNEL,
  FRAGMENT_PROTOCOL_VERSION,
  fragmentEventMessage,
  hostCommandMessage,
  isFragmentMessage,
  readFragmentEvent,
  readHostCommand,
} from "./protocol";

const ID = "fragment:demo/letter";

const checkpoint = {
  version: 1 as const,
  state: {
    currentBeatId: "open",
    cursor: 1,
    vars: { memory: {}, flags: {}, characters: {}, relationships: {} },
    codex: {},
    completedBeats: [],
    status: "active" as const,
    pendingChoiceLabel: null,
    pendingChoiceTarget: null,
    unlockedAchievements: [],
  },
};

describe("分片宿主协议", () => {
  it("宿主命令往返：start / choose / setMode", () => {
    const start = hostCommandMessage(ID, { type: "start" });
    expect(start).toEqual({
      channel: FRAGMENT_CHANNEL,
      protocol: FRAGMENT_PROTOCOL_VERSION,
      direction: "host-to-fragment",
      fragmentId: ID,
      command: { type: "start" },
    });
    expect(readHostCommand(start, ID)).toEqual({ type: "start" });
    expect(readHostCommand(hostCommandMessage(ID, { type: "choose", index: 1 }), ID)).toEqual({
      type: "choose",
      index: 1,
    });
    expect(
      readHostCommand(hostCommandMessage(ID, { type: "setMode", mode: "overlay" }), ID),
    ).toEqual({ type: "setMode", mode: "overlay" });
    expect(readHostCommand(hostCommandMessage(ID, { type: "resume", checkpoint }), ID)).toEqual({
      type: "resume",
      checkpoint,
    });
    const options = {
      locale: "zh-CN",
      volume: 0.6,
      reducedMotion: true,
      mode: "stage" as const,
    };
    expect(readHostCommand(hostCommandMessage(ID, { type: "start", options }), ID)).toEqual({
      type: "start",
      options,
    });
    expect(
      readHostCommand(hostCommandMessage(ID, { type: "resume", checkpoint, options }), ID),
    ).toEqual({ type: "resume", checkpoint, options });
    expect(
      readHostCommand(
        hostCommandMessage(ID, {
          type: "setEnvironment",
          environment: { reducedMotion: true },
        }),
        ID,
      ),
    ).toEqual({ type: "setEnvironment", environment: { reducedMotion: true } });
  });

  it("拒绝错频道、错方向、错分片和坏命令", () => {
    const valid = hostCommandMessage(ID, { type: "advance" });
    expect(isFragmentMessage(valid)).toBe(true);
    expect(readHostCommand({ ...valid, channel: "other" }, ID)).toBeNull();
    expect(readHostCommand({ ...valid, protocol: 2 }, ID)).toBeNull();
    expect(readHostCommand(valid, "fragment:other")).toBeNull();
    expect(readHostCommand({ ...valid, direction: "fragment-to-host" }, ID)).toBeNull();
    expect(readHostCommand({ ...valid, command: { type: "choose", index: 1.5 } }, ID)).toBeNull();
    expect(readHostCommand({ ...valid, command: { type: "choose", index: -1 } }, ID)).toBeNull();
    expect(readHostCommand({ ...valid, command: { type: "explode" } }, ID)).toBeNull();
    expect(
      readHostCommand(
        { ...valid, command: { type: "resume", checkpoint: { version: 2 } } },
        ID,
      ),
    ).toBeNull();
    for (const options of [
      { volume: 1.5 },
      { volume: -0.1 },
      { mode: "full" },
      { locale: "" },
      { reducedMotion: "yes" },
    ]) {
      expect(readHostCommand({ ...valid, command: { type: "start", options } }, ID)).toBeNull();
    }
    expect(
      readHostCommand(
        { ...valid, command: { type: "setEnvironment", environment: { volume: 2 } } },
        ID,
      ),
    ).toBeNull();
  });

  it("分片事件往返：ready 与 line，不接受宿主命令当事件", () => {
    const ready = fragmentEventMessage(ID, {
      type: "ready",
      fragmentId: ID,
      version: 1,
      modes: ["stage", "headless"],
      capabilities: ["relations"],
    });
    expect(readFragmentEvent(ready, ID)?.type).toBe("ready");
    const line = fragmentEventMessage(ID, {
      type: "line",
      lineId: "open:0",
      beatId: "open",
      characterId: null,
      speaker: "晏纱",
      text: "你来了。",
      voice: null,
      rich: false,
    });
    expect(readFragmentEvent(line, ID)).toMatchObject({ type: "line", lineId: "open:0" });
    const state = fragmentEventMessage(ID, {
      type: "state",
      snapshot: {
        currentBeatId: "open",
        completedBeats: [],
        vars: checkpoint.state.vars,
        status: "active",
      },
      checkpoint,
    });
    expect(readFragmentEvent(state, ID)).toMatchObject({ type: "state" });
    expect(readFragmentEvent(hostCommandMessage(ID, { type: "start" }), ID)).toBeNull();
    expect(readFragmentEvent({ ...ready, event: { type: "unknown" } }, ID)).toBeNull();
  });
});
