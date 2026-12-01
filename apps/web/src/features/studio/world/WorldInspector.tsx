import type {
  WorldDocument,
  WorldPage,
  WorldPlace,
  WorldRegion,
  WorldRoute,
} from "@axiforge/core";
import type { ProjectRoleOption } from "../flow/types";
import type { ProjectSceneResponse } from "@/shared/types/project";
import { pageBreadcrumb } from "./worldDraft";
import WorldPageInspector from "./WorldPageInspector";
import WorldPlaceInspector from "./WorldPlaceInspector";
import WorldRouteInspector from "./WorldRouteInspector";

interface WorldInspectorProps {
  doc: WorldDocument;
  page: WorldPage;
  place: WorldPlace | null;
  route: WorldRoute | null;
  regionList: readonly WorldRegion[];
  scenes: readonly ProjectSceneResponse[];
  roles: readonly ProjectRoleOption[];
  onUpdatePage: (patch: Partial<Omit<WorldPage, "id">>) => void;
  onUpdatePlace: (patch: Partial<Omit<WorldPlace, "id">>) => void;
  onUpdateRoute: (patch: Partial<Omit<WorldRoute, "id">>) => void;
  onDeletePage: () => void;
  onDeletePlace: () => void;
  onDeleteRoute: () => void;
  onStartRoute: () => void;
  onAddRegion: () => void;
  onUpdateRegion: (regionId: string, patch: Partial<Omit<WorldRegion, "id">>) => void;
  onDeleteRegion: (regionId: string) => void;
  onImportScene: (sceneId: string) => void;
}

export default function WorldInspector(props: WorldInspectorProps) {
  const breadcrumb = pageBreadcrumb(props.doc, props.page.id)
    .map((item) => item.name)
    .join(" / ");
  return (
    <aside className="w-80 shrink-0 overflow-y-auto rounded-xl border border-border bg-surface">
      {props.route ? (
        <WorldRouteInspector
          doc={props.doc}
          route={props.route}
          onUpdate={props.onUpdateRoute}
          onDelete={props.onDeleteRoute}
        />
      ) : props.place ? (
        <WorldPlaceInspector
          place={props.place}
          breadcrumb={breadcrumb}
          regionList={props.regionList}
          scenes={props.scenes}
          roles={props.roles}
          onUpdate={props.onUpdatePlace}
          onDelete={props.onDeletePlace}
          onStartRoute={props.onStartRoute}
        />
      ) : (
        <WorldPageInspector
          doc={props.doc}
          page={props.page}
          breadcrumb={breadcrumb}
          regionList={props.regionList}
          onUpdatePage={props.onUpdatePage}
          onDeletePage={props.onDeletePage}
          onAddRegion={props.onAddRegion}
          onUpdateRegion={props.onUpdateRegion}
          onDeleteRegion={props.onDeleteRegion}
          scenes={props.scenes}
          onImportScene={props.onImportScene}
        />
      )}
    </aside>
  );
}
