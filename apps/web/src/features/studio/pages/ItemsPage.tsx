import { useEffect, useId, useState } from "react";
import { Plus, Package } from "lucide-react";

import { useItems, useCreateItem, useDeleteItem } from "@/shared/hooks/useAssets";
import { useStarterItems, useStarterFork } from "@/shared/hooks/useStarterCatalog";
import { usePagedList } from "@/shared/hooks/usePagedList";
import DiscoverBrowseLink from "@/features/discover/components/DiscoverBrowseLink";
import OfficialDivider from "@/shared/components/starter/OfficialDivider";
import Pagination from "@/shared/components/Pagination";
import ItemCard from "../components/ItemCard";
import Shell from "@/shared/components/Shell";
import {
  Badge,
  Button,
  CardGrid,
  EmptyState,
  FilterChip,
  FilterToolbar,
  Input,
  Modal,
  ModalActions,
  PageHeader,
  QueryStatePanel,
  Select,
  Textarea,
  WorkflowGuide,
} from "@/shared/components/ui";
import { getCreatorId } from "@/shared/lib/creatorId";
import { routes } from "@/shared/lib/routes";
import { isOfficialCatalog } from "@/shared/storage/starterCatalogFork";
import { ITEM_WORKFLOW } from "@/shared/lib/workflowSteps";
import { resolveQueryState } from "@/shared/lib/queryState";

const ITEM_CATEGORIES = ["日常", "魔幻", "科技", "关键道具"];
const ITEM_RARITIES = ["普通", "稀有", "传说"];

const emptyForm = {
  name: "",
  description: "",
  category: "日常",
  rarity: "普通",
  is_public: false,
  effects: [] as string[],
  mechanism_tags: [] as string[],
  effectInput: "",
  tagInput: "",
};

export default function ItemsPage() {
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const mechanismTagId = useId();
  const effectTagId = useId();
  const [categoryFilter, setCategoryFilter] = useState("");

  const { data: items, isLoading, error } = useItems({ author_id: getCreatorId() });
  const createItem = useCreateItem();
  const deleteItem = useDeleteItem();
  const starter = useStarterItems();
  const { fork, forkingId } = useStarterFork("item", routes.item);

  const addEffect = () => {
    const v = form.effectInput.trim();
    if (v && !form.effects.includes(v))
      setForm({ ...form, effects: [...form.effects, v], effectInput: "" });
  };
  const addTag = () => {
    const v = form.tagInput.trim();
    if (v && !form.mechanism_tags.includes(v))
      setForm({
        ...form,
        mechanism_tags: [...form.mechanism_tags, v],
        tagInput: "",
      });
  };

  const handleCreate = () => {
    if (!form.name.trim()) return;
    createItem.mutate({
      name: form.name.trim(),
      description: form.description,
      category: form.category,
      rarity: form.rarity,
      is_public: form.is_public,
      effects: form.effects,
      mechanism_tags: form.mechanism_tags,
    });
    setShowCreate(false);
    setForm(emptyForm);
  };

  const filteredItems = (items || [])
    .filter((item) => !isOfficialCatalog(item.catalog_key, item.author_id))
    .filter((item) => !categoryFilter || item.category === categoryFilter);
  const official = (starter.data ?? []).filter(
    (item) => !categoryFilter || item.category === categoryFilter,
  );
  const paged = usePagedList(filteredItems, 12);

  useEffect(() => {
    paged.setPage(1);
  }, [categoryFilter]);

  return (
    <Shell>
      <PageHeader
        title="道具"
        description={
          items
            ? `${filteredItems.length} 个我的道具 · ${official.length} 个官方`
            : "管理物品、装备与特殊机制"
        }
        action={
          <div className="flex items-center gap-2">
            <DiscoverBrowseLink tab="items" />
            <Button
              size="sm"
              icon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
              onClick={() => setShowCreate(true)}
            >
              新建道具
            </Button>
          </div>
        }
      />

      <div className="mb-6" />

      <FilterToolbar className="mb-6">
        <FilterChip
          label="全部"
          active={!categoryFilter}
          onClick={() => setCategoryFilter("")}
        />
        {ITEM_CATEGORIES.map((c) => (
          <FilterChip
            key={c}
            label={c}
            active={categoryFilter === c}
            onClick={() => setCategoryFilter(categoryFilter === c ? "" : c)}
          />
        ))}
      </FilterToolbar>

      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="新建道具"
        size="lg"
        footer={
          <ModalActions
            onCancel={() => setShowCreate(false)}
            onConfirm={handleCreate}
            confirmLabel="创建"
            disabled={!form.name.trim()}
          />
        }
      >
        <div className="space-y-4">
          <Input
            label="名称"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="道具名称"
            autoFocus
          />
          <Textarea
            label="描述"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="道具描述"
            rows={2}
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-1.5 text-xs font-medium text-ink-muted">分类</p>
              <div className="mb-2 flex flex-wrap gap-1">
                {ITEM_CATEGORIES.map((c) => (
                  <FilterChip
                    key={c}
                    label={c}
                    active={form.category === c}
                    onClick={() => setForm({ ...form, category: c })}
                  />
                ))}
              </div>
              <Select
                label="或选择分类"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
            <Select
              label="稀有度"
              value={form.rarity}
              onChange={(e) => setForm({ ...form, rarity: e.target.value })}
            >
              {ITEM_RARITIES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label htmlFor={mechanismTagId} className="mb-1.5 block text-xs font-medium text-ink-muted">
              机制标签
            </label>
            <div className="mb-2 flex gap-2">
              <Input
                id={mechanismTagId}
                value={form.tagInput}
                onChange={(e) => setForm({ ...form, tagInput: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder="如：骰子、好感度、背包"
                className="text-xs"
              />
              <Button type="button" variant="secondary" size="sm" onClick={addTag}>
                添加
              </Button>
            </div>
            <div className="flex flex-wrap gap-1">
              {form.mechanism_tags.map((t) => (
                <Badge
                  key={t}
                  variant="amber"
                  size="sm"
                  onRemove={() =>
                    setForm({
                      ...form,
                      mechanism_tags: form.mechanism_tags.filter((x) => x !== t),
                    })
                  }
                >
                  {t}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor={effectTagId} className="mb-1.5 block text-xs font-medium text-ink-muted">
              效果标签
            </label>
            <div className="mb-2 flex gap-2">
              <Input
                id={effectTagId}
                value={form.effectInput}
                onChange={(e) =>
                  setForm({ ...form, effectInput: e.target.value })
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    addEffect();
                  }
                }}
                placeholder="如：治疗、伤害、解锁"
                className="text-xs"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={addEffect}
              >
                添加
              </Button>
            </div>
            <div className="flex flex-wrap gap-1">
              {form.effects.map((e) => (
                <Badge
                  key={e}
                  variant="brand"
                  size="sm"
                  onRemove={() =>
                    setForm({
                      ...form,
                      effects: form.effects.filter((x) => x !== e),
                    })
                  }
                >
                  {e}
                </Badge>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-muted">
            <input
              type="checkbox"
              checked={form.is_public}
              onChange={(e) => setForm({ ...form, is_public: e.target.checked })}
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
          count: filteredItems.length + official.length,
        })}
        error={error}
        errorTitle="道具清单读取失败"
        onRetry={() => window.location.reload()}
        loading={<p className="py-10 text-center text-sm text-ink-muted">加载中...</p>}
        empty={
          <EmptyState
            icon={Package}
            title={categoryFilter ? "该分类下暂无道具" : "还没有道具"}
            description="创建第一个道具"
          >
            {!categoryFilter && (
              <WorkflowGuide steps={ITEM_WORKFLOW} compact className="max-w-2xl" />
            )}
          </EmptyState>
        }
      >
        <CardGrid stagger>
          {paged.page === 1 &&
            official.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              official
              forking={forkingId === item.id}
              onFork={() => fork(item.id)}
              onDelete={() => undefined}
            />
          ))}
          {paged.page === 1 && official.length > 0 && filteredItems.length > 0 && (
            <OfficialDivider hint="官方只读，可查看详情或 Fork 为副本" />
          )}
          {paged.pageItems.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              onDelete={() => {
                if (confirm("删除？")) deleteItem.mutate(item.id);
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
