import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { ManuscriptDocument } from "@axiforge/core";
import type { StorageProvider } from "@axiforge/editor-core";

interface ManuscriptAutosaveOptions {
  providerRef: RefObject<StorageProvider | null>;
  projectId: string;
  doc: ManuscriptDocument | null;
  dirty: boolean;
  onSaved: (notify: boolean) => void;
  onError: (message: string) => void;
}

export function useManuscriptAutosave({
  providerRef,
  projectId,
  doc,
  dirty,
  onSaved,
  onError,
}: ManuscriptAutosaveOptions) {
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const latestRef = useRef({ doc, dirty });
  latestRef.current = { doc, dirty };

  const persist = useCallback(
    async (notify: boolean) => {
      const provider = providerRef.current;
      if (!provider || !doc) return;
      setSaving(true);
      const res = await provider.saveManuscript(projectId, doc);
      setSaving(false);
      if (!res.ok) {
        setSaveFailed(true);
        onError(`稿本保存失败：${res.error.code}`);
        return;
      }
      setSaveFailed(false);
      onSaved(notify);
    },
    [providerRef, projectId, doc, onSaved, onError],
  );

  useEffect(() => {
    if (!dirty || !doc || saving || saveFailed) return;
    const timer = window.setTimeout(() => {
      void persist(false);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [dirty, doc, saving, saveFailed, persist]);

  useEffect(() => {
    setSaveFailed(false);
  }, [doc]);

  useEffect(
    () => () => {
      const latest = latestRef.current;
      const provider = providerRef.current;
      if (latest.dirty && latest.doc && provider) {
        void provider.saveManuscript(projectId, latest.doc);
      }
    },
    [projectId, providerRef],
  );

  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  return {
    saving,
    saveFailed,
    save: () => {
      void persist(true);
    },
  };
}
