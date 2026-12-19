import { describe, expect, it } from "vitest";
import { zipSync } from "fflate";
import {
  createWorldArtifact,
  defaultWorldLens,
  emptyWorldV2,
  serializeWorldArtifact,
  type WorldDocumentV2,
} from "@axiforge/core";
import type { StorageError } from "./storage/types";
import { packAxworld, unpackWorldArchive } from "./worldArchive";

function detailOf(error: StorageError): string {
  return error.code === "not_found" ? error.code : error.detail;
}

function worldWithImage(): WorldDocumentV2 {
  const lens = defaultWorldLens();
  return {
    ...emptyWorldV2("雾港"),
    id: "world:archive",
    maps: [
      {
        id: "map:world",
        title: "总图",
        scale: "world",
        parentMapId: null,
        variantOf: null,
        image: "assets/pic.png",
        source: "upload",
        defaultZoom: 1,
        lenses: [lens],
        activeLensId: lens.id,
        pins: [],
        routes: [],
      },
    ],
  };
}

const encode = (text: string) => new TextEncoder().encode(text);

describe(".axworld 世界包容器", () => {
  it("打包 → 解包：世界文档一致，只收本地素材，缺失清单条目可核对", () => {
    const artifact = createWorldArtifact(worldWithImage());
    const bytes = new Uint8Array([137, 80, 78, 71, 1, 2, 3]);
    const packed = packAxworld({
      artifact,
      assets: {
        "assets/pic.png": bytes,
        "/uploads/remote.png": new Uint8Array([9]),
      },
      exportedAt: "2026-12-19T00:00:00.000Z",
    });
    if (!packed.ok) throw new Error(`打包失败：${packed.error.code}`);
    // zip 魔数
    expect([...packed.data.slice(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04]);

    const unpacked = unpackWorldArchive(packed.data);
    if (!unpacked.ok) throw new Error(`解包失败：${detailOf(unpacked.error)}`);
    expect(unpacked.data.manifest).toEqual({
      format: "axworld",
      version: 1,
      world: "world:archive",
      title: "雾港",
      exportedAt: "2026-12-19T00:00:00.000Z",
      assets: ["assets/pic.png"],
    });
    expect(unpacked.data.artifact.world).toEqual(artifact.world);
    expect([...unpacked.data.assets["assets/pic.png"]!]).toEqual([...bytes]);
    expect(unpacked.data.assets["/uploads/remote.png"]).toBeUndefined();
  });

  it("旧 JSON 包（文本或 UTF-8 字节）仍可读，不解出素材", () => {
    const text = serializeWorldArtifact(createWorldArtifact(worldWithImage()));
    for (const input of [text, encode(text)]) {
      const unpacked = unpackWorldArchive(input);
      if (!unpacked.ok) throw new Error(`旧包应可读：${detailOf(unpacked.error)}`);
      expect(unpacked.data.artifact.world.title).toBe("雾港");
      expect(unpacked.data.manifest.assets).toEqual([]);
      expect(Object.keys(unpacked.data.assets)).toEqual([]);
    }
  });

  it("坏包显式判 corrupted：非 JSON 字节 / 缺 manifest / 清单缺素材 / 非法素材路径", () => {
    const worldBytes = encode(serializeWorldArtifact(createWorldArtifact(worldWithImage())));
    const manifest = (assets: string[]) =>
      encode(
        JSON.stringify({ format: "axworld", version: 1, world: "world:archive", title: "雾港", exportedAt: "", assets }),
      );

    const notJson = unpackWorldArchive(new Uint8Array([1, 2, 3, 4]));
    expect(notJson.ok).toBe(false);
    if (!notJson.ok) expect(notJson.error.code).toBe("corrupted");

    const noManifest = unpackWorldArchive(zipSync({ "world.json": worldBytes }));
    expect(noManifest.ok).toBe(false);
    if (!noManifest.ok) expect(detailOf(noManifest.error)).toContain("manifest");

    const missingAsset = unpackWorldArchive(
      zipSync({ "manifest.json": manifest(["assets/missing.png"]), "world.json": worldBytes }),
    );
    expect(missingAsset.ok).toBe(false);
    if (!missingAsset.ok) expect(detailOf(missingAsset.error)).toContain("清单缺素材");

    const badPath = unpackWorldArchive(
      zipSync({ "manifest.json": manifest(["../evil.png"]), "world.json": worldBytes }),
    );
    expect(badPath.ok).toBe(false);
    if (!badPath.ok) expect(detailOf(badPath.error)).toContain("不合法素材路径");
  });
});

describe(".axworld 容器：畸形形状的兜底分支", () => {
  const worldBytes = encode(serializeWorldArtifact(createWorldArtifact(worldWithImage())));
  const manifest = (patch: Record<string, unknown>) =>
    encode(
      JSON.stringify({
        format: "axworld",
        version: 1,
        world: "world:archive",
        title: "雾港",
        exportedAt: "",
        assets: [],
        ...patch,
      }),
    );
  const zip = (entries: Record<string, Uint8Array>) => zipSync(entries);

  it("manifest 坏 JSON / 非对象 / 错格式 / 错版本 / assets 非数组 都判 corrupted", () => {
    const cases: Array<[Record<string, Uint8Array>, string]> = [
      [{ "manifest.json": encode("{not-json"), "world.json": worldBytes }, "manifest.json 不是合法 JSON"],
      [{ "manifest.json": encode("null"), "world.json": worldBytes }, "manifest 不是对象"],
      [{ "manifest.json": manifest({ format: "other" }), "world.json": worldBytes }, "manifest.format 不符"],
      [{ "manifest.json": manifest({ version: 9 }), "world.json": worldBytes }, "不支持的容器版本"],
      [{ "manifest.json": manifest({ assets: "assets/a.png" }), "world.json": worldBytes }, "manifest.assets 不是数组"],
      [{ "manifest.json": manifest({}), }, "包内缺 world.json"],
    ];
    for (const [entries, expected] of cases) {
      const result = unpackWorldArchive(zip(entries));
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe("corrupted");
        expect(detailOf(result.error)).toContain(expected);
      }
    }
  });

  it("world.json 损坏与清单含非字符串素材路径都判 corrupted", () => {
    const badWorld = unpackWorldArchive(
      zip({ "manifest.json": manifest({}), "world.json": encode("{\"format\":\"nope\"}") }),
    );
    expect(badWorld.ok).toBe(false);
    if (!badWorld.ok) expect(detailOf(badWorld.error)).toContain("世界数据损坏");

    const nonString = unpackWorldArchive(
      zip({
        "manifest.json": manifest({ assets: [42] }),
        "world.json": worldBytes,
      }),
    );
    expect(nonString.ok).toBe(false);
    if (!nonString.ok) expect(detailOf(nonString.error)).toContain("不合法素材路径");
  });

  it("没有 world.id 的文档拒绝打包", () => {
    const artifact = createWorldArtifact(worldWithImage());
    const broken = { ...artifact, world: { ...artifact.world, id: "" } };
    const packed = packAxworld({ artifact: broken });
    expect(packed.ok).toBe(false);
    if (!packed.ok) expect(packed.error.code).toBe("io");
  });
});
