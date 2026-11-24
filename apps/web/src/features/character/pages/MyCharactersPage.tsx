import { useState, useEffect } from "react";

import { useUserCharacters } from "@/shared/hooks/useCharacters";
import { useStarterCharacters, useStarterFork } from "@/shared/hooks/useStarterCatalog";
import { usePagedList } from "@/shared/hooks/usePagedList";
import OfficialDivider from "@/shared/components/starter/OfficialDivider";
import Pagination from "@/shared/components/Pagination";
import CharacterCard from "@/features/character/components/CharacterCard";
import Shell from "@/shared/components/Shell";
import {
  Button,
  CardGrid,
  EmptyState,
  FilterToolbar,
  PageHeader,
  QueryStatePanel,
  WorkflowGuide,
} from "@/shared/components/ui";
import { routes } from "@/shared/lib/routes";
import { resolveQueryState } from "@/shared/lib/queryState";
import { getCreatorId } from "@/shared/lib/creatorId";
import { CHARACTER_WORKFLOW } from "@/shared/lib/workflowSteps";

const PAGE_SIZE = 12;

export default function MyCharactersPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const {
    data: allCharacters,
    isLoading,
    error,
  } = useUserCharacters(getCreatorId());
  const starter = useStarterCharacters();
  const { fork, forkingId } = useStarterFork("character", routes.characters.detail);

  const filtered =
    allCharacters?.filter((c) => {
      if (!debouncedSearch) return true;
      const term = debouncedSearch.toLowerCase();
      return (
        c.name.toLowerCase().includes(term) ||
        c.character_data?.anchor?.essence?.toLowerCase().includes(term) ||
        c.character_data?.anchor?.summary?.toLowerCase().includes(term) ||
        c.tags.some((t) => t.name.toLowerCase().includes(term))
      );
    }) || [];
  const official = (starter.data ?? []).filter((c) => {
    if (!debouncedSearch) return true;
    const term = debouncedSearch.toLowerCase();
    return (
      c.name.toLowerCase().includes(term) ||
      (c.character_data?.anchor?.summary ?? "").toLowerCase().includes(term)
    );
  });
  const paged = usePagedList(filtered, PAGE_SIZE);
  /** 四态互斥（错误压过空态）；判定逻辑与用例见 shared/lib/queryState.ts */
  const state = resolveQueryState({
    isLoading: isLoading || starter.isLoading,
    error: error ?? starter.error,
    count: filtered.length + official.length,
  });

  useEffect(() => {
    paged.setPage(1);
  }, [debouncedSearch]);

  return (
    <Shell>
      <PageHeader
        title="我的角色"
        description={
          allCharacters
            ? `${filtered.length} 个我的角色 · ${official.length} 个官方`
            : "管理和编辑你创建的角色"
        }
        action={
          <Button as="link" to={routes.characters.create} size="sm">
            创建新角色
          </Button>
        }
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="搜索我的角色..."
        className="mb-6"
      />

      {search && (
        <p className="-mt-2 mb-4 text-xs text-ink-muted">
          找到 {filtered.length} 个匹配角色
        </p>
      )}

      <QueryStatePanel
        state={state}
        error={error}
        errorTitle="加载角色失败"
        onRetry={() => window.location.reload()}
        empty={
          <EmptyState
            title={search ? "没有匹配的角色" : "你还没有创建角色"}
            description={search ? "试试其他关键词" : "开始创建你的第一个角色吧"}
            action={
              search ? undefined : { label: "创建角色", to: routes.characters.create }
            }
          >
            {!search && (
              <WorkflowGuide steps={CHARACTER_WORKFLOW} compact className="max-w-2xl" />
            )}
          </EmptyState>
        }
      >
        <CardGrid stagger density="portrait">
          {paged.page === 1 &&
            official.map((c) => (
            <CharacterCard
              key={c.id}
              character={c}
              official
              forking={forkingId === c.id}
              onFork={() => fork(c.id)}
            />
          ))}
          {paged.page === 1 && official.length > 0 && filtered.length > 0 && (
            <OfficialDivider hint="官方只读，可查看详情或 Fork 为副本" />
          )}
          {paged.pageItems.map((c) => (
            <CharacterCard key={c.id} character={c} showStatus />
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
