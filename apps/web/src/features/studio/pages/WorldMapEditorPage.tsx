import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowLeft, Eye, GitFork, MapPin, Settings } from "lucide-react";

import type { WorldDocumentV2, WorldVisibility } from "@axiforge/core";
import { isOfficialWorldId } from "@axiforge/editor-core";
import { routes } from "@/shared/lib/routes";
import { useForkWorld, useUpdateWorld, useWorld, useWorldLibraryCapability } from "@/shared/hooks/useWorlds";
import {
  Badge,
  Button,
  WorkspaceHeader,
  WorkspaceToolbar,
} from "@/shared/components/ui";
import WorldLibraryNotice from "../components/WorldLibraryNotice";
import WorldMapBreadcrumb from "../worldLibrary/WorldMapBreadcrumb";
import WorldMapCanvas from "../worldLibrary/WorldMapCanvas";
import WorldMapLensBar from "../worldLibrary/WorldMapLensBar";
import WorldMapLensControls from "../worldLibrary/WorldMapLensControls";
import WorldMapReaderPreview from "../worldLibrary/WorldMapReaderPreview";
import WorldMapSettingsDialog from "../worldLibrary/WorldMapSettingsDialog";
import WorldMapToolRail from "../worldLibrary/WorldMapToolRail";
import WorldPlaceInspector from "../worldLibrary/WorldPlaceInspector";
import {
  addPlaceToMap,
  addRoute,
  deletePlace,
  findMap,
  movePin,
  nextPlaceName,
  setPinVisibility,
  updateMapSettings,
  updatePlaceText,
} from "../worldLibrary/worldMapDraft";
import { WORLD_MAP_SCALE_LABELS } from "../worldLibrary/worldDefaults";

type MapTool = "select" | "place" | "connect";

