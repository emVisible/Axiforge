import { ASSET_CATALOG } from "@/shared/storage/assetCatalog";
import { getImageUrl } from "@/shared/lib/imageUrl";

export const MAP_BACKGROUNDS = ASSET_CATALOG.filter(
  (asset) => asset.category === "background" && asset.preview,
).map((asset) => ({ id: asset.id, name: asset.name, preview: asset.preview! }));

/** 地图底图既可能是目录 id，也可能是作者自己的本地/服务端 ref。 */
export function worldImageUrl(ref: string | null): string | null {
  if (!ref) return null;
  const catalog = ASSET_CATALOG.find((asset) => asset.id === ref);
  return getImageUrl(catalog?.preview ?? ref);
}
