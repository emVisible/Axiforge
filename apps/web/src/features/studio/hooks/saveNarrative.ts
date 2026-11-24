import type { StorageProvider } from "@axiforge/editor-core";
import type { NarrativeSyncRequest } from "@/shared/api/editor";

/**
 * 传输态载荷 → L4 原子保存（HTTP / SQLite 实现共用）。
 *
 * **失败必须抛**：它此前在 hook 里返回 `StorageResult` 而所有调用方都 `await` 后当 void 用，
 * 于是 SQLite 事务回滚时界面继续 `refreshProject()`，用存档里的旧文本盖掉屏幕上刚写的
 * ——用户看到的是「保存后又回到原剧本」，而不是任何错误。memory 测试宿主全绿，只有真库能暴露。
 *
 * 外提的第二个理由：保存域是 `useProjectEditor` 里唯一不依赖 React 状态的一段，
 * 放在文件里会让那个 hook 越过 G1 棘轮（1120 > 1072）。
 */
export async function persistNarrative(
  provider: StorageProvider,
  projectId: string,
  payload: NarrativeSyncRequest,
  axsSourceOverride?: string | null,
): Promise<void> {
  const res = await provider.saveNarrative(projectId, {
    axsSource: axsSourceOverride ?? payload.axs_source ?? null,
    nodes: payload.nodes.map((n) => ({
      id: String(n.id),
      stageId: n.stage_id ?? null,
      editorData: (n.editor_data ?? {}) as Record<string, unknown>,
      narrativeData: (n.narrative_data ?? {}) as Record<string, unknown>,
      sortOrder: n.sort_order ?? 0,
    })),
    edges: payload.edges.map((e) => ({
      id: `${e.source_node_id}-${e.target_node_id}`,
      source: String(e.source_node_id),
      target: String(e.target_node_id),
      label: e.label ?? null,
    })),
  });
  if (!res.ok) {
    const detail = "detail" in res.error ? res.error.detail : undefined;
    throw new Error(`保存失败：${detail ?? res.error.code}`);
  }
}
