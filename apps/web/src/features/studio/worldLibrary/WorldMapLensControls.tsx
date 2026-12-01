import type { WorldDocumentV2, WorldLensKind, WorldMapV2 } from "@axiforge/core";

import { addLensToMap, setActiveLens, setLayerVisibility } from "./worldMapDraft";
import WorldMapLensBar from "./WorldMapLensBar";

export default function WorldMapLensControls({
  world,
  map,
  mapId,
  onChange,
  onClear,
}: {
  world: WorldDocumentV2;
  map: WorldMapV2;
  mapId: string;
  onChange: (world: WorldDocumentV2) => void;
  onClear: () => void;
}) {
  const commit = (next: WorldDocumentV2) => {
    onChange(next);
    onClear();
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
