import { useEffect, useMemo, useRef, useState } from "react";
import { Map } from "lucide-react";
import { validateWorld, type WorldDocument } from "@axiforge/core";
import type { StorageProvider } from "@axiforge/editor-core";
import { getStorageProvider } from "@/shared/storage";
import type { ProjectResponse } from "@/shared/types/project";
import type { ProjectRoleOption } from "../flow/types";
import WorldCanvas from "./WorldCanvas";
import WorldInspector from "./WorldInspector";
import WorldOutline from "./WorldOutline";
import WorldToolbar from "./WorldToolbar";
import WorldRouteBar from "./WorldRouteBar";
import {
  addRegion,
  createPage,
  createPlace,
  createPlaceFromScene,
  createRoute,
  createWorldWithRoot,
  deletePageCascade,
  deletePlaceCascade,
  deleteRegion,
  deleteRoute,
  pagePlaces,
  pageRoutes,
  updatePage,
  updatePlace,
  updateRegion,
  updateRoute,
} from "./worldDraft";
interface WorldWorkspaceProps {
  projectId: string;
  project: ProjectResponse;
  projectRoles: readonly ProjectRoleOption[];
  showToast: (message: string, type?: "success" | "error") => void;
}

type Tool = "select" | "place" | "route";

export default function WorldWorkspace({
  projectId,
  project,
  projectRoles,
  showToast,
}: WorldWorkspaceProps) {
  const providerRef = useRef<StorageProvider | null>(null);
  const dragSnapshot = useRef<WorldDocument | null>(null);
  const dragMoved = useRef(false);
  const [doc, setDoc] = useState<WorldDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [activePageId, setActivePageId] = useState<string | null>(null);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool>("select");
  const [routeFrom, setRouteFrom] = useState<string | null>(null);
  const [past, setPast] = useState<WorldDocument[]>([]);
  const [future, setFuture] = useState<WorldDocument[]>([]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const provider = await getStorageProvider();
      if (cancelled) return;
      providerRef.current = provider;
      const res = await provider.loadProject(projectId);
      if (cancelled) return;
      setLoading(false);
      if (!res.ok) {
        showToast(`世界志载入失败：${res.error.code}`, "error");
        return;
      }
      const world = res.data.world ?? null;
      setDoc(world);
      setActivePageId(world?.pages[0]?.id ?? null);
      setDirty(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  const page = doc?.pages.find((item) => item.id === activePageId) ?? null;
  const places = useMemo(
    () => (doc && page ? pagePlaces(doc, page.id) : []),
    [doc, page],
  );
  const routes = useMemo(
    () => (doc && page ? pageRoutes(doc, page.id) : []),
    [doc, page],
  );
  const regions = useMemo(
    () => (doc && page ? doc.regions.filter((region) => region.pageId === page.id) : []),
    [doc, page],
  );
  const selectedPlace = places.find((place) => place.id === selectedPlaceId) ?? null;
  const selectedRoute = routes.find((route) => route.id === selectedRouteId) ?? null;
  const issues = useMemo(
    () =>
      doc
        ? validateWorld(doc, {
            sceneIds: new Set((project.scenes ?? []).map((scene) => scene.id)),
            characterRefs: new Set(projectRoles.map((role) => role.characterRefId)),
          })
        : [],
    [doc, project.scenes, projectRoles],
  );

  const apply = (next: WorldDocument, record = true) => {
    if (!doc) return;
    if (record) {
      setPast((stack) => [...stack.slice(-49), doc]);
      setFuture([]);
    }
    setDoc(next);
    setDirty(true);
  };

  const persist = async () => {
    if (!doc || !providerRef.current) return;
    setSaving(true);
    const res = await providerRef.current.saveWorld(projectId, doc);
    setSaving(false);
    if (!res.ok) {
      showToast(`世界志保存失败：${res.error.code}`, "error");
      return;
    }
    setDirty(false);
    showToast("世界志已保存");
  };

  const undo = () => {
    if (!doc || past.length === 0) return;
    const previous = past[past.length - 1]!;
    setPast((stack) => stack.slice(0, -1));
    setFuture((stack) => [doc, ...stack].slice(0, 50));
    setDoc(previous);
    setDirty(true);
    setSelectedPlaceId(null);
    setSelectedRouteId(null);
    if (!previous.pages.some((item) => item.id === activePageId)) {
      setActivePageId(previous.pages[0]?.id ?? null);
    }
  };

  const redo = () => {
    if (!doc || future.length === 0) return;
    const next = future[0]!;
    setFuture((stack) => stack.slice(1));
    setPast((stack) => [...stack.slice(-49), doc]);
    setDoc(next);
    setDirty(true);
    setSelectedPlaceId(null);
    setSelectedRouteId(null);
    if (!next.pages.some((item) => item.id === activePageId)) {
      setActivePageId(next.pages[0]?.id ?? null);
    }
  };

  const createWorld = () => {
    const created = createWorldWithRoot();
    setDoc(created.doc);
    setActivePageId(created.page.id);
    setPast([]);
    setFuture([]);
    setDirty(true);
  };

  const addPage = (parentPageId: string | null) => {
    if (!doc) return;
    const created = createPage(doc, parentPageId);
    apply(created.doc);
    setActivePageId(created.page.id);
    setSelectedPlaceId(null);
    setSelectedRouteId(null);
    setTool("select");
  };

  const removePage = (pageId: string) => {
    if (!doc) return;
    const target = doc.pages.find((item) => item.id === pageId);
    if (!target) return;
    if (!window.confirm(`删除「${target.name}」及子页、地点与相关路线？`)) return;
    const next = deletePageCascade(doc, pageId);
    apply(next);
    if (pageId === activePageId) {
      setActivePageId(next.pages[0]?.id ?? null);
    }
    setSelectedPlaceId(null);
    setSelectedRouteId(null);
  };

  const addPlace = (x: number, y: number) => {
    if (!doc || !page) return;
    const created = createPlace(doc, page.id, x, y);
    apply(created.doc);
    setSelectedPlaceId(created.place.id);
    setSelectedRouteId(null);
    setTool("select");
  };
  const addRoute = (placeId: string) => {
    if (!doc) return;
    if (!routeFrom) {
      setRouteFrom(placeId);
      setTool("route");
      showToast("再点一个地点完成连线");
      return;
    }
    if (routeFrom === placeId) {
      setRouteFrom(null);
      setTool("select");
      return;
    }
    const created = createRoute(doc, routeFrom, placeId);
    if (!created.route) return;
    apply(created.doc);
    setSelectedRouteId(created.route.id);
    setSelectedPlaceId(null);
    setRouteFrom(null);
    setTool("select");
  };

  if (loading) {
    return <p className="py-20 text-center text-sm text-ink-muted">世界志载入中...</p>;
  }

  if (!doc || !page) {
    return (
      <div className="flex flex-1 items-center justify-center bg-canvas p-8">
        <div className="max-w-md rounded-2xl border border-border bg-surface p-8 text-center">
          <Map className="mx-auto h-10 w-10 text-ink-muted/50" strokeWidth={1.2} />
          <h2 className="mt-4 text-sm font-medium text-ink">这部作品还没有世界志</h2>
          <p className="mt-2 text-xs leading-relaxed text-ink-muted">
            世界志回答“故事发生在哪、谁在哪、去那里意味着什么”。先建一张世界图，再放地点与路线。
          </p>
          <button
            type="button"
            onClick={createWorld}
            className="mt-5 rounded-lg border border-accent/40 bg-accent/10 px-4 py-2 text-xs text-accent hover:bg-accent/15"
          >
            创建世界图
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-canvas">
      <WorldToolbar
        tool={tool}
        onToolChange={(next) => {
          setTool(next);
          setRouteFrom(null);
        }}
        onConnect={() => {
          if (!selectedPlace) {
            showToast("先选一个地点，再从检查器点「从这里连线」", "error");
            return;
          }
          setRouteFrom(selectedPlace.id);
          setTool("route");
        }}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={undo}
        onRedo={redo}
        dirty={dirty}
        saving={saving}
        onSave={() => void persist()}
      />

      <div className="flex min-h-0 flex-1 gap-3 p-3">
        <WorldOutline
          doc={doc}
          activePageId={page.id}
          onSelect={(pageId) => {
            setActivePageId(pageId);
            setSelectedPlaceId(null);
            setSelectedRouteId(null);
            setTool("select");
            setRouteFrom(null);
          }}
          onCreateRoot={() => addPage(null)}
          onCreateChild={(pageId) => addPage(pageId)}
          onDelete={removePage}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <WorldCanvas
            page={page}
            places={places}
            routes={routes}
            regions={regions}
            selectedPlaceId={selectedPlaceId}
            selectedRouteId={selectedRouteId}
            tool={tool}
            routeFrom={routeFrom}
            onAddPlace={addPlace}
            onSelectPlace={(placeId) => {
              setSelectedPlaceId(placeId);
              setSelectedRouteId(null);
            }}
            onMovePlaceStart={() => {
              dragSnapshot.current = doc;
              dragMoved.current = false;
            }}
            onMovePlace={(placeId, x, y) => {
              dragMoved.current = true;
              apply(updatePlace(doc, placeId, { x, y }), false);
            }}
            onMovePlaceEnd={() => {
              if (dragMoved.current && dragSnapshot.current) {
                setPast((stack) => [...stack.slice(-49), dragSnapshot.current!]);
                setFuture([]);
              }
              dragSnapshot.current = null;
              dragMoved.current = false;
            }}
            onRouteTo={addRoute}
            onClearSelection={() => {
              setSelectedPlaceId(null);
              setSelectedRouteId(null);
            }}
          />
          {routes.length > 0 && (
            <WorldRouteBar
              doc={doc}
              routes={routes}
              selectedRouteId={selectedRouteId}
              onSelect={(routeId) => {
                setSelectedRouteId(routeId);
                setSelectedPlaceId(null);
              }}
            />
          )}
        </div>
        <WorldInspector
          doc={doc}
          page={page}
          place={selectedPlace}
          route={selectedRoute}
          regionList={regions}
          scenes={project.scenes ?? []}
          roles={projectRoles}
          onUpdatePage={(patch) => apply(updatePage(doc, page.id, patch))}
          onUpdatePlace={(patch) => {
            if (selectedPlace) apply(updatePlace(doc, selectedPlace.id, patch));
          }}
          onUpdateRoute={(patch) => {
            if (selectedRoute) apply(updateRoute(doc, selectedRoute.id, patch));
          }}
          onDeletePage={() => removePage(page.id)}
          onDeletePlace={() => {
            if (!selectedPlace) return;
            apply(deletePlaceCascade(doc, selectedPlace.id));
            setSelectedPlaceId(null);
          }}
          onDeleteRoute={() => {
            if (!selectedRoute) return;
            apply(deleteRoute(doc, selectedRoute.id));
            setSelectedRouteId(null);
          }}
          onStartRoute={() => {
            if (!selectedPlace) return;
            setRouteFrom(selectedPlace.id);
            setTool("route");
            showToast("再点一个地点完成连线");
          }}
          onAddRegion={() => {
            const created = addRegion(doc, page.id);
            apply(created.doc);
          }}
          onUpdateRegion={(regionId, patch) => apply(updateRegion(doc, regionId, patch))}
          onDeleteRegion={(regionId) => apply(deleteRegion(doc, regionId))}
          onImportScene={(sceneId) => {
            const scene = project.scenes?.find((item) => item.id === sceneId);
            if (!scene) return;
            const created = createPlaceFromScene(doc, page.id, scene);
            apply(created.doc);
            setSelectedPlaceId(created.place.id);
            setSelectedRouteId(null);
            showToast("已从场景生成地点");
          }}
        />
      </div>

      <div className="flex items-center gap-3 border-t border-border px-4 py-2 text-3xs">
        <span className={issues.length ? "text-amber-600" : "text-ink-muted"}>
          世界志体检：{issues.length ? `${issues.length} 条` : "通过"}
        </span>
        <span className="truncate text-ink-muted">
          {issues[0]?.message ?? "页面循环、地点坐标、场景/人物引用都会在这里检查。"}
        </span>
      </div>
    </div>
  );
}
