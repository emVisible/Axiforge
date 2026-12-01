import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { WorldDocument, WorldPage, WorldPageKind, WorldRegion } from "@axiforge/core";
import type { ProjectSceneResponse } from "@/shared/types/project";
import { FIELD, LABEL, Section } from "./worldInspectorUi";
import { PAGE_KIND_LABEL, pageDescendantIds, pageTree } from "./worldDraft";
import { MAP_BACKGROUNDS } from "@/shared/lib/worldMapAssets";

export default function WorldPageInspector({
  doc,
  page,
  breadcrumb,
  regionList,
  onUpdatePage,
  onDeletePage,
  onAddRegion,
  onUpdateRegion,
  onDeleteRegion,
  scenes,
  onImportScene,
}: {
  doc: WorldDocument;
  page: WorldPage;
  breadcrumb: string;
  regionList: readonly WorldRegion[];
  onUpdatePage: (patch: Partial<Omit<WorldPage, "id">>) => void;
  onDeletePage: () => void;
  onAddRegion: () => void;
  onUpdateRegion: (regionId: string, patch: Partial<Omit<WorldRegion, "id">>) => void;
  onDeleteRegion: (regionId: string) => void;
  scenes: readonly ProjectSceneResponse[];
  onImportScene: (sceneId: string) => void;
}) {
  const [sceneToImport, setSceneToImport] = useState("");
  return (
    <>
      <div className="px-4 py-3">
        <p className="text-3xs text-ink-muted">地图页</p>
        <h2 className="truncate text-sm font-medium text-ink">{page.name}</h2>
        <p className="truncate text-3xs text-ink-muted">{breadcrumb}</p>
      </div>
      <Section title="页面">
        <label className="block">
          <span className={LABEL}>名称</span>
          <input
            aria-label="地图页名称"
            value={page.name}
            onChange={(event) => onUpdatePage({ name: event.target.value })}
            className={FIELD}
          />
        </label>
        <label className="block">
          <span className={LABEL}>页类型</span>
          <select
            aria-label="地图页类型"
            value={page.kind}
            onChange={(event) => onUpdatePage({ kind: event.target.value as WorldPageKind })}
            className={FIELD}
          >
            {(Object.entries(PAGE_KIND_LABEL) as [WorldPageKind, string][]).map(
              ([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ),
            )}
          </select>
        </label>
        <label className="block">
          <span className={LABEL}>上级页</span>
          <select
            aria-label="上级地图页"
            value={page.parentPageId ?? ""}
            onChange={(event) => onUpdatePage({ parentPageId: event.target.value || null })}
            className={FIELD}
          >
            <option value="">（根页）</option>
            {pageTree(doc)
              .filter(
                ({ page: item }) =>
                  item.id !== page.id && !pageDescendantIds(doc, page.id).has(item.id),
              )
              .map(({ page: item, depth }) => (
                <option key={item.id} value={item.id}>
                  {"· ".repeat(depth)}
                  {item.name}
                </option>
              ))}
          </select>
        </label>
        <label className="block">
          <span className={LABEL}>底图</span>
          <input
            aria-label="地图底图"
            list="world-background-options"
            value={page.image ?? ""}
            onChange={(event) => onUpdatePage({ image: event.target.value || null })}
            placeholder="bg:echo/exterior 或 assets/map.jpg"
            className={FIELD}
          />
          <datalist id="world-background-options">
            {MAP_BACKGROUNDS.map((background) => (
              <option key={background.id} value={background.id}>
                {background.name}
              </option>
            ))}
          </datalist>
        </label>
        <label className="block">
          <span className={LABEL}>默认缩放</span>
          <input
            type="number"
            aria-label="默认缩放"
            min={0.6}
            max={2.6}
            step={0.1}
            value={page.defaultZoom}
            onChange={(event) => onUpdatePage({ defaultZoom: Number(event.target.value) })}
            className={FIELD}
          />
        </label>
      </Section>
      <Section title="从场景新建地点">
        {scenes.length === 0 ? (
          <p className="text-3xs text-ink-muted">工程还没有场景；先在剪辑台建一个。</p>
        ) : (
          <div className="flex gap-2">
            <select
              aria-label="选择场景"
              value={sceneToImport}
              onChange={(event) => setSceneToImport(event.target.value)}
              className={FIELD}
            >
              <option value="">选择场景…</option>
              {scenes.map((scene) => (
                <option key={scene.id} value={scene.id}>{scene.title}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={!sceneToImport}
              onClick={() => sceneToImport && onImportScene(sceneToImport)}
              className="shrink-0 rounded-lg border border-border px-2 text-3xs text-ink-muted hover:border-accent/40 hover:text-accent disabled:opacity-40"
            >
              导入地点
            </button>
          </div>
        )}
      </Section>
      <Section title="区域">
        <div className="space-y-2">
          {regionList.length === 0 && (
            <p className="text-3xs text-ink-muted">区域用来给地点分片，不画边界。</p>
          )}
          {regionList.map((region) => (
            <div key={region.id} className="rounded-lg border border-border bg-canvas p-2">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label={`区域 ${region.name} 颜色`}
                  value={region.color ?? "#6b7f8a"}
                  onChange={(event) => onUpdateRegion(region.id, { color: event.target.value })}
                  className="h-6 w-6 rounded border-0 bg-transparent p-0"
                />
                <input
                  aria-label="区域名称"
                  value={region.name}
                  onChange={(event) => onUpdateRegion(region.id, { name: event.target.value })}
                  className="min-w-0 flex-1 border-b border-transparent bg-transparent text-xs text-ink outline-none focus:border-border"
                />
                <button
                  type="button"
                  aria-label={`删除区域 ${region.name}`}
                  onClick={() => onDeleteRegion(region.id)}
                  className="text-ink-muted/50 hover:text-rose-300"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
              <input
                aria-label="区域标签"
                value={region.tags.join(", ")}
                onChange={(event) =>
                  onUpdateRegion(region.id, {
                    tags: event.target.value.split(",").map((tag) => tag.trim()).filter(Boolean),
                  })
                }
                placeholder="terrain:stone, climate:rainy"
                className="mt-2 w-full rounded border border-border bg-surface px-2 py-1 text-3xs text-ink outline-none"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={onAddRegion}
            className="flex items-center gap-1 text-3xs text-accent hover:text-accent/80"
          >
            <Plus className="h-3 w-3" />
            新区域
          </button>
        </div>
      </Section>
      <Section title="危险区">
        <button
          type="button"
          onClick={onDeletePage}
          className="flex items-center gap-1 text-3xs text-ink-muted hover:text-rose-300"
        >
          <Trash2 className="h-3 w-3" />
          删除这一页与子页
        </button>
      </Section>
    </>
  );
}
