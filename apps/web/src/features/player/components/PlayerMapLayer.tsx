import type { RuntimeState, StoryPackage } from "@axiforge/core";
import PlayerMapOverlay from "./PlayerMapOverlay";

export default function PlayerMapLayer({
  open,
  pkg,
  rtState,
  focusPageId,
  onClose,
}: {
  open: boolean;
  pkg: StoryPackage | null;
  rtState: RuntimeState | null;
  focusPageId: string | null;
  onClose: () => void;
}) {
  if (!open || !pkg) return null;
  return (
    <PlayerMapOverlay
      world={pkg.world ?? null}
      mapState={rtState?.map}
      characters={pkg.characters}
      scenes={pkg.scenes}
      focusPageId={focusPageId}
      onClose={onClose}
    />
  );
}
