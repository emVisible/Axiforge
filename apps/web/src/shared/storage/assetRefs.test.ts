import { describe, expect, it } from "vitest";

import { catalogLayerFor, resolveAssetRef } from "./assetRefs";

describe("AXS 资产引用解析", () => {
  it("背景与叠层 id 解析成随包媒体，并带默认图层", () => {
    expect(resolveAssetRef("bg:echo/exterior")).toBe(
      "/media/scenes/echo-shop-exterior.jpg",
    );
    expect(resolveAssetRef("overlay:fog")).toBe("/media/overlays/fog.png");
    expect(catalogLayerFor("overlay:fog")).toBe("mid");
    expect(catalogLayerFor("overlay:rain")).toBe("front");
    expect(catalogLayerFor("bg:echo/memory-cg")).toBe("cg");
    expect(catalogLayerFor("bg:echo/interior")).toBe("back");
  });

  it("音频 id 解析成组/文件，环境声走独立目录", () => {
    expect(resolveAssetRef("audio-group:rain-piano")).toBe("group:rain-piano");
    expect(resolveAssetRef("audio-se:brass-bell")).toBe("/media/audio/bell.mp3");
    expect(resolveAssetRef("audio-amb:rain")).toBe("/media/audio/layers-rain.mp3");
  });

  it("旧路径与未知 id 原样返回，空值保持 null", () => {
    expect(resolveAssetRef("/media/scenes/echo-shop-interior.jpg")).toBe(
      "/media/scenes/echo-shop-interior.jpg",
    );
    expect(resolveAssetRef("assets/abc.mp3")).toBe("assets/abc.mp3");
    expect(resolveAssetRef("audio-group:missing")).toBe("audio-group:missing");
    expect(resolveAssetRef(null)).toBeNull();
    expect(catalogLayerFor("/media/overlays/fog.png")).toBeNull();
  });
});
