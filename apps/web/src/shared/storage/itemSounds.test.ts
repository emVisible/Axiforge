import { describe, expect, it } from "vitest";

import {
  itemSoundCount,
  itemSoundLabel,
  itemSoundOptions,
  itemSoundSrc,
} from "./itemSounds";

describe("itemSounds", () => {
  it("官方与本机音频都在选项里，标签按 ref 解析", () => {
    const options = itemSoundOptions([
      { id: "custom-1", name: "木门吱呀", ref: "assets/door.mp3" },
    ]);
    expect(options).toEqual(
      expect.arrayContaining([
        { value: "audio-se:brass-bell", label: "黄铜铃", kind: "official" },
        { value: "assets/door.mp3", label: "木门吱呀", kind: "custom" },
      ]),
    );
    expect(itemSoundLabel("audio-se:brass-bell", options)).toBe("黄铜铃");
    expect(itemSoundLabel("assets/door.mp3", options)).toBe("木门吱呀");
    expect(itemSoundLabel("missing", options)).toBe("missing");
  });

  it("只数非空绑定；官方 se ref 能解析到媒体文件", () => {
    expect(itemSoundCount({ pickup: null, use: "audio-se:brass-bell" })).toBe(1);
    expect(itemSoundCount({})).toBe(0);
    expect(itemSoundSrc("audio-se:brass-bell")).toBe("/media/audio/bell.mp3");
  });
});
