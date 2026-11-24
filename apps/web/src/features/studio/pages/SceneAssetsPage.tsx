import { useId, useState } from "react";
import { MapPin, Plus } from "lucide-react";

import {
  useSceneAssets,
  useCreateSceneAsset,
  SCENE_ASSET_KEYS,
} from "@/shared/hooks/useAssets";
import { useStarterScenes, useStarterFork } from "@/shared/hooks/useStarterCatalog";
import { usePagedList } from "@/shared/hooks/usePagedList";
import { useQueryClient } from "@tanstack/react-query";
import DiscoverBrowseLink from "@/features/discover/components/DiscoverBrowseLink";
import OfficialDivider from "@/shared/components/starter/OfficialDivider";
import Pagination from "@/shared/components/Pagination";
import SceneCard from "../components/SceneCard";
import Shell from "@/shared/components/Shell";
import {
  Badge,
  Button,
  CardGrid,
  EmptyState,
  Input,
  Modal,
  ModalActions,
  PageHeader,
  QueryStatePanel,
  Textarea,
  WorkflowGuide,
} from "@/shared/components/ui";
import { getCreatorId } from "@/shared/lib/creatorId";
import { routes } from "@/shared/lib/routes";
import { removeScene } from "@/shared/storage/assetPoolSaves";
import { isOfficialCatalog } from "@/shared/storage/starterCatalogFork";
import { SCENE_WORKFLOW } from "@/shared/lib/workflowSteps";
import { resolveQueryState } from "@/shared/lib/queryState";

const emptyForm = {
  name: "",
  description: "",
  location: "",
  atmosphere: "",
  era: "",
  world_setting: "",
  rules: "",
  tagInput: "",
  is_public: false,
  tags: [] as string[],
};

