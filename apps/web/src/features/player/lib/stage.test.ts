import { describe, expect, it } from "vitest";

import type { Instruction, ItemRef } from "@axiforge/core";

import { EMPTY_STAGE, extractItemSounds, extractOneShots, foldStage } from "./stage";

describe("舞台折叠的资产语义", () => {
  it("目录 id 解析成媒体路径，叠层省略 layer 时用素材自带图层", () => {
    const script: Instruction[] = [
      { op: "bg", image: "bg:echo/exterior" },
      { op: "bg", image: "overlay:fog" },
      { op: "bg", image: "overlay:rain" },
      { op: "bg", image: "bg:echo/memory-cg" },
    ];
    const stage = foldStage(EMPTY_STAGE, script, { animate: false });
    expect(stage.background).toBe("/media/scenes/echo-shop-exterior.jpg");
    expect(stage.midground).toBe("/media/overlays/fog.png");
    expect(stage.foreground).toBe("/media/overlays/rain.png");
    expect(stage.cg).toBe("/media/scenes/echo-memory-cg.jpg");
  });

  it("显式 layer 优先于目录默认层", () => {
    const stage = foldStage(
      EMPTY_STAGE,
      [{ op: "bg", image: "overlay:fog", layer: "back" }],
      { animate: false },
    );
    expect(stage.background).toBe("/media/overlays/fog.png");
    expect(stage.midground).toBeNull();
  });

  it("旧路径原样保留；环境声进独立状态，音效 id 解析成文件", () => {
    const script: Instruction[] = [
      { op: "bg", image: "/media/scenes/echo-shop-counter.jpg" },
      { op: "ambience", track: "audio-amb:rain", volume: 0.4 },
      { op: "se", sound: "audio-se:brass-bell" },
      { op: "bgm", track: "audio-group:rain-piano", loop: true },
    ];
    const stage = foldStage(EMPTY_STAGE, script, { animate: false });
    expect(stage.background).toBe("/media/scenes/echo-shop-counter.jpg");
    expect(stage.ambience).toBe("/media/audio/layers-rain.mp3");
    expect(stage.ambienceVolume).toBe(0.4);
    expect(stage.bgm).toBe("group:rain-piano");
    expect(extractOneShots(script).se).toEqual(["/media/audio/bell.mp3"]);
  });

  it("@item 按名字或 id 找道具，只产出有绑定的事件音", () => {
    const items: ItemRef[] = [
      {
        id: "i1",
        name: "黄铜铃与钥匙",
        soundBindings: { use: "audio-se:brass-bell", pickup: null },
      },
    ];
    const cues = extractItemSounds(
      [
        { op: "item", action: "use", item: "黄铜铃与钥匙" },
        { op: "item", action: "inspect", item: "i1" },
        { op: "item", action: "pickup", item: "i1" },
        { op: "item", action: "drop", item: "不存在" },
      ],
      items,
    );
    expect(cues).toEqual([
      { itemId: "i1", action: "use", sound: "/media/audio/bell.mp3" },
    ]);
  });

  it("@ambience none 停掉环境层", () => {
    const withRain = foldStage(
      EMPTY_STAGE,
      [{ op: "ambience", track: "audio-amb:rain" }],
      { animate: false },
    );
    const stopped = foldStage(withRain, [{ op: "ambience", track: null }], {
      animate: false,
    });
    expect(stopped.ambience).toBeNull();
    expect(stopped.ambienceVolume).toBeNull();
  });
});
