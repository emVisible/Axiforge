import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  exportWorldArtifact,
  importWorldArtifact,
  saveMigratedProjectWorld,
  type WorldBinding,
  type WorldLibrary,
  type WorldSummary,
} from "@axiforge/editor-core";
import {
  serializeWorldArtifact,
  type WorldDocumentV2,
  type WorldReaderState,
} from "@axiforge/core";
import { getStorageProvider } from "@/shared/storage";
import { forkWorldDocument, newWorldDocument } from "@/features/studio/worldLibrary/worldDefaults";

const WORLD_KEYS = {
  all: ["worlds"] as const,
  list: ["worlds", "list"] as const,
  capability: ["worlds", "capability"] as const,
  detail: (id: string) => ["worlds", "detail", id] as const,
  bindings: (worldId: string) => ["worlds", "bindings", worldId] as const,
  readerState: (worldId: string) => ["worlds", "reader-state", worldId] as const,
  projectBindingsAll: ["worlds", "project-bindings"] as const,
  projectBindings: (ids: readonly string[]) =>
    ["worlds", "project-bindings", ids.join(",")] as const,
};

async function optionalWorldLibrary(): Promise<WorldLibrary | null> {
  const provider = await getStorageProvider();
  return provider.worldLibrary ?? null;
}

async function requireWorldLibrary(): Promise<WorldLibrary> {
  const library = await optionalWorldLibrary();
  if (!library) throw new Error("世界库需要桌面本地库；浏览器预览暂不支持。");
  return library;
}

function unwrap<T>(
  result: { ok: true; data: T } | { ok: false; error: { code: string; detail?: string } },
  message: string,
): T {
  if (result.ok) return result.data;
  throw new Error(`${message}：${result.error.detail || result.error.code}`);
}

function splitIds(ids: readonly string[]): string[] {
  return [...new Set(ids)].sort();
}

export const useWorldLibraryCapability = () =>
  useQuery({
    queryKey: WORLD_KEYS.capability,
    queryFn: async () => Boolean(await optionalWorldLibrary()),
    staleTime: Infinity,
  });

export const useWorlds = () =>
  useQuery({
    queryKey: WORLD_KEYS.list,
    queryFn: async () => {
      const library = await optionalWorldLibrary();
      if (!library) return [];
      return unwrap(await library.list(), "世界库读取失败");
    },
  });

export const useWorld = (id: string, enabled = true) =>
  useQuery({
    queryKey: WORLD_KEYS.detail(id),
    enabled: Boolean(id) && enabled,
    queryFn: async () => {
      const library = await requireWorldLibrary();
      return unwrap(await library.load(id), "世界读取失败");
    },
  });

export const useWorldBindings = (worldId: string, enabled = true) =>
  useQuery({
    queryKey: WORLD_KEYS.bindings(worldId),
    enabled: Boolean(worldId) && enabled,
    queryFn: async () => {
      const library = await requireWorldLibrary();
      return unwrap(await library.listBindings(worldId), "世界绑定读取失败");
    },
  });

export const useProjectWorldBindings = (projectIds: readonly string[]) => {
  const ids = splitIds(projectIds);
  return useQuery({
    queryKey: WORLD_KEYS.projectBindings(ids),
    enabled: ids.length > 0,
    queryFn: async () => {
      const library = await optionalWorldLibrary();
      if (!library) return {} as Record<string, WorldBinding>;
      const entries = await Promise.all(ids.map(async (id) => {
        const result = await library.bindingForProject(id);
        return result.ok ? [id, result.data] as const : null;
      }));
      return Object.fromEntries(entries.filter((entry) => entry !== null));
    },
  });
};

export const useCreateWorld = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (title: string): Promise<WorldSummary> => {
      const library = await requireWorldLibrary();
      return unwrap(await library.save(newWorldDocument(title)), "世界创建失败");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: WORLD_KEYS.all }),
  });
};

