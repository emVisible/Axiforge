import { useState } from "react";
import { useNavigate } from "react-router";
import { FileUp, FolderInput, Globe2, Plus } from "lucide-react";

import { getCreatorId } from "@/shared/lib/creatorId";
import { routes } from "@/shared/lib/routes";
import { resolveQueryState } from "@/shared/lib/queryState";
import { usePagedList } from "@/shared/hooks/usePagedList";
import { useProjects } from "@/shared/hooks/useProjects";
import {
  useCreateWorld,
  useImportWorldPackage,
  useMigrateProjectWorld,
  useWorldLibraryCapability,
  useWorlds,
} from "@/shared/hooks/useWorlds";
import { openWorldPackageFile } from "@/shared/storage/worldFiles";
import Shell from "@/shared/components/Shell";
import {
  Button,
  CardGrid,
  EmptyState,
  PageHeader,
  QueryStatePanel,
} from "@/shared/components/ui";
import Pagination from "@/shared/components/Pagination";
import WorldCard from "../components/WorldCard";
import NewWorldDialog from "../components/NewWorldDialog";
import ImportProjectWorldDialog from "../components/ImportProjectWorldDialog";
import WorldLibraryNotice from "../components/WorldLibraryNotice";

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * 包里没带的图要说出来：旧 `.axworld.json` 只带引用不带字节，
 * 导入后地图底图会缺——不说出来，作者只会以为导出时图丢了。
 */
function reportMissingAssets(missingAssets: number) {
  if (missingAssets <= 0) return;
  window.alert(`世界已导入。\n有 ${missingAssets} 张图不在包里，地图底图会缺失。`);
}

export default function WorldListPage() {
  const navigate = useNavigate();
  const capability = useWorldLibraryCapability();
  const worldsQuery = useWorlds();
  const projectsQuery = useProjects({ author_id: getCreatorId() });
  const createWorld = useCreateWorld();
  const migrateWorld = useMigrateProjectWorld();
  const importPackage = useImportWorldPackage();
  const [showCreate, setShowCreate] = useState(false);
  const [showMigrate, setShowMigrate] = useState(false);
  const [opError, setOpError] = useState<string | null>(null);

  const worlds = worldsQuery.data ?? [];
  const paged = usePagedList(worlds, 9);
  const state = resolveQueryState({
    isLoading: capability.isLoading || worldsQuery.isLoading,
    error: capability.error ?? worldsQuery.error,
    count: worlds.length,
  });
  const available = capability.data === true;

  const handleCreate = async (title: string) => {
    setOpError(null);
    try {
      const summary = await createWorld.mutateAsync(title);
      setShowCreate(false);
      navigate(routes.world(summary.id));
    } catch (error) {
      setOpError(messageOf(error));
    }
  };

  const handleMigrate = async (projectId: string) => {
    setOpError(null);
    try {
      const worldId = await migrateWorld.mutateAsync(projectId);
      setShowMigrate(false);
      navigate(routes.world(worldId));
    } catch (error) {
      setOpError(messageOf(error));
    }
  };

  const handleImport = async () => {
    setOpError(null);
    const bytes = await openWorldPackageFile();
    if (!bytes) return;
    try {
      const result = await importPackage.mutateAsync({ bytes });
      reportMissingAssets(result.missingAssets);
      navigate(routes.world(result.artifact.world.id));
    } catch (error) {
      const message = messageOf(error);
      if (!message.includes("已存在")) {
        setOpError(message);
        return;
      }
      if (!window.confirm("同 id 世界已存在，覆盖当前版本？")) return;
      try {
        const result = await importPackage.mutateAsync({ bytes, overwrite: true });
        reportMissingAssets(result.missingAssets);
        navigate(routes.world(result.artifact.world.id));
      } catch (retryError) {
        setOpError(messageOf(retryError));
      }
    }
  };

  return (
    <Shell>
      <PageHeader
        title="世界"
        description="世界是最高层容器；剧本只是世界里的一段事件。"
        action={
          available ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={<FolderInput className="h-3.5 w-3.5" />}
                onClick={() => { setOpError(null); setShowMigrate(true); }}
              >
                从项目迁移
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={<FileUp className="h-3.5 w-3.5" />}
                onClick={handleImport}
                loading={importPackage.isPending}
              >
                导入世界包
              </Button>
              <Button
                size="sm"
                icon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => { setOpError(null); setShowCreate(true); }}
              >
                新建世界
              </Button>
            </div>
          ) : undefined
        }
      />

      {capability.data === false ? (
        <WorldLibraryNotice />
      ) : (
        <>
          {opError && !showCreate && !showMigrate && (
            <p role="alert" className="mb-4 rounded-lg border border-danger/25 bg-danger/5 px-3 py-2 text-sm text-danger">
              {opError}
            </p>
          )}
          <QueryStatePanel
            state={state}
            error={capability.error ?? worldsQuery.error}
            errorTitle="世界库读取失败"
            onRetry={() => window.location.reload()}
            loading={<p className="py-10 text-center text-sm text-ink-muted">加载中...</p>}
            empty={
              <EmptyState
                icon={Globe2}
                title="还没有世界"
                description="建一个世界，再把已有的剧本迁进来；剧本和地图之后都可以慢慢长。"
              >
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    size="sm"
                    icon={<Plus className="h-3.5 w-3.5" />}
                    onClick={() => { setOpError(null); setShowCreate(true); }}
                  >
                    新建世界
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<FolderInput className="h-3.5 w-3.5" />}
                    onClick={() => { setOpError(null); setShowMigrate(true); }}
                  >
                    从项目迁移
                  </Button>
                </div>
              </EmptyState>
            }
          >
            <CardGrid stagger>
              {paged.pageItems.map((world) => (
                <WorldCard key={world.id} world={world} />
              ))}
            </CardGrid>
            <Pagination
              page={paged.page}
              pageCount={paged.pageCount}
              total={paged.total}
              onChange={paged.setPage}
            />
          </QueryStatePanel>
        </>
      )}

      <NewWorldDialog
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreate={handleCreate}
        pending={createWorld.isPending}
        error={opError}
      />
      <ImportProjectWorldDialog
        open={showMigrate}
        onClose={() => setShowMigrate(false)}
        projects={projectsQuery.data ?? []}
        onImport={handleMigrate}
        pending={migrateWorld.isPending}
        error={opError}
      />
    </Shell>
  );
}