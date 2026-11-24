import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { ASSET_CATALOG } from "./assetCatalog";
import { resolveAssetRef } from "./assetRefs";

const PUBLIC = join(import.meta.dirname, "../../../public");

describe("官方资产目录", () => {
  it("ID 唯一，全部有许可证与归属", () => {
    const ids = ASSET_CATALOG.map((asset) => asset.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const asset of ASSET_CATALOG) {
      expect(asset.license).toBe("original");
      expect(asset.attribution).toBe("Axiforge Official");
      expect(asset.pack).toBeTruthy();
      expect(asset.tags.length).toBeGreaterThan(0);
    }
  });

  it("视觉与音频预览指向随包文件；效果都有可插入指令", () => {
    for (const asset of ASSET_CATALOG) {
      if (asset.preview) {
        expect(existsSync(join(PUBLIC, asset.preview)), `${asset.name} 缺预览`).toBe(true);
      }
      if (asset.audio) {
        expect(existsSync(join(PUBLIC, asset.audio)), `${asset.name} 缺音频`).toBe(true);
      }
      if (asset.category === "effect") {
        expect(asset.insert?.kind).toBe("instruction");
      }
    }
  });

  it("分层背景的默认图层与素材职责一致", () => {
    const layerOf = (id: string) => {
      const asset = ASSET_CATALOG.find((a) => a.id === id);
      expect(asset?.insert?.kind).toBe("bg");
      return asset?.insert?.kind === "bg" ? asset.insert.layer : undefined;
    };
    for (const asset of ASSET_CATALOG) {
      if (asset.category !== "background") continue;
      expect(asset.insert?.kind).toBe("bg");
      if (asset.insert?.kind !== "bg") continue;
      const idRef = asset.insert.value;
      expect(idRef.startsWith("bg:") || idRef.startsWith("overlay:")).toBe(true);
      expect(resolveAssetRef(idRef), `${asset.name} 的 id 解不回预览图`).toBe(asset.preview);
    }
    expect(layerOf("bg:echo/memory-cg")).toBe("cg");
    expect(layerOf("overlay:fog")).toBe("mid");
    expect(layerOf("overlay:rain")).toBe("front");
    expect(layerOf("overlay:dust")).toBe("front");
    expect(layerOf("overlay:vignette")).toBe("front");
    expect(layerOf("overlay:light-leak")).toBe("front");
  });

  it("覆盖立绘、背景、音频与效果四类", () => {
    const categories = new Set(ASSET_CATALOG.map((asset) => asset.category));
    expect(categories).toEqual(
      new Set(["sprite", "background", "item", "audio", "effect", "brand"]),
    );
    expect(ASSET_CATALOG.filter((a) => a.category === "sprite")).toHaveLength(9);
    expect(ASSET_CATALOG.filter((a) => a.category === "audio").length).toBeGreaterThanOrEqual(7);
    expect(ASSET_CATALOG.filter((a) => a.category === "effect").length).toBeGreaterThanOrEqual(8);
  });
});
