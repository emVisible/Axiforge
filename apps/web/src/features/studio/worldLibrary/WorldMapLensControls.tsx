import type { WorldDocumentV2, WorldLensKind, WorldMapV2 } from "@axiforge/core";

import {
  addLensToMap,
  findMap,
  pinStaysVisible,
  setActiveLens,
  setLayerVisibility,
} from "./worldMapDraft";
import WorldMapLensBar from "./WorldMapLensBar";

export default function WorldMapLensControls({
  world,
  map,
  mapId,
  selectedPinId,
  onChange,
  onClear,
  onClearConnect,
}: {
  world: WorldDocumentV2;
  map: WorldMapV2;
  mapId: string;
  selectedPinId: string | null;
  onChange: (world: WorldDocumentV2) => void;
  onClear: () => void;
  onClearConnect: () => void;
}) {
  const commit = (next: WorldDocumentV2) => {
    onChange(next);
    // 路线两端必须在同一透镜里可见，所以连线中段一律作废；
    // 选中的地点只要还在当前透镜的可见图层里就保留，省得作者换层后重选。
    onClearConnect();
    const nextMap = findMap(next, mapId);
    if (!nextMap || !pinStaysVisible(nextMap, selectedPinId)) onClear();
  };
  const changeLens = (lensId: string) => commit(setActiveLens(world, mapId, lensId));
  const addLens = (kind: WorldLensKind) => {
    const added = addLensToMap(world, mapId, kind);
    if (added) commit(added.world);
  };
  const toggleLayer = (layerId: string, visible: boolean) =>
    commit(setLayerVisibility(world, mapId, map.activeLensId, layerId, visible));

  return (
    <WorldMapLensBar
      map={map}
      onChange={changeLens}
      onAddLens={addLens}
      onToggleLayer={toggleLayer}
    />
  );
}
