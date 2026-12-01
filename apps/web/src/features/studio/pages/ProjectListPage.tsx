import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { FileUp, Plus, ScrollText } from "lucide-react";

import {
  useProjects,
  useCreateProject,
  useDeleteProject,
} from "@/shared/hooks/useProjects";
import DiscoverBrowseLink from "@/features/discover/components/DiscoverBrowseLink";
import { isLocalOnlyDeployment } from "@/shared/lib/deployment";
import { resolveQueryState } from "@/shared/lib/queryState";
import Shell from "@/shared/components/Shell";
import {
  Button,
  EmptyState,
  FilterChip,
  FilterToolbar,
  PageHeader,
  QueryStatePanel,
  SegmentedControl,
  Select,
  WorkflowGuide,
} from "@/shared/components/ui";
import type { ProjectResponse } from "@/shared/types/project";
import { getCreatorId } from "@/shared/lib/creatorId";
import { getStorageProvider, importProjectFromAxsp, openBinaryFile } from "@/shared/storage";
import { PROJECT_WORKFLOW } from "@/shared/lib/workflowSteps";
import { projectApi } from "@/shared/api/editor";
import { OFFICIAL_STORIES } from "@/shared/storage/officialStories";
import { usePagedList } from "@/shared/hooks/usePagedList";
import { useProjectWorldBindings, useWorlds } from "@/shared/hooks/useWorlds";
import ProjectLibraryGrid from "../components/ProjectLibraryGrid";
import TemplateProjectGrid from "../components/TemplateProjectGrid";
import ProjectContentSearch from "../components/ProjectContentSearch";
import NewProjectDialog from "../components/NewProjectDialog";

const MECHANISMS = [
  "日常校园",
  "密室逃脱",
  "末日生存",
  "悬疑推理",
  "奇幻冒险",
  "星际探索",
  "宫廷权谋",
  "赛博朋克",
];
const GENRES = ["恋爱", "悬疑", "科幻", "奇幻", "历史", "恐怖", "喜剧", "正剧"];

