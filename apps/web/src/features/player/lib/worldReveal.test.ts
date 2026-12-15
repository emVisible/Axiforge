import { MemoryStorageProvider } from "@axiforge/editor-core";
import {
  defaultWorldLens,
  emptyWorldV2,
  type WorldDocumentV2,
  type WorldMapV2,
} from "@axiforge/core";
import { describe, expect, it } from "vitest";
import { createWorldRevealTracker, onWorldReveal } from "./worldReveal";

function worldWithPins(): WorldDocumentV2 {
  const lens = defaultWorldLens();
  const map: WorldMapV2 = {
    id: "map:town",
    title: "镇子",
    scale: "city",
    parentMapId: null,
    variantOf: null,
    image: null,
    source: "blank",
    defaultZoom: 1,
    lenses: [lens],
    activeLensId: lens.id,
    pins: [
      { id: "pin:a", entityId: "ent:a", x: 0.2, y: 0.2, visibility: "reader" },
      { id: "pin:b", entityId: "ent:b", x: 0.6, y: 0.6, visibility: "reader" },
    ],
    routes: [{ id: "route:1", fromPinId: "pin:a", toPinId: "pin:b", kind: "road" }],
  };
  return {
    ...emptyWorldV2("揭示范"),
    id: "world:reveal",
    entities: [
      { id: "ent:a", kind: "place", name: "灯塔", summary: "" },
      { id: "ent:b", kind: "place", name: "码头", summary: "" },
    ],
    maps: [map],
  };
}

async function seeded() {
  const provider = new MemoryStorageProvider();
  const world = worldWithPins();
  const saved = await provider.worldLibrary.save(world);
  if (!saved.ok) throw new Error("world save failed");
  const project = await provider.createProject({ title: "揭示范作品" });
  if (!project.ok) throw new Error("create failed");
  const bound = await provider.worldLibrary.bindProject(world.id, project.data.id);
  if (!bound.ok) throw new Error("bind failed");
  return { provider, world, projectId: project.data.id };
}

describe("播放器世界揭示器", () => {
  it("@map goto 实体名：点亮它和读者视野内的相邻地点，并写进世界读层", async () => {
    const { provider, world, projectId } = await seeded();
    const tracker = await createWorldRevealTracker(provider, projectId);
    if (!tracker) throw new Error("绑定了世界却没建出追踪器");

    // 相邻地点要各自到达才会被揭示？——这里走的是 revealedBy：一端到达即点亮对端
    tracker.handle([{ op: "map", action: "goto", target: "灯塔" }]);
    await tracker.flush();

    const state = await provider.worldLibrary.loadReaderState(world.id);
    if (!state.ok) throw new Error("读者状态没落库");
    expect([...(state.data.known["map:town"] ?? [])].sort()).toEqual(["pin:a", "pin:b"]);
  });

  it("非 @map 指令、以及没命中的目标：不写读者状态", async () => {
    const { provider, world, projectId } = await seeded();
    const tracker = await createWorldRevealTracker(provider, projectId);
    if (!tracker) throw new Error("缺追踪器");

    tracker.handle([{ op: "say", text: "走吧" }]);
    tracker.handle([{ op: "map", action: "goto", target: "并不存在的地方" }]);
    await tracker.flush();

    const state = await provider.worldLibrary.loadReaderState(world.id);
    expect(state.ok).toBe(false);
  });

  it("没绑定世界的作品：不建追踪器（而不是建一个什么都不做的）", async () => {
    const provider = new MemoryStorageProvider();
    const project = await provider.createProject({ title: "无世界" });
    if (!project.ok) throw new Error("create failed");
    expect(await createWorldRevealTracker(provider, project.data.id)).toBeNull();
  });

  it("连续两帧指令不会互相覆盖（写入排队）", async () => {
    const { provider, world, projectId } = await seeded();
    const tracker = await createWorldRevealTracker(provider, projectId);
    if (!tracker) throw new Error("缺追踪器");

    tracker.handle([{ op: "map", action: "unlock", target: "pin:a" }]);
    tracker.handle([{ op: "map", action: "goto", target: "pin:b" }]);
    await tracker.flush();

    const state = await provider.worldLibrary.loadReaderState(world.id);
    if (!state.ok) throw new Error("读者状态没落库");
    expect([...(state.data.known["map:town"] ?? [])].sort()).toEqual(["pin:a", "pin:b"]);
  });
});

describe("揭示通知（面板开着时也要跟着亮）", () => {
  it("落库成功才通知，载荷是世界 id；没命中不通知", async () => {
    const { provider, world, projectId } = await seeded();
    const seen: string[] = [];
    const off = onWorldReveal((id) => seen.push(id));
    try {
      const tracker = await createWorldRevealTracker(provider, projectId);
      if (!tracker) throw new Error("缺追踪器");

      tracker.handle([{ op: "map", action: "goto", target: "并不存在的地方" }]);
      await tracker.flush();
      expect(seen).toEqual([]);

      tracker.handle([{ op: "map", action: "goto", target: "灯塔" }]);
      await tracker.flush();
      expect(seen).toEqual([world.id]);
    } finally {
      off();
    }
  });
});
