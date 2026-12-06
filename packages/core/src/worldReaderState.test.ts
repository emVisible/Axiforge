import { describe, expect, it } from "vitest";

import {
  emptyWorldReaderState,
  knownPinsOf,
  normalizeWorldReaderState,
  withKnownPins,
} from "./worldReaderState";

describe("worldReaderState", () => {
  it("空状态不带任何地图记录", () => {
    const state = emptyWorldReaderState("world:a");
    expect(state).toEqual({ version: 1, worldId: "world:a", known: {} });
    expect(knownPinsOf(state, "map:city")).toEqual([]);
  });

  it("写入一张图不影响其它地图；空集合等于清掉这张图", () => {
    let state = emptyWorldReaderState("world:a");
    state = withKnownPins(state, "map:city", ["pin:1", "pin:2", "pin:1"]);
    state = withKnownPins(state, "map:shop", ["pin:9"]);
    expect(state.known).toEqual({ "map:city": ["pin:1", "pin:2"], "map:shop": ["pin:9"] });

    state = withKnownPins(state, "map:city", []);
    expect(state.known).toEqual({ "map:shop": ["pin:9"] });
    expect(knownPinsOf(state, "map:city")).toEqual([]);
  });

  it("归一化：去重、去空、丢非字符串、丢空地图键", () => {
    const state = normalizeWorldReaderState(
      {
        version: 1,
        worldId: "world:a",
        known: {
          "map:city": ["pin:1", "pin:1", "  ", 7, null, " pin:2 "],
          "  ": ["pin:3"],
          "map:shop": "not-an-array",
          "map:empty": [],
        },
      },
      "world:a",
    );
    expect(state?.known).toEqual({ "map:city": ["pin:1", "pin:2"] });
  });

  it("身份不符或形状不对一律判坏，不替调用方猜", () => {
    expect(normalizeWorldReaderState(null, "world:a")).toBeNull();
    expect(normalizeWorldReaderState([], "world:a")).toBeNull();
    expect(normalizeWorldReaderState("x", "world:a")).toBeNull();
    expect(normalizeWorldReaderState({ worldId: "world:b", known: {} }, "world:a")).toBeNull();
    expect(normalizeWorldReaderState({ worldId: "  ", known: {} }, "  ")).toBeNull();
    expect(normalizeWorldReaderState({ worldId: "", known: {} }, "")).toBeNull();
  });

  it("known 缺失或不是对象时退化成空记录，而不是判坏", () => {
    expect(normalizeWorldReaderState({ worldId: "world:a" }, "world:a")).toEqual(
      emptyWorldReaderState("world:a"),
    );
    expect(normalizeWorldReaderState({ worldId: "world:a", known: 3 }, "world:a")).toEqual(
      emptyWorldReaderState("world:a"),
    );
  });
});
