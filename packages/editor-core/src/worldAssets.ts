/**
 * 世界文档的素材引用：收集与重映射（纯函数，零平台依赖）。
 *
 * 世界里会带素材的地方只有四处：地图底图、透镜图层图、pin 图标、实体图标。
 * 导出 `.axworld` 要按这份清单把字节读进包；导入到另一套存储后，`saveAsset`
 * 可能给出新的 ref（本地 sha256 / 内存 FNV / 服务端 /uploads 各不相同），
 * 所以还要把文档里的引用按映射改写到新 ref，否则地图在新宿主是一张空画布。
 */
import type { WorldDocumentV2 } from "@axiforge/core";
import { classifyAssetRef } from "./storage/assets";

/** 世界文档直接引用的本地素材（去重，保持首次出现顺序）；直接可用的 URL/服务端路径不算。 */
export function worldAssetRefs(world: WorldDocumentV2): string[] {
  const refs = new Set<string>();
  const add = (value: string | null | undefined) => {
    if (value && classifyAssetRef(value) === "local") refs.add(value);
  };
  for (const map of world.maps) {
    add(map.image);
    for (const lens of map.lenses) {
      for (const layer of lens.layers) add(layer.image);
    }
    for (const pin of map.pins) add(pin.icon);
  }
  for (const entity of world.entities) add(entity.icon);
  return [...refs];
}

/** 按 `mapping`（旧 ref → 新 ref）改写世界里的素材引用；未命中的引用原样保留，不改写入参。 */
export function remapWorldAssetRefs(
  world: WorldDocumentV2,
  mapping: Readonly<Record<string, string>>,
): WorldDocumentV2 {
  let changed = false;
  const swap = <T extends string | null | undefined>(ref: T): T => {
    if (!ref) return ref;
    const next = mapping[ref];
    if (!next || next === ref) return ref;
    changed = true;
    return next as T;
  };
  const maps = world.maps.map((map) => ({
    ...map,
    image: swap(map.image),
    lenses: map.lenses.map((lens) => ({
      ...lens,
      layers: lens.layers.map((layer) => ({ ...layer, image: swap(layer.image) })),
    })),
    pins: map.pins.map((pin) => ({ ...pin, icon: swap(pin.icon) })),
  }));
  const entities = world.entities.map((entity) => ({
    ...entity,
    icon: swap(entity.icon),
  }));
  return changed ? { ...world, maps, entities } : world;
}
