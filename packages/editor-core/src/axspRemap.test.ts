import { describe, expect, it } from "vitest";
import type { ProjectBundle } from "./storage/records";
import { remapInstructionAssets } from "./axspRemap";

describe("remapInstructionAssets", () => {
  it("把 bg / bgm / se / voice 与封面 ref 换到接收方 ref", () => {
    const bundle = {
      meta: { id: "p", title: "音频", updatedAt: "", coverImage: "assets/cover.png" },
      axsSource: "",
      nodes: [
        {
          id: "n1",
          stageId: null,
          editorData: {},
          narrativeData: {
            script: [
              { op: "bg", image: "assets/bg.png" },
              { op: "bgm", track: "assets/bgm.mp3", loop: true },
              { op: "se", sound: "assets/se.mp3" },
              { op: "voice", sound: "assets/voice.mp3" },
              { op: "say", characterId: "c1", text: "你好" },
            ],
          },
          sortOrder: 0,
        },
      ],
      edges: [],
      scenes: [],
      roles: [],
      assetRefs: [],
    } as unknown as ProjectBundle;

    const mapped = remapInstructionAssets(bundle, {
      "assets/cover.png": "assets/new-cover.png",
      "assets/bg.png": "assets/new-bg.png",
      "assets/bgm.mp3": "assets/new-bgm.mp3",
      "assets/se.mp3": "assets/new-se.mp3",
      "assets/voice.mp3": "assets/new-voice.mp3",
    });
    expect(mapped.meta.coverImage).toBe("assets/new-cover.png");
    expect(mapped.nodes[0]!.narrativeData.script).toMatchObject([
      { op: "bg", image: "assets/new-bg.png" },
      { op: "bgm", track: "assets/new-bgm.mp3" },
      { op: "se", sound: "assets/new-se.mp3" },
      { op: "voice", sound: "assets/new-voice.mp3" },
      { op: "say", characterId: "c1" },
    ]);
  });

  it("空映射原样返回，/media 直链不在映射里时保持", () => {
    const bundle = { meta: { coverImage: "/media/bg.jpg" }, nodes: [], edges: [], scenes: [], roles: [], axsSource: "", assetRefs: [] } as unknown as ProjectBundle;
    expect(remapInstructionAssets(bundle, {})).toBe(bundle);
  });
});
