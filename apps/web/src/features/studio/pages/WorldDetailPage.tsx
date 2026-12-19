import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Download, GitFork, Globe2, Trash2, Unlink } from "lucide-react";

import type { WorldAccess, WorldMapScale } from "@axiforge/core";
import { isOfficialWorldId } from "@axiforge/editor-core";
import { getCreatorId } from "@/shared/lib/creatorId";
import { routes } from "@/shared/lib/routes";
import { useProjects } from "@/shared/hooks/useProjects";
import {
  useBindProject,
  useDeleteWorld,
  useForkWorld,
  useProjectWorldBindings,
  useUnbindProject,
  useUpdateWorld,
  useWorld,
  useWorldBindings,
  useWorldLibraryCapability,
} from "@/shared/hooks/useWorlds";
import { exportWorldFile } from "../lib/exportWorldFile";
import Shell from "@/shared/components/Shell";
import {
  BackLink,
  Badge,
  Button,
  Card,
  CardIcon,
  ConfirmDialog,
  DetailEditPanel,
  DetailPanel,
  Input,
  Select,
  Textarea,
} from "@/shared/components/ui";
import WorldLibraryNotice from "../components/WorldLibraryNotice";
import WorldMapGraphView from "../worldLibrary/WorldMapGraphView";
import { addMapToWorld } from "../worldLibrary/worldMapDraft";
import { WORLD_ACCESS_LABELS, WORLD_CANON_LABELS, newToken } from "../worldLibrary/worldDefaults";
import { WorldMapsSection, WorldPlacesSection } from "../components/WorldSections";

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export default function WorldDetailPage() {
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const capability = useWorldLibraryCapability();
  const worldQuery = useWorld(id, capability.data === true);
  const bindingsQuery = useWorldBindings(id, capability.data === true);
  const projectsQuery = useProjects({ author_id: getCreatorId() });
  const projectIds = useMemo(
    () => (projectsQuery.data ?? []).map((project) => project.id),
    [projectsQuery.data],
  );
  const projectBindings = useProjectWorldBindings(projectIds);
  const updateWorld = useUpdateWorld();
  const deleteWorld = useDeleteWorld();
  const forkWorld = useForkWorld();
  const bindProject = useBindProject();
  const unbindProject = useUnbindProject();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({ title: "", logline: "", access: "private" as WorldAccess });
  const [projectId, setProjectId] = useState("");
  const [unbindTarget, setUnbindTarget] = useState<{ id: string; title: string } | null>(null);
  const [showDelete, setShowDelete] = useState(false);
  const [opError, setOpError] = useState<string | null>(null);
  const [opNotice, setOpNotice] = useState<string | null>(null);

  const world = worldQuery.data;
  const official = Boolean(world && isOfficialWorldId(world.id));
  useEffect(() => {
    if (!world || editing) return;
    setDraft({ title: world.title, logline: world.logline, access: world.access });
  }, [world, editing]);

  const projects = projectsQuery.data ?? [];
  const claimed = projectBindings.data ?? {};
  const unboundProjects = projects.filter((project) => !claimed[project.id]);
  const boundProjects = (bindingsQuery.data ?? [])
    .map((binding) => projects.find((project) => project.id === binding.projectId))
    .filter((project): project is NonNullable<typeof project> => Boolean(project));
  const places = world?.entities.filter((entity) => entity.kind === "place") ?? [];

  const save = async () => {
    if (!world) return;
    setOpError(null);
    try {
      await updateWorld.mutateAsync({
        ...world,
        title: draft.title.trim() || "未命名世界",
        logline: draft.logline.trim(),
        access: draft.access,
      });
      setEditing(false);
    } catch (error) {
      setOpError(messageOf(error));
    }
  };

  const bind = async () => {
    if (!world || !projectId) return;
    setOpError(null);
    try {
      await bindProject.mutateAsync({ worldId: world.id, projectId });
      setProjectId("");
    } catch (error) {
      setOpError(messageOf(error));
    }
  };

  const unbind = async () => {
    if (!unbindTarget) return;
    setOpError(null);
    try {
      await unbindProject.mutateAsync(unbindTarget.id);
      setUnbindTarget(null);
    } catch (error) {
      setOpError(messageOf(error));
      setUnbindTarget(null);
    }
  };

  const remove = async () => {
    if (!world) return;
    setOpError(null);
    try {
      await deleteWorld.mutateAsync(world.id);
      navigate(routes.worlds);
    } catch (error) {
      setOpError(messageOf(error));
      setShowDelete(false);
    }
  };

  const fork = async () => {
    if (!world) return;
    setOpError(null);
    try {
      const summary = await forkWorld.mutateAsync(world.id);
      navigate(routes.world(summary.id));
    } catch (error) {
      setOpError(messageOf(error));
    }
  };

  const exportPackage = async (publicOnly = false) => {
    if (!world) return;
    setOpError(null);
    setOpNotice(null);
    try {
      setOpNotice((await exportWorldFile(world.id, publicOnly)).notice);
    } catch (error) {
      setOpError(messageOf(error));
    }
  };

  const createMap = async (input: { title: string; scale: WorldMapScale }) => {
    if (!world) return;
    setOpError(null);
    const created = addMapToWorld(world, { mapId: `map:${newToken()}`, ...input });
    if (!created) {
      setOpError("这张地图没能建出来，请重试。");
      return;
    }
    try {
      await updateWorld.mutateAsync(created.world);
    } catch (error) {
      setOpError(messageOf(error));
    }
  };

  if (capability.data === false) {
    return (
      <Shell variant="detail">
        <BackLink to={routes.worlds}>世界库</BackLink>
        <WorldLibraryNotice className="mt-5" />
      </Shell>
    );
  }

  if (capability.error) {
    return (
      <Shell variant="detail">
        <BackLink to={routes.worlds}>世界库</BackLink>
        <p role="alert" className="mt-6 rounded-lg border border-danger/25 bg-danger/5 px-4 py-3 text-sm text-danger">
          {messageOf(capability.error)}
        </p>
      </Shell>
    );
  }

  if (worldQuery.isLoading || capability.isLoading) {
    return <Shell variant="detail"><p className="py-20 text-center text-sm text-ink-muted">加载中...</p></Shell>;
  }

  if (!world || worldQuery.error) {
    return (
      <Shell variant="detail">
        <BackLink to={routes.worlds}>世界库</BackLink>
        <p role="alert" className="mt-6 rounded-lg border border-danger/25 bg-danger/5 px-4 py-3 text-sm text-danger">
          {worldQuery.error ? messageOf(worldQuery.error) : "世界不存在或已被删除。"}
        </p>
      </Shell>
    );
  }

  return (
    <Shell variant="detail">
      <BackLink to={routes.worlds}>世界库</BackLink>
      {opError && (
        <p role="alert" className="mt-4 rounded-lg border border-danger/25 bg-danger/5 px-3 py-2 text-sm text-danger">
          {opError}
        </p>
      )}
      {opNotice && <p role="status" className="mt-4 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink-muted">{opNotice}</p>}
      <div className="mt-5">
        <DetailPanel
          title={world.title}
          description={world.logline || "还没有一句话。"}
          leading={<CardIcon><Globe2 className="h-5 w-5" strokeWidth={1.75} /></CardIcon>}
          badges={
            <>
              {official && <Badge variant="amber" size="sm">官方 · 只读</Badge>}
              <Badge variant={world.access === "public" ? "emerald" : world.access === "unlisted" ? "amber" : "default"}>
                {WORLD_ACCESS_LABELS[world.access]}
              </Badge>
              <Badge variant={world.canon.status === "canon" ? "brand" : "default"}>
                {WORLD_CANON_LABELS[world.canon.status]}
              </Badge>
            </>
          }
          actions={
            <>
              <Button as="link" to={routes.publicWorld(world.id)} variant="secondary" size="sm">公开页</Button>
              <Button variant="secondary" size="sm" icon={<Download className="h-3.5 w-3.5" />} onClick={() => void exportPackage()}>
                导出世界包
              </Button>
              <Button variant="secondary" size="sm" onClick={() => void exportPackage(true)}>导出公开版</Button>
              {official ? (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<GitFork className="h-3.5 w-3.5" />}
                  onClick={fork}
                  loading={forkWorld.isPending}
                >
                  Fork 为副本
                </Button>
              ) : (
                <Button variant="danger" size="sm" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setShowDelete(true)}>
                  删除
                </Button>
              )}
            </>
          }
          onEdit={official || editing ? undefined : () => setEditing(true)}
        >
          <p className="text-xs text-ink-muted">
            {world.maps.length} 张地图 · {world.entities.length} 个实体 · {boundProjects.length} 个绑定剧本
          </p>
        </DetailPanel>
      </div>

      {official && (
        <p className="mt-4 rounded-xl border border-border bg-panel px-4 py-3 text-xs leading-relaxed text-ink-muted">
          这是官方只读示例。Fork 为副本后可改标题、地图与绑定；官方条目不会被覆盖。
        </p>
      )}

      {!official && editing && (
        <div className="mt-4">
          <DetailEditPanel>
            <Input label="世界名称" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            <Textarea
              label="一句话"
              rows={3}
              value={draft.logline}
              onChange={(e) => setDraft({ ...draft, logline: e.target.value })}
              placeholder="读者在第一眼需要知道什么？"
            />
            <Select label="访问级别" value={draft.access} onChange={(e) => setDraft({ ...draft, access: e.target.value as WorldAccess })}>
              {(Object.keys(WORLD_ACCESS_LABELS) as WorldAccess[]).map((access) => (
                <option key={access} value={access}>{WORLD_ACCESS_LABELS[access]}</option>
              ))}
            </Select>
            <div className="flex gap-2">
              <Button size="sm" onClick={save} loading={updateWorld.isPending}>保存</Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>取消</Button>
            </div>
          </DetailEditPanel>
        </div>
      )}

      <WorldMapsSection
        worldId={world.id}
        maps={world.maps}
        onCreateMap={official ? undefined : createMap}
      />

      {world.maps.length > 1 && (
        <section className="mt-8">
          <h2 className="mb-3 text-base font-semibold text-ink">地图图</h2>
          <WorldMapGraphView
            world={world}
            onOpenMap={(mapId: string) => navigate(routes.worldMap(world.id, mapId))}
          />
          <p className="mt-2 text-2xs text-ink-faint">
            节点是地图，连线是子图关系；点节点进入那张地图。这里只读，不在画布上堆嵌套缩略图。
          </p>
        </section>
      )}

      <WorldPlacesSection world={world} places={places} />

      <section className="mt-8">
        <h2 className="mb-3 text-base font-semibold text-ink">绑定的剧本</h2>
        <Card padding="sm">
          {boundProjects.length === 0 ? (
            <p className="mb-3 text-sm text-ink-muted">还没有剧本绑定到这个世界。</p>
          ) : (
            <ul className="mb-4 divide-y divide-border">
              {boundProjects.map((project) => (
                <li key={project.id} className="flex items-center justify-between gap-3 py-2">
                  <button
                    type="button"
                    className="min-w-0 truncate text-left text-sm text-ink hover:text-brand"
                    onClick={() => navigate(routes.project(project.id))}
                  >
                    {project.title}
                  </button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Unlink className="h-3.5 w-3.5" />}
                    onClick={() => setUnbindTarget({ id: project.id, title: project.title })}
                  >
                    解绑
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {unboundProjects.length > 0 ? (
            <div className="flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1">
                <Select
                  label="绑定一个剧本"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                >
                  <option value="">选择剧本</option>
                  {unboundProjects.map((project) => (
                    <option key={project.id} value={project.id}>{project.title}</option>
                  ))}
                </Select>
              </div>
              <Button size="sm" onClick={bind} disabled={!projectId} loading={bindProject.isPending}>
                绑定
              </Button>
            </div>
          ) : (
            <p className="border-t border-border pt-3 text-xs text-ink-muted">
              所有剧本都已绑定到某个世界；先在原世界解绑后再换绑。
            </p>
          )}
          <p className="mt-3 text-2xs text-ink-faint">
            {official ? "官方世界只读；Fork 为副本后可编辑地图与绑定。" : "绑定是 live 的：这里改世界名或简介，绑定项目卡会立即反映；地图在「打开地图」里编辑。"}
          </p>
        </Card>
      </section>

      <ConfirmDialog
        open={showDelete}
        onClose={() => setShowDelete(false)}
        onConfirm={remove}
        title="删除这个世界？"
        description="绑定关系会解除，项目本身和它们的剧本不会删除。此操作不可撤销。"
        confirmLabel="删除世界"
        danger
        loading={deleteWorld.isPending}
      />
      <ConfirmDialog
        open={Boolean(unbindTarget)}
        onClose={() => setUnbindTarget(null)}
        onConfirm={unbind}
        title="解绑这个剧本？"
        description={`“${unbindTarget?.title ?? ""}”会回到未绑定世界状态，项目内容不变。`}
        confirmLabel="解绑"
        loading={unbindProject.isPending}
      />
    </Shell>
  );
}