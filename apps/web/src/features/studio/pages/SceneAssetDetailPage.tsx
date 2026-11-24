import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { MapPin, Trash2 } from "lucide-react";

import Shell from "@/shared/components/Shell";
import Toast from "@/shared/components/Toast";
import ImageLightbox from "@/shared/components/ImageLightbox";
import { readScene, removeScene, updateScene } from "@/shared/storage/assetPoolSaves";
import { isOfficialCatalog } from "@/shared/storage/starterCatalogFork";
import { getCreatorId } from "@/shared/lib/creatorId";
import {
  BackLink,
  Badge,
  Button,
  CardIcon,
  CheckboxField,
  DetailEditPanel,
  DetailPanel,
  FormActions,
  ImageUpload,
  Input,
  Textarea,
} from "@/shared/components/ui";
import { getImageUrl } from "@/shared/lib/imageUrl";
import type { AssetSceneResponse, AssetSceneState } from "@/shared/types/asset";

export default function SceneAssetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [scene, setScene] = useState<AssetSceneResponse | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Record<string, any>>({});
  const [preview, setPreview] = useState<{ src: string; title: string } | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  const fetchScene = async () => {
    const data = await readScene(id!);
    setScene(data);
  };

  useEffect(() => {
    fetchScene();
  }, [id]);

  const showToast = (
    message: string,
    type: "success" | "error" = "success",
  ) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2500);
  };

  if (!scene)
    return (
      <Shell>
        <p className="py-20 text-center text-sm text-ink-muted">加载中...</p>
      </Shell>
    );

  const official = isOfficialCatalog(scene.catalog_key, scene.author_id);

  const openEdit = () => {
    if (official) return;
    setForm({
      name: scene.name,
      description: scene.description || "",
      location: scene.location || "",
      atmosphere: scene.atmosphere || "",
      era: scene.era || "",
      world_setting: scene.world_setting || "",
      rules: scene.rules || "",
      image_path: scene.image_path || "",
      states: (scene.states ?? []).map((state) => ({ ...state })),
      is_public: scene.is_public,
    });
    setEditing(true);
  };

  const states = (form.states ?? []) as AssetSceneState[];
  const setStates = (next: AssetSceneState[]) => setForm((p) => ({ ...p, states: next }));
  const addState = () =>
    setStates([
      ...states,
      { key: `state-${Date.now()}`, name: `状态 ${states.length + 1}`, image_path: null },
    ]);
  const updateState = (index: number, patch: Partial<AssetSceneState>) =>
    setStates(states.map((state, i) => (i === index ? { ...state, ...patch } : state)));
  const removeState = (index: number) =>
    setStates(states.filter((_, i) => i !== index));

  const save = async () => {
    await updateScene(
      id!,
      {
      name: form.name,
      description: form.description,
      location: form.location || null,
      atmosphere: form.atmosphere || null,
      era: form.era || null,
      world_setting: form.world_setting || null,
      rules: form.rules || null,
      image_path: form.image_path || null,
      states: (form.states ?? []) as AssetSceneState[],
        is_public: form.is_public || null,
      },
      getCreatorId(),
    );
    await fetchScene();
    setEditing(false);
    showToast("已保存");
  };

  const handleDelete = async () => {
    if (!confirm("删除？")) return;
    await removeScene(id!);
    navigate("/studio/scenes");
  };

  return (
    <Shell>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <div className="mb-6 flex items-center justify-between">
        <BackLink to="/studio/scenes">场景列表</BackLink>
        {!official && (
          <Button
            variant="ghost"
            size="sm"
            className="text-red-500 hover:text-red-600"
            icon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
            onClick={handleDelete}
          >
            删除
          </Button>
        )}
      </div>

      {official && (
        <p className="mb-4 text-xs text-ink-muted">
          官方场景只读；在场景列表点「Fork 为我的副本」后可编辑，副本不会影响官方原条目。
        </p>
      )}

      {editing ? (
        <DetailEditPanel>
          <div>
            <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-ink-muted">
              背景图（演出 bg 与舞台背景使用）
            </span>
            <ImageUpload
              value={getImageUrl(form.image_path || undefined) || ""}
              onChange={(u) => setForm((p) => ({ ...p, image_path: u }))}
            />
          </div>
          <Input
            label="名称"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          />
          <Textarea
            label="描述"
            value={form.description}
            onChange={(e) =>
              setForm((p) => ({ ...p, description: e.target.value }))
            }
            rows={3}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="地点"
              value={form.location}
              onChange={(e) =>
                setForm((p) => ({ ...p, location: e.target.value }))
              }
              placeholder="如：京都、太空站"
            />
            <Input
              label="时代"
              value={form.era}
              onChange={(e) => setForm((p) => ({ ...p, era: e.target.value }))}
              placeholder="如：现代、中世纪"
            />
          </div>
          <Input
            label="氛围"
            value={form.atmosphere}
            onChange={(e) =>
              setForm((p) => ({ ...p, atmosphere: e.target.value }))
            }
            placeholder="阴森、温暖、肃杀..."
          />
          <Input
            label="世界观"
            value={form.world_setting}
            onChange={(e) =>
              setForm((p) => ({ ...p, world_setting: e.target.value }))
            }
          />
          <Input
            label="规则"
            value={form.rules}
            onChange={(e) => setForm((p) => ({ ...p, rules: e.target.value }))}
          />
          <CheckboxField
            checked={!!form.is_public}
            onChange={(checked) =>
              setForm((p) => ({ ...p, is_public: checked }))
            }
            label="公开到大厅"
          />
          <div className="rounded-xl border border-border p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-ink">场景状态 / 子场景</p>
                <p className="text-2xs text-ink-muted">
                  同一场景的不同视图；在 AXS 里用 <code>@bg</code> 引用对应图片。
                </p>
              </div>
              <Button type="button" size="sm" variant="secondary" onClick={addState}>
                添加状态
              </Button>
            </div>
            {states.length === 0 ? (
              <p className="py-4 text-center text-xs text-ink-muted">
                还没有状态图。封面图仍会作为默认背景。
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {states.map((state, index) => (
                  <div key={`${state.key}-${index}`} className="space-y-2 rounded-lg border border-border p-3">
                    <ImageUpload
                      value={getImageUrl(state.image_path || undefined) || ""}
                      onChange={(url) => updateState(index, { image_path: url })}
                    />
                    <Input
                      label="状态名"
                      value={state.name}
                      onChange={(e) => updateState(index, { name: e.target.value })}
                    />
                    <Input
                      label="key"
                      value={state.key}
                      onChange={(e) => updateState(index, { key: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => removeState(index)}
                      className="text-2xs text-ink-muted hover:text-red-500"
                    >
                      删除该状态
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <FormActions onSave={save} onCancel={() => setEditing(false)} />
        </DetailEditPanel>
      ) : (
        <DetailPanel
          title={scene.name}
          description={scene.description || "暂无描述"}
          leading={
            <CardIcon>
              <MapPin className="h-5 w-5" strokeWidth={1.75} />
            </CardIcon>
          }
          badges={
            official ? (
              <Badge variant="brand" size="sm">
                官方 · 只读
              </Badge>
            ) : undefined
          }
          onEdit={official ? undefined : openEdit}
        >
          {scene.image_path && (
            <img
              src={getImageUrl(scene.image_path) || ""}
              alt={scene.name}
              className="mb-4 h-40 w-full rounded-xl object-cover"
            />
          )}
          {(scene.states?.length ?? 0) > 0 && (
            <div className="mb-4">
              <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                场景状态
              </span>
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {scene.states!.map((state) => {
                  const src = getImageUrl(state.image_path);
                  return (
                    <button
                      key={state.key}
                      type="button"
                      disabled={!src}
                      onClick={() => src && setPreview({ src, title: state.name })}
                      className="group overflow-hidden rounded-xl border border-border text-left transition-colors hover:border-brand/40 disabled:cursor-default"
                    >
                      {src ? (
                        <img src={src} alt="" className="h-24 w-full object-cover" />
                      ) : (
                        <div className="flex h-24 items-center justify-center bg-canvas text-xs text-ink-faint">
                          无图
                        </div>
                      )}
                      <span className="block px-2 py-1.5 text-xs text-ink-muted">
                        {state.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="mb-4 grid grid-cols-2 gap-4 text-sm">
            {scene.location && (
              <div>
                <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  地点
                </span>
                <p className="mt-1 text-ink">{scene.location}</p>
              </div>
            )}
            {scene.era && (
              <div>
                <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  时代
                </span>
                <p className="mt-1 text-ink">{scene.era}</p>
              </div>
            )}
            {scene.atmosphere && (
              <div>
                <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                  氛围
                </span>
                <p className="mt-1 text-ink">{scene.atmosphere}</p>
              </div>
            )}
          </div>
          {scene.world_setting && (
            <div className="mb-4">
              <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                世界观
              </span>
              <p className="mt-1 text-sm text-ink">{scene.world_setting}</p>
            </div>
          )}
          {scene.rules && (
            <div className="mb-4">
              <span className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                规则
              </span>
              <p className="mt-1 text-sm text-ink">{scene.rules}</p>
            </div>
          )}
          <div className="flex flex-wrap gap-1.5">
            <Badge variant={scene.is_public ? "emerald" : "default"} size="sm">
              {scene.is_public ? "公开" : "私有"}
            </Badge>
            {(scene.ref_count ?? 0) > 0 && (
              <Badge variant="default" size="sm">
                {scene.ref_count} 个剧本引用
              </Badge>
            )}
            {scene.tags.map((t) => (
              <Badge key={t} variant="brand" size="sm">
                {t}
              </Badge>
            ))}
          </div>
        </DetailPanel>
      )}

      <ImageLightbox
        src={preview?.src ?? null}
        alt={preview?.title ?? ""}
        title={preview?.title}
        onClose={() => setPreview(null)}
      />
    </Shell>
  );
}