export default function SceneAssetsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const tagLabelId = useId();
  const [form, setForm] = useState(emptyForm);

  const { data: scenes, isLoading, error } = useSceneAssets({ author_id: getCreatorId() });
  const createScene = useCreateSceneAsset();
  const starter = useStarterScenes();
  const { fork, forkingId } = useStarterFork("scene", routes.scene);
  const qc = useQueryClient();
  const personalScenes = (scenes ?? []).filter(
    (s) => !isOfficialCatalog(s.catalog_key, s.author_id),
  );
  const official = starter.data ?? [];
  const paged = usePagedList(personalScenes, 12);

  const addTag = () => {
    const t = form.tagInput.trim();
    if (t && !form.tags.includes(t)) {
      setForm({ ...form, tags: [...form.tags, t], tagInput: "" });
    }
  };

  const handleCreate = () => {
    if (!form.name.trim()) return;
    createScene.mutate(
      {
        name: form.name.trim(),
        description: form.description,
        location: form.location || undefined,
        atmosphere: form.atmosphere || undefined,
        era: form.era || undefined,
        world_setting: form.world_setting || undefined,
        rules: form.rules || undefined,
        tags: form.tags,
        is_public: form.is_public,
      },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: SCENE_ASSET_KEYS.all });
          setShowCreate(false);
          setForm({ ...emptyForm, is_public: form.is_public });
        },
      },
    );
  };

  const handleDelete = async (id: string) => {
    // 走分派口而不是 sceneAssetApi：桌面态这样删是"提示成功、下次打开还在"，
    // 比报个网络错误更难发现。清单已经是本地读的，删除必须同一条路。
    await removeScene(id);
    qc.invalidateQueries({ queryKey: SCENE_ASSET_KEYS.all });
  };

  return (
    <Shell>
      <PageHeader
        title="场景"
        description={
          scenes
            ? `${personalScenes.length} 个我的场景 · ${official.length} 个官方`
            : "世界观、地理与舞台设定"
        }
        action={
          <div className="flex items-center gap-2">
            <DiscoverBrowseLink tab="scenes" />
            <Button
              size="sm"
              icon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
              onClick={() => setShowCreate(true)}
            >
              新建场景
            </Button>
          </div>
        }
      />

      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="新建场景"
        size="lg"
        footer={
          <ModalActions
            onCancel={() => setShowCreate(false)}
            onConfirm={handleCreate}
            confirmLabel={createScene.isPending ? "创建中..." : "创建"}
            loading={createScene.isPending}
            disabled={!form.name.trim()}
          />
        }
      >
        <div className="space-y-4">
          <Input
            label="名称"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="场景名称"
            autoFocus
          />
          <Textarea
            label="描述"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="场景描述"
            rows={3}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="地点"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="如：京都、太空站"
            />
            <Input
              label="时代"
              value={form.era}
              onChange={(e) => setForm({ ...form, era: e.target.value })}
              placeholder="如：现代、中世纪"
            />
          </div>
          <Input
            label="氛围"
            value={form.atmosphere}
            onChange={(e) => setForm({ ...form, atmosphere: e.target.value })}
            placeholder="阴森、温暖、肃杀..."
          />
          <Input
            label="世界观"
            value={form.world_setting}
            onChange={(e) =>
              setForm({ ...form, world_setting: e.target.value })
            }
            placeholder="所属世界观"
          />
          <Input
            label="规则"
            value={form.rules}
            onChange={(e) => setForm({ ...form, rules: e.target.value })}
            placeholder="场景特殊规则"
          />
          <div>
            <label htmlFor={tagLabelId} className="mb-1.5 block text-xs font-medium text-ink-muted">
              标签
            </label>
            <div className="mb-2 flex items-center gap-2">
              <Input
                id={tagLabelId}
                value={form.tagInput}
                onChange={(e) => setForm({ ...form, tagInput: e.target.value })}
                onKeyDown={(e) =>
                  e.key === "Enter" && (e.preventDefault(), addTag())
                }
                placeholder="添加标签"
              />
              <Button type="button" variant="secondary" size="sm" className="shrink-0 px-4" onClick={addTag}>
                添加
              </Button>
            </div>
            <div className="flex flex-wrap gap-1">
              {form.tags.map((t) => (
                <Badge
                  key={t}
                  variant="brand"
                  size="sm"
                  onRemove={() =>
                    setForm({
                      ...form,
                      tags: form.tags.filter((x) => x !== t),
                    })
                  }
                >
                  {t}
                </Badge>
              ))}
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-muted">
            <input
              type="checkbox"
              checked={form.is_public}
              onChange={(e) =>
                setForm({ ...form, is_public: e.target.checked })
              }
              className="rounded border-border text-brand focus:ring-brand/20"
            />
            公开到 Discover
          </label>
        </div>
      </Modal>

      <QueryStatePanel
        state={resolveQueryState({
          isLoading: isLoading || starter.isLoading,
          error: error ?? starter.error,
          count: personalScenes.length + official.length,
        })}
        error={error}
        errorTitle="场景清单读取失败"
        onRetry={() => window.location.reload()}
        loading={<p className="py-10 text-center text-sm text-ink-muted">加载中...</p>}
        empty={
          <EmptyState icon={MapPin} title="还没有场景" description="创建第一个场景">
            <WorkflowGuide steps={SCENE_WORKFLOW} compact className="max-w-2xl" />
          </EmptyState>
        }
      >
        <CardGrid stagger>
          {paged.page === 1 &&
            official.map((s) => (
            <SceneCard
              key={s.id}
              scene={s}
              official
              forking={forkingId === s.id}
              onFork={() => fork(s.id)}
              onDelete={() => undefined}
            />
          ))}
          {paged.page === 1 && official.length > 0 && personalScenes.length > 0 && (
            <OfficialDivider hint="官方只读，可查看详情或 Fork 为副本" />
          )}
          {paged.pageItems.map((s) => (
            <SceneCard
              key={s.id}
              scene={s}
              onDelete={() => {
                if (confirm("删除？")) handleDelete(s.id);
              }}
            />
          ))}
        </CardGrid>
        <Pagination
          page={paged.page}
          pageCount={paged.pageCount}
          total={paged.total}
          onChange={paged.setPage}
        />
      </QueryStatePanel>
    </Shell>
  );
}
