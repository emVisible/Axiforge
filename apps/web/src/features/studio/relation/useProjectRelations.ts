import { useCallback, useState, type RefObject } from "react";
import type { RelationsMeta } from "@axiforge/core";
import type { StorageProvider } from "@axiforge/editor-core";

type Notify = (message: string, type?: "success" | "error") => void;

export function useProjectRelations(
  providerRef: RefObject<StorageProvider | null>,
  projectId: string,
  notify: Notify,
) {
  const [relations, setRelations] = useState<RelationsMeta | null>(null);
  const saveRelationsMeta = useCallback(
    async (next: RelationsMeta | null): Promise<boolean> => {
      const provider = providerRef.current;
      if (!provider) return false;
      const res = await provider.saveRelations(projectId, next);
      if (!res.ok) {
        notify(`关系保存失败：${res.error.code}`, "error");
        return false;
      }
      setRelations(next);
      notify("关系已保存");
      return true;
    },
    [projectId, providerRef, notify],
  );
  return { relations, setRelations, saveRelationsMeta };
}