function newToken(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
export default function WorldMapEditorPage() {
  const { id = "", mapId = "" } = useParams<{ id: string; mapId: string }>();
  const navigate = useNavigate();
  const capability = useWorldLibraryCapability();
  const worldQuery = useWorld(id, capability.data === true);
  const updateWorld = useUpdateWorld();
  const forkWorld = useForkWorld();
  const [draft, setDraft] = useState<WorldDocumentV2 | null>(null);
  const [tool, setTool] = useState<MapTool>("select");
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [connectFrom, setConnectFrom] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [previewLensId, setPreviewLensId] = useState<string | null>(null);
  const [readerPreview, setReaderPreview] = useState(false);

  useEffect(() => {
    if (worldQuery.data && draft?.id !== worldQuery.data.id) {
      setDraft(worldQuery.data);
      setSelectedPinId(null);
      setConnectFrom(null);
    }
  }, [worldQuery.data, draft?.id]);

  useEffect(() => {
    setPreviewLensId(null);
    setSelectedPinId(null);
    setConnectFrom(null);
  }, [mapId]);

  const map = draft ? findMap(draft, mapId) : undefined;
  const official = Boolean(draft && isOfficialWorldId(draft.id));
  const selectedPin = map?.pins.find((pin) => pin.id === selectedPinId);
  const selectedEntity = draft?.entities.find((entity) => entity.id === selectedPin?.entityId);
  const childMapId = selectedPin?.opensMapId ?? null;
  const childMap = childMapId ? draft?.maps.find((item) => item.id === childMapId) : undefined;
  const dirty = useMemo(
    () => Boolean(draft && worldQuery.data && JSON.stringify(draft) !== JSON.stringify(worldQuery.data)),
    [draft, worldQuery.data],
  );

  const save = async () => {
    if (!draft || !dirty) return;
    setSaveError(null);
    try {
      const saved = await updateWorld.mutateAsync(draft);
      setDraft(saved);
    } catch (error) {
      setSaveError(messageOf(error));
    }
  };

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (dirty && draft && !updateWorld.isPending) void save();
      }
      if (event.key === "Escape") {
        setConnectFrom(null);
        setSelectedPinId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const addPlace = (x: number, y: number) => {
    if (!draft) return;
    const token = newToken();
    const added = addPlaceToMap(draft, mapId, {
      entityId: `place:${token}`,
      pinId: `pin:${token}`,
      name: nextPlaceName(draft),
      x,
      y,
    });
    if (!added) return;
    setDraft(added.world);
    setSelectedPinId(added.pinId);
    setConnectFrom(null);
  };

  const connectPin = (pinId: string) => {
    if (!draft) return;
    if (!connectFrom) {
      setConnectFrom(pinId);
      return;
    }
    setDraft(addRoute(draft, mapId, `route:${newToken()}`, connectFrom, pinId));
    setConnectFrom(null);
  };

  const changeName = (name: string) => {
    if (!draft || !selectedEntity) return;
    setDraft(updatePlaceText(draft, selectedEntity.id, { name }));
  };

  const changeSummary = (summary: string) => {
    if (!draft || !selectedEntity) return;
    setDraft(updatePlaceText(draft, selectedEntity.id, { summary }));
  };

  const changeVisibility = (visibility: WorldVisibility) => {
    if (!draft || !selectedPin) return;
    setDraft(setPinVisibility(draft, mapId, selectedPin.id, visibility));
  };

  const fork = async () => {
    if (!draft) return;
    setSaveError(null);
    try {
      const summary = await forkWorld.mutateAsync(draft.id);
      navigate(routes.world(summary.id));
    } catch (error) {
      setSaveError(messageOf(error));
    }
  };

  const removeSelected = () => {
    if (!draft || !selectedEntity) return;
    if (!window.confirm(`删除地点「${selectedEntity.name}」？所有地图上的 pin 和相关路线会一起移除。`)) return;
    setDraft(deletePlace(draft, selectedEntity.id));
    setSelectedPinId(null);
  };

  const leaveMap = () => {
    if (dirty && !window.confirm("地图还有未保存改动，仍要离开？")) return;
    navigate(routes.world(id));
  };

  if (capability.data === false) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <WorldLibraryNotice />
      </div>
    );
  }

  if (capability.error || worldQuery.error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <p role="alert" className="text-sm text-danger">
          {messageOf(capability.error ?? worldQuery.error)}
        </p>
        <Button variant="secondary" size="sm" onClick={() => navigate(routes.world(id))}>
          返回世界
        </Button>
      </div>
    );
  }

  if (capability.data !== true || worldQuery.isLoading || !draft) {
    return <div className="flex h-full items-center justify-center text-sm text-ink-muted">加载中...</div>;
  }

  if (!map) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <p role="alert" className="text-sm text-danger">这张地图不存在或已被删除。</p>
        <Button variant="secondary" size="sm" onClick={() => navigate(routes.world(id))}>
          返回世界
        </Button>
      </div>
    );
  }

  if (official) {
    const officialMap = previewLensId && map.lenses.some((lens) => lens.id === previewLensId)
      ? { ...map, activeLensId: previewLensId }
      : map;
    return (
      <div className="flex h-full min-h-0 flex-col">
        <WorkspaceHeader
          variant="dense"
          leading={
            <button type="button" onClick={leaveMap} className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />世界
            </button>
          }
          title={
            <div className="flex min-w-0 items-center gap-2">
              <WorldMapBreadcrumb world={draft} map={map} onOpenMap={(mapId) => navigate(routes.worldMap(id, mapId))} />
              <Badge variant="default">尺度 · {WORLD_MAP_SCALE_LABELS[map.scale]}</Badge>
              <Badge variant="amber">官方 · 只读</Badge>
            </div>
          }
          actions={
            <WorkspaceToolbar>
              <Button size="sm" variant="secondary" icon={<GitFork className="h-3.5 w-3.5" />} onClick={fork} loading={forkWorld.isPending}>
                Fork 为副本
              </Button>
            </WorkspaceToolbar>
          }
        />
        <p className="border-b border-border bg-panel px-4 py-2 text-xs text-ink-muted">
          官方地图只读；Fork 世界后才能编辑底图、地点与路线。
        </p>
        {saveError && <p role="alert" className="border-b border-danger/25 bg-danger/5 px-4 py-2 text-xs text-danger">{saveError}</p>}
        <WorldMapLensBar map={officialMap} onChange={setPreviewLensId} />
        <div className="min-h-0 flex-1 p-3">
          <WorldMapCanvas
            world={draft}
            map={officialMap}
            tool="select"
            selectedPinId={null}
            connectFrom={null}
            readOnly
            onAddPlace={() => {}}
            onSelectPin={() => {}}
            onConnectPin={() => {}}
            onMovePin={() => {}}
            onClear={() => {}}
            onOpenPinMap={(childId) => navigate(routes.worldMap(id, childId))}
          />
        </div>
      </div>
    );
  }

  if (readerPreview) return <WorldMapReaderPreview key={map.id} world={draft} map={map} onExit={() => setReaderPreview(false)} onOpenMap={(mapId) => navigate(routes.worldMap(id, mapId))} />;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <WorkspaceHeader
        variant="dense"
        leading={
          <button
            type="button"
            onClick={leaveMap}
            className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            世界
          </button>
        }
        title={
          <div className="flex min-w-0 items-center gap-2">
            <WorldMapBreadcrumb world={draft} map={map} onOpenMap={(mapId) => navigate(routes.worldMap(id, mapId))} />
            <Badge variant="default">尺度 · {WORLD_MAP_SCALE_LABELS[map.scale]}</Badge>
            <Badge variant={dirty ? "amber" : "emerald"}>{dirty ? "未保存" : "已保存"}</Badge>
          </div>
        }
        actions={
          <WorkspaceToolbar>
            <Button size="toolbar" variant="ghost" icon={<Eye className="h-3.5 w-3.5" />} onClick={() => setReaderPreview(true)}>
              读者预览
            </Button>
            <Button
              size="toolbar"
              variant="ghost"
              icon={<Settings className="h-3.5 w-3.5" />}
              onClick={() => setShowSettings(true)}
            >
              地图设置
            </Button>
            <Button
              size="toolbar"
              variant="ghost"
              icon={<MapPin className="h-3.5 w-3.5" />}
              onClick={() => navigate(routes.world(id))}
            >
              世界主页
            </Button>
            <Button
              size="sm"
              onClick={save}
              disabled={!dirty}
              loading={updateWorld.isPending}
            >
              保存地图
            </Button>
          </WorkspaceToolbar>
        }
      />

      {saveError && (
        <p role="alert" className="border-b border-danger/25 bg-danger/5 px-4 py-2 text-xs text-danger">
          {saveError}
        </p>
      )}

      <WorldMapLensControls
        world={draft}
        map={map}
        mapId={mapId}
        onChange={setDraft}
        onClear={() => { setSelectedPinId(null); setConnectFrom(null); }}
      />

      <div className="flex min-h-0 flex-1">
        <WorldMapToolRail
          tool={tool}
          onChange={(next) => { setTool(next); setConnectFrom(null); }}
        />

        <div className="relative min-w-0 flex-1 p-3">
          <WorldMapCanvas
            world={draft}
            map={map}
            tool={tool}
            selectedPinId={selectedPinId}
            connectFrom={connectFrom}
            onAddPlace={addPlace}
            onSelectPin={(pinId) => { setSelectedPinId(pinId); setTool("select"); }}
            onConnectPin={connectPin}
            onMovePin={(pinId, x, y) => setDraft((current) =>
              current ? movePin(current, mapId, pinId, x, y) : current)}
            onClear={() => { setSelectedPinId(null); setConnectFrom(null); }}
          />
          <p className="pointer-events-none absolute left-6 top-6 rounded-md border border-border bg-surface/90 px-2.5 py-1.5 text-2xs text-ink-muted shadow-sm">
            {tool === "place"
              ? "点画布放地点；放完继续点可连续添加。"
              : tool === "connect"
                ? connectFrom ? "再点一个地点，完成路线。" : "点两个地点，连一条路线。"
                : "点地点查看；拖动改变位置。"}
          </p>
        </div>

        <aside className="hidden w-80 shrink-0 overflow-y-auto border-l border-border bg-surface p-4 md:block">
          <WorldPlaceInspector
            entity={selectedEntity}
            pin={selectedPin}
            onName={changeName}
            onSummary={changeSummary}
            onVisibility={changeVisibility}
            onDelete={removeSelected}
            childMapTitle={childMap?.title}
            onOpenChildMap={childMapId ? () => navigate(routes.worldMap(id, childMapId)) : undefined}
          />
        </aside>
      </div>
      <WorldMapSettingsDialog
        open={showSettings}
        map={map}
        onClose={() => setShowSettings(false)}
        onApply={(patch) => setDraft((current) =>
          current ? updateMapSettings(current, mapId, patch) : current)}
      />
    </div>
  );
}