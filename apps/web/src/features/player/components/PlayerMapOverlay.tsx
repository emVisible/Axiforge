import { initialMapState, type CharacterRef, type MapRuntimeState, type SceneRef, type WorldDocument } from "@axiforge/core";
import PlayerMapPanel from "./PlayerMapPanel";

export default function PlayerMapOverlay({
  world,
  mapState,
  characters,
  scenes,
  focusPageId,
  onClose,
}: {
  world: WorldDocument | null;
  mapState?: MapRuntimeState;
  characters: readonly CharacterRef[];
  scenes: readonly SceneRef[];
  focusPageId?: string | null;
  onClose: () => void;
}) {
  if (!world) {
    return (
      <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/95">
        <div className="text-center">
          <p className="text-sm text-white/60">这部作品还没有世界志</p>
          <button
            type="button"
            onClick={onClose}
            className="mt-4 text-xs text-white/40 hover:text-white/70"
          >
            关闭
          </button>
        </div>
      </div>
    );
  }
  return (
    <PlayerMapPanel
      world={world}
      mapState={mapState ?? initialMapState(world)}
      characters={characters}
      scenes={scenes}
      focusPageId={focusPageId}
      onClose={onClose}
    />
  );
}