export const useUpdateWorld = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (world: WorldDocumentV2): Promise<WorldDocumentV2> => {
      const library = await requireWorldLibrary();
      const saved = unwrap(await library.save(world), "世界保存失败");
      return unwrap(await library.load(saved.id), "世界保存后读取失败");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: WORLD_KEYS.all }),
  });
};

export const useForkWorld = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (sourceId: string): Promise<WorldSummary> => {
      const library = await requireWorldLibrary();
      const source = unwrap(await library.load(sourceId), "世界读取失败");
      return unwrap(await library.save(forkWorldDocument(source)), "Fork 世界失败");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: WORLD_KEYS.all }),
  });
};

export const useDeleteWorld = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const library = await requireWorldLibrary();
      unwrap(await library.remove(id), "世界删除失败");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: WORLD_KEYS.all }),
  });
};

export const useBindProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ worldId, projectId }: { worldId: string; projectId: string }) => {
      const library = await requireWorldLibrary();
      return unwrap(await library.bindProject(worldId, projectId), "绑定项目失败");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: WORLD_KEYS.all }),
  });
};

export const useUnbindProject = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (projectId: string): Promise<void> => {
      const library = await requireWorldLibrary();
      unwrap(await library.unbindProject(projectId), "解绑项目失败");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: WORLD_KEYS.all }),
  });
};

export const useMigrateProjectWorld = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (projectId: string): Promise<string> => {
      const library = await requireWorldLibrary();
      const provider = await getStorageProvider();
      const bundle = unwrap(await provider.loadProject(projectId), "项目读取失败");
      const result = await saveMigratedProjectWorld(library, bundle, { bindProject: true });
      if (!result.saved || !result.world) {
        throw new Error(result.issues.join("；") || "项目世界迁移失败");
      }
      return result.world.id;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: WORLD_KEYS.all }),
  });
};

export const useImportWorldPackage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ text, overwrite }: { text: string; overwrite?: boolean }) => {
      const library = await requireWorldLibrary();
      return unwrap(await importWorldArtifact(library, text, { overwrite }), "世界包导入失败");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: WORLD_KEYS.all }),
  });
};

/** 读者发现记录；从未记录返回 null，读取失败才抛错——两者不能混成同一种「空」。 */
export const useWorldReaderState = (worldId: string, enabled = true) =>
  useQuery({
    queryKey: WORLD_KEYS.readerState(worldId),
    enabled: Boolean(worldId) && enabled,
    queryFn: async (): Promise<WorldReaderState | null> => {
      const library = await requireWorldLibrary();
      const result = await library.loadReaderState(worldId);
      if (result.ok) return result.data;
      if (result.error.code === "not_found") return null;
      throw new Error(`读者发现记录读取失败：${result.error.detail || result.error.code}`);
    },
  });

export const useSaveWorldReaderState = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (state: WorldReaderState): Promise<WorldReaderState> => {
      const library = await requireWorldLibrary();
      return unwrap(await library.saveReaderState(state), "读者发现记录保存失败");
    },
    onSuccess: (state) =>
      queryClient.setQueryData(WORLD_KEYS.readerState(state.worldId), state),
  });
};

export const useClearWorldReaderState = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (worldId: string): Promise<void> => {
      const library = await requireWorldLibrary();
      const result = await library.clearReaderState(worldId);
      if (!result.ok && result.error.code !== "not_found") {
        throw new Error(`读者发现记录清除失败：${result.error.detail || result.error.code}`);
      }
    },
    onSuccess: (_void, worldId) =>
      queryClient.setQueryData(WORLD_KEYS.readerState(worldId), null),
  });
};

export async function exportWorldPackage(worldId: string): Promise<{ text: string; filename: string }> {
  const library = await requireWorldLibrary();
  const artifact = unwrap(await exportWorldArtifact(library, worldId), "世界包导出失败");
  const safeTitle = artifact.world.title.replace(/[\\/:*?"<>|]+/g, "-").trim() || "world";
  return {
    text: serializeWorldArtifact(artifact),
    filename: `${safeTitle}.axworld.json`,
  };
}