import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import type { Node } from "reactflow";
import type { Condition, Instruction } from "@axiforge/core";
import type {
  ApplyResult,
  Draft,
  Origin,
  ProjectMetaPatch,
  StorageProvider,
  Transaction,
} from "@axiforge/editor-core";
import type { ConditionItem, EffectItem, NodeFormState } from "../flow/types";
import { sanitizeScript } from "../cut/timelineUtils";
import { conditionGroupFromItems, patchFromForm } from "./editorProjection";

/**
 * 节点与边的编辑动作。
 *
 * 外提的理由：`useProjectEditor` 已经 1100 行，这十个动作挤在里面会让它越过
 * 400 行棘轮，而它们其实自成一族——都是「把用户的一次编辑翻译成 Draft 事务」。
 * 搬出来之后，这一族只有一个写入口（`dispatch`）这件事也更容易看清。
 */
export interface NodeEditingPorts {
  selectedNode: Node | null;
  nodeForm: NodeFormState;
  setNodeForm: Dispatch<SetStateAction<NodeFormState>>;
  setConditions: Dispatch<SetStateAction<ConditionItem[]>>;
  setEffects: Dispatch<SetStateAction<EffectItem[]>>;
  setScript: Dispatch<SetStateAction<Instruction[]>>;
  setNodeProps: Dispatch<SetStateAction<string[]>>;
  /** Draft 的唯一写入口 */
  dispatch: (tx: Transaction, origin: Origin) => ApplyResult;
  /** 这次编辑的来源（剧本/画布/剪辑），决定进不进日志 */
  editOrigin: Origin;
  draft: Draft;
  setSelectedId: (id: string | null) => void;
  setSelectedEdgeId: (id: string | null) => void;
  projectId: string | undefined;
  providerRef: MutableRefObject<StorageProvider | null>;
  refreshOutliner: () => Promise<unknown>;
  showToast: (message: string, type?: "success" | "error") => void;
}

export function useNodeEditing(ports: NodeEditingPorts) {
  const { selectedNode, nodeForm, dispatch, editOrigin, draft } = ports;

  const updateSelectedNode = (data: Partial<NodeFormState>) => {
    if (!selectedNode) return;
    const nd = { ...nodeForm, ...data };
    ports.setNodeForm(nd);
    dispatch(
      {
        kind: "node.patch",
        nodeId: selectedNode.id,
        patch: patchFromForm(nd),
      },
      editOrigin,
    );
  };

  const updateConditions = useCallback(
    (newC: ConditionItem[]) => {
      ports.setConditions(newC);
      if (!selectedNode) return;
      dispatch(
        {
          kind: "node.patch",
          nodeId: selectedNode.id,
          patch: { trigger_condition: conditionGroupFromItems(newC) as Condition | null },
        },
        editOrigin,
      );
    },
    [selectedNode, dispatch, editOrigin],
  );

  const updateEffects = useCallback(
    (newE: EffectItem[]) => {
      ports.setEffects(newE);
      if (!selectedNode) return;
      dispatch(
        { kind: "node.patch", nodeId: selectedNode.id, patch: { effects: newE } },
        editOrigin,
      );
    },
    [selectedNode, dispatch, editOrigin],
  );

  const updateScript = useCallback(
    (newS: Instruction[]) => {
      const cleaned = sanitizeScript(newS);
      ports.setScript(cleaned);
      if (!selectedNode) return;
      // 单一写入口：内核事务校验并入日志（Draft 唯一持有者，投影自动反映）
      dispatch(
        { kind: "script.replace", nodeId: selectedNode.id, script: cleaned },
        editOrigin,
      );
    },
    [selectedNode, dispatch, editOrigin],
  );

  const renameBeat = useCallback(
    (nodeId: string, title: string) => {
      dispatch({ kind: "node.patch", nodeId, patch: { title } }, editOrigin);
    },
    [dispatch, editOrigin],
  );

  const patchProjectMeta = useCallback(
    async (patch: ProjectMetaPatch) => {
      if (!ports.projectId) return;
      try {
        const p = ports.providerRef.current;
        if (!p) throw new Error("provider 未就绪");
        const res = await p.updateProjectMeta(ports.projectId, patch);
        if (!res.ok) throw new Error(res.error.code);
        await ports.refreshOutliner();
        ports.showToast("已保存项目信息");
      } catch {
        ports.showToast("保存失败", "error");
      }
    },
    [ports.projectId, ports.refreshOutliner],
  );

  const updateNodeProps = useCallback(
    (newProps: string[]) => {
      ports.setNodeProps(newProps);
      if (!selectedNode) return;
      dispatch(
        { kind: "node.patch", nodeId: selectedNode.id, patch: { props: newProps } },
        editOrigin,
      );
    },
    [selectedNode, dispatch, editOrigin],
  );

  const deleteSelectedNode = () => {
    if (!selectedNode) return;
    const title = (selectedNode.data.title as string) || "未命名";
    if (
      !confirm(
        `删除整个 Beat「${title}」？\n其演出脚本、条件与效果将一并移除（不是只删一条指令）。`,
      )
    ) {
      return;
    }
    dispatch({ kind: "node.remove", nodeId: selectedNode.id }, "flow");
    ports.setSelectedId(null);
  };

  const handleEdgeLabelChange = (edgeId: string, label: string) => {
    dispatch(
      {
        kind: "edges.replaceAll",
        edges: draft.edges.map((e) =>
          e.id === edgeId ? { ...e, label } : e,
        ),
      },
      "flow",
    );
  };

  const handleDeleteEdge = (edgeId: string) => {
    dispatch(
      { kind: "edges.replaceAll", edges: draft.edges.filter((e) => e.id !== edgeId) },
      "flow",
    );
    ports.setSelectedEdgeId(null);
  };

  return {
    updateSelectedNode,
    updateConditions,
    updateEffects,
    updateScript,
    renameBeat,
    patchProjectMeta,
    updateNodeProps,
    deleteSelectedNode,
    handleEdgeLabelChange,
    handleDeleteEdge,
  };
}
