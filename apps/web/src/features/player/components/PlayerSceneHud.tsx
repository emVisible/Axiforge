import type { Beat, MapRuntimeState, StoryPackage } from "@axiforge/core";
import PlayerHudBrand from "@/shared/components/PlayerHudBrand";

export default function PlayerSceneHud({
  pkg,
  currentBeat,
  mapState,
}: {
  pkg: StoryPackage | null;
  currentBeat: Beat | null;
  mapState?: MapRuntimeState;
}) {
  const scene = pkg?.scenes.find((item) => item.id === currentBeat?.sceneId) ?? null;
  const place = pkg?.world?.places.find(
    (item) => item.id === mapState?.currentPlaceId,
  ) ?? null;
  const subtitle = place
    ? `${place.name}${scene?.title ? ` · ${scene.title}` : ""}`
    : scene?.title
      ? `${scene.title}${scene.atmosphere ? ` · ${scene.atmosphere}` : ""}`
      : pkg?.title;
  return <PlayerHudBrand subtitle={subtitle} />;
}
