import { useEffect, useState } from "react";
import { Search } from "lucide-react";

import { getStorageProvider } from "@/shared/storage";

interface ContentHit {
  projectId: string;
  projectTitle: string;
  line: number;
  text: string;
}

/**
 * 桌面本地库的跨工程正文搜索：只读 provider 里的 axsSource，不上传内容。
 * 云端多工程逐个 loadProject 代价不可控，入口只在 localOnly 出现。
 */
export default function ProjectContentSearch({
  query,
  active,
  onOpen,
}: {
  query: string;
  active: boolean;
  onOpen: (projectId: string) => void;
}) {
  const [hits, setHits] = useState<ContentHit[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!active || !query.trim()) {
      setHits([]);
      return;
    }
    let cancelled = false;
    setSearching(true);
    void (async () => {
      try {
        const provider = await getStorageProvider();
        const list = await provider.listProjects();
        if (!list.ok) return;
        const q = query.trim().toLowerCase();
        const found: ContentHit[] = [];
        for (const meta of list.data.slice(0, 30)) {
          const loaded = await provider.loadProject(meta.id);
          if (!loaded.ok || !loaded.data.axsSource) continue;
          const lines = loaded.data.axsSource.split(/\r?\n/);
          lines.forEach((line, i) => {
            if (line.toLowerCase().includes(q)) {
              found.push({
                projectId: meta.id,
                projectTitle: meta.title,
                line: i + 1,
                text: line.trim().slice(0, 80),
              });
            }
          });
        }
        if (!cancelled) setHits(found.slice(0, 30));
      } finally {
        if (!cancelled) setSearching(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [active, query]);

  if (!active) return null;

  return (
    <section className="mb-4 rounded-xl border border-border bg-surface p-3 shadow-sm">
      <div className="flex items-center gap-2 text-xs">
        <Search className="h-3.5 w-3.5 text-ink-faint" />
        <span className="font-medium text-ink">正文命中</span>
        <span className="text-2xs text-ink-faint">
          {query.trim() ? (searching ? "搜索中…" : `${hits.length} 处`) : "输入关键词搜索所有工程"}
        </span>
        <span className="ml-auto text-2xs text-ink-faint">仅桌面本地库 · 不上传</span>
      </div>
      {hits.length > 0 && (
        <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto">
          {hits.map((hit, index) => (
            <li key={`${hit.projectId}-${hit.line}-${index}`}>
              <button
                type="button"
                onClick={() => onOpen(hit.projectId)}
                className="flex w-full items-baseline gap-2 rounded-lg px-2 py-1 text-left hover:bg-canvas"
              >
                <span className="shrink-0 text-2xs text-ink-muted">{hit.projectTitle}</span>
                <span className="font-mono text-2xs text-ink-faint">L{hit.line}</span>
                <span className="truncate font-mono text-2xs text-ink">{hit.text}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