export default function ProjectListPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [tab, setTab] = useState<"my" | "template">("my");
  /** 桌面离线态：标签/机制/类型/模板/发现入口都依赖云端元数据，直接不给（见 deployment.ts） */
  const localOnly = isLocalOnlyDeployment();
  const [templates, setTemplates] = useState<ProjectResponse[]>([]);
  const [forkingId, setForkingId] = useState<string | null>(null);
  const [filterTags, setFilterTags] = useState<string[]>([]);
  const [filterMechanism, setFilterMechanism] = useState("");
  const [filterGenre, setFilterGenre] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  /** 写侧失败的可读原因（创建/删除共用；桌面上的本地库故障必须看得见） */
  const [opError, setOpError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filterMeta, setFilterMeta] = useState(false);
  const [contentSearch, setContentSearch] = useState(false);
  const navigate = useNavigate();

  const { data: projects, isLoading, error } = useProjects(
    tab === "my" ? { author_id: getCreatorId() } : undefined,
  );
  const createProject = useCreateProject();
  const deleteProject = useDeleteProject();
  const projectIds = (projects ?? []).map((project) => project.id);
  const { data: worlds = [] } = useWorlds();
  const { data: projectBindings = {} } = useProjectWorldBindings(projectIds);
  const worldNames = new Map(worlds.map((world) => [world.id, world.title]));
  const projectWorldNames = new Map(
    Object.entries(projectBindings)
      .map(([projectId, binding]) => [projectId, worldNames.get(binding.worldId)] as const)
      .filter((entry): entry is readonly [string, string] => Boolean(entry[1])),
  );

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (tab !== "template") return;
    projectApi.listTemplates({ limit: 50 }).then(setTemplates).catch(() => setTemplates([]));
  }, [tab]);

  const handleFork = async (id: string) => {
    setForkingId(id);
    try {
      const forked = await projectApi.fork(id, { author_id: getCreatorId() });
      navigate(`/studio/projects/${forked.id}`);
    } catch {
      setForkingId(null);
    }
  };

  const allTags = [...new Set((projects || []).flatMap((p) => p.theme_tags))].sort();

  const filtered = (projects || []).filter((p) => {
    if (
      debouncedSearch &&
      !p.title.toLowerCase().includes(debouncedSearch.toLowerCase()) &&
      !p.description.toLowerCase().includes(debouncedSearch.toLowerCase())
    )
      return false;
    if (
      filterTags.length > 0 &&
      !filterTags.some((t) => p.theme_tags.includes(t))
    )
      return false;
    if (filterMechanism && p.mechanism !== filterMechanism) return false;
    if (filterGenre && p.genre !== filterGenre) return false;
    if (filterMeta && !p.is_meta) return false;
    return true;
  });

  const hasFilters = filterTags.length > 0 || filterMechanism || filterGenre;
  const officialStories = OFFICIAL_STORIES.filter(
    (story) =>
      !debouncedSearch ||
      story.title.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      story.description.toLowerCase().includes(debouncedSearch.toLowerCase()),
  );
  const paged = usePagedList(filtered, 9);
  /** 四态互斥：错误不得显示成「还没有剧本」（判定与用例见 shared/lib/queryState.ts） */
  const state = resolveQueryState({
    isLoading,
    error,
    count: filtered.length + officialStories.length,
  });
  const filterCount = [filterTags.length, filterMechanism, filterGenre].filter(
    Boolean,
  ).length;

  useEffect(() => {
    paged.setPage(1);
  }, [debouncedSearch, filterTags, filterMechanism, filterGenre, filterMeta]);

  const handleCreate = async (title: string) => {
    try {
      const project = await createProject.mutateAsync({
        title,
        author_id: getCreatorId(),
      });
      setShowCreate(false);
      setOpError(null);
      navigate(`/studio/projects/${project.id}`);
    } catch (e) {
      /*
       * 原先这里是 `catch {}` + 关窗 + 清空标题：失败被演成「用户自己关掉了弹窗」，
       * 输入也一起丢了。桌面首屏的「新建剧本」正是这样什么都不发生的。
       */
      setOpError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <Shell>
      <PageHeader
        title="剧本"
        description={
          projects
            ? `${filtered.length} 部我的剧本 · ${officialStories.length} 部官方`
            : "创建和管理叙事剧本"
        }
        action={
          <div className="flex items-center gap-2">
            <DiscoverBrowseLink tab="projects" />
            <Button
              size="sm"
              variant="ghost"
              icon={<FileUp className="h-4 w-4" strokeWidth={1.75} />}
              onClick={async () => {
                const bytes = await openBinaryFile(".axsp");
                if (!bytes) return;
                try {
                  const provider = await getStorageProvider();
                  const res = await importProjectFromAxsp(provider, bytes);
                  if (res.ok) {
                    navigate(`/studio/projects/${res.data.id}`);
                  } else {
                    alert(`导入失败：${res.error.code === "corrupted" ? "文件格式不正确" : (res.error.code + " — " + ((res.error as {detail?: string}).detail ?? ""))}`);
                  }
                } catch {
                  alert("导入失败：文件无法读取");
                }
              }}
            >
              导入 .axsp
            </Button>
            <Button
              size="sm"
              icon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
              onClick={() => {
                setOpError(null);
                setShowCreate(true);
              }}
            >
              新建剧本
            </Button>
          </div>
        }
      />

      <FilterToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="搜索剧本..."
        expanded={
          showFilters ? (
            <div className="space-y-4">
              {allTags.length > 0 && (
                <div>
                  <p className="mb-2 text-2xs font-medium uppercase tracking-wider text-ink-muted">
                    标签
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {allTags.map((t) => (
                      <FilterChip
                        key={t}
                        label={t}
                        active={filterTags.includes(t)}
                        onClick={() =>
                          setFilterTags((prev) =>
                            prev.includes(t)
                              ? prev.filter((x) => x !== t)
                              : [...prev, t],
                          )
                        }
                      />
                    ))}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="机制"
                  value={filterMechanism}
                  onChange={(e) => setFilterMechanism(e.target.value)}
                >
                  <option value="">全部</option>
                  {MECHANISMS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
                <Select
                  label="题材"
                  value={filterGenre}
                  onChange={(e) => setFilterGenre(e.target.value)}
                >
                  <option value="">全部</option>
                  {GENRES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          ) : undefined
        }
      >
        {localOnly && (
          <FilterChip
            label="正文"
            active={contentSearch}
            onClick={() => setContentSearch((value) => !value)}
          />
        )}
        {!localOnly && (
          <>
            <FilterChip
              label="元剧本"
              active={filterMeta}
              onClick={() => setFilterMeta(!filterMeta)}
              className="inline-flex items-center gap-1"
            />
            <SegmentedControl
              value={tab}
              onChange={setTab}
              options={[
                { value: "my", label: "我的" },
                { value: "template", label: "模板" },
              ]}
            />
            <Button
              variant={showFilters || hasFilters ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
            >
              筛选{filterCount > 0 ? ` (${filterCount})` : ""}
            </Button>
            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                className="text-red-500 hover:text-red-600"
                onClick={() => {
                  setFilterTags([]);
                  setFilterMechanism("");
                  setFilterGenre("");
                }}
              >
                清除
              </Button>
            )}
          </>
        )}
      </FilterToolbar>

      <NewProjectDialog
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreate={handleCreate}
        pending={createProject.isPending}
        error={opError}
      />

      {opError && !showCreate && (
        <p role="alert" className="mb-3 text-sm text-danger">
          {opError}
        </p>
      )}

      <ProjectContentSearch
        query={debouncedSearch}
        active={contentSearch && localOnly && tab === "my"}
        onOpen={(projectId) => navigate(`/studio/projects/${projectId}`)}
      />

      {tab === "template" ? (
        templates.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title="暂无模板"
            description="官方或社区发布的元剧本会出现在这里，可一键 Fork 为你的作品"
          >
            <WorkflowGuide steps={PROJECT_WORKFLOW} compact className="max-w-2xl" />
          </EmptyState>
        ) : (
          <TemplateProjectGrid
            templates={templates}
            forkingId={forkingId}
            onFork={handleFork}
          />
        )
      ) : (
        <QueryStatePanel
          state={state}
          error={error}
          errorTitle="剧本清单读取失败"
          onRetry={() => window.location.reload()}
          loading={<p className="py-10 text-center text-sm text-ink-muted">加载中...</p>}
          empty={
            <EmptyState
              icon={ScrollText}
              title={hasFilters || filterMeta ? "没有匹配的剧本" : "还没有剧本"}
              description={
                hasFilters || filterMeta ? "试试调整筛选条件" : "创建第一个叙事剧本"
              }
            >
              {!hasFilters && !filterMeta && (
                <WorkflowGuide steps={PROJECT_WORKFLOW} compact className="max-w-2xl" />
              )}
            </EmptyState>
          }
        >
          <ProjectLibraryGrid
            projects={paged.pageItems}
            officialStories={officialStories}
            worldNames={projectWorldNames}
            page={paged.page}
            pageCount={paged.pageCount}
            total={paged.total}
            onPageChange={paged.setPage}
            onOpenError={setOpError}
            onDelete={(id) => {
              if (!confirm("删除？")) return;
              setOpError(null);
              deleteProject.mutate(id, {
                onError: (e) => setOpError(e instanceof Error ? e.message : String(e)),
              });
            }}
          />
        </QueryStatePanel>
      )}
    </Shell>
  );
}
