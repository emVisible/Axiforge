import { useCallback } from "react";
import type { Instruction } from "@axiforge/core";
import { defaultInstruction } from "../../components/instructionOps";
import type { QuickInsertKind } from "../CutInsertBar";
import { clipLabel } from "../clipLabels";
import type { CatalogAsset } from "@/shared/storage/assetCatalog";

interface RoleOption {
  characterRefId: string;
  spriteKeys?: string[];
}

/** 剪辑台的片段增删动作：快速插入、复制、删除，单独成 hook 便于页面留出预算。 */
export function useCutClipActions({
  script,
  selectedIndex,
  projectRoles,
  onScriptChange,
  selectClip,
  onActivePanelChange,
}: {
  script: Instruction[];
  selectedIndex: number;
  projectRoles: readonly RoleOption[];
  onScriptChange: (next: Instruction[]) => void;
  selectClip: (index: number) => void;
  onActivePanelChange: (panel: "script") => void;
}) {
  const insertAfterSelection = useCallback(
    (inst: Instruction) => {
      const at = script.length === 0 ? 0 : Math.min(selectedIndex + 1, script.length);
      const next = [...script.slice(0, at), inst, ...script.slice(at)];
      onScriptChange(next);
      selectClip(at);
      onActivePanelChange("script");
    },
    [script, selectedIndex, onScriptChange, selectClip, onActivePanelChange],
  );

  const quickInsert = useCallback(
    (kind: QuickInsertKind) => {
      const firstRole = projectRoles[0];
      if (kind === "say") {
        insertAfterSelection({
          op: "say",
          characterId: firstRole?.characterRefId ?? null,
          text: "",
        });
        return;
      }
      if (kind === "narration") {
        insertAfterSelection(defaultInstruction("narration"));
        return;
      }
      if (kind === "choice") {
        insertAfterSelection({
          op: "choice",
          options: [{ label: "选项一" }, { label: "选项二" }],
        });
        return;
      }
      if (kind === "wait") {
        insertAfterSelection(defaultInstruction("wait"));
        return;
      }
      if (!firstRole) return;
      const expression = firstRole.spriteKeys?.includes("neutral")
        ? "neutral"
        : (firstRole.spriteKeys?.[0] ?? "neutral");
      insertAfterSelection({
        op: "show",
        characterId: firstRole.characterRefId,
        expression,
        position: "center",
      });
    },
    [projectRoles, insertAfterSelection],
  );

  const insertAudio = useCallback(
    (kind: "bgm" | "se" | "ambience", src: string) => {
      if (kind === "ambience") {
        insertAfterSelection({ op: "ambience", track: src, volume: null });
        return;
      }
      insertAfterSelection(
        kind === "bgm"
          ? { op: "bgm", track: src, loop: true }
          : { op: "se", sound: src },
      );
    },
    [insertAfterSelection],
  );

  const insertCatalogAsset = useCallback(
    (asset: CatalogAsset) => {
      const insert = asset.insert;
      if (!insert || insert.kind === "copy") return;
      if (insert.kind === "sprite") {
        const role = projectRoles[0];
        if (!role) return;
        insertAfterSelection({
          op: "show",
          characterId: role.characterRefId,
          expression: insert.key,
          position: "center",
        });
        return;
      }
      if (insert.kind === "bg") {
        insertAfterSelection({
          op: "bg",
          image: insert.value,
          layer: insert.layer ?? "back",
        });
        return;
      }
      if (insert.kind === "bgm") {
        insertAudio("bgm", insert.value);
        return;
      }
      if (insert.kind === "se") {
        insertAudio("se", insert.value);
        return;
      }
      if (insert.kind === "ambience") {
        insertAudio("ambience", insert.value);
        return;
      }
      insertAfterSelection(insert.instruction);
    },
    [projectRoles, insertAfterSelection, insertAudio],
  );

  const duplicateClip = useCallback(() => {
    const inst = script[selectedIndex];
    if (!inst) return;
    const copy = JSON.parse(JSON.stringify(inst)) as Instruction;
    const next = [...script];
    next.splice(selectedIndex + 1, 0, copy);
    onScriptChange(next);
    selectClip(selectedIndex + 1);
  }, [script, selectedIndex, onScriptChange, selectClip]);

  const deleteClipAt = useCallback(
    (index: number) => {
      if (index < 0 || index >= script.length) return;
      const inst = script[index];
      if (!inst) return;
      const name = clipLabel(inst);
      if (!confirm(`删除片段「${name}」？\n仅移除此条演出指令，不会删除整个 Beat。`)) {
        return;
      }
      const next = script.filter((_, i) => i !== index);
      onScriptChange(next);
      if (next.length === 0) {
        selectClip(0);
        return;
      }
      selectClip(Math.min(index, next.length - 1));
    },
    [script, onScriptChange, selectClip],
  );

  const deleteClip = useCallback(() => {
    deleteClipAt(selectedIndex);
  }, [deleteClipAt, selectedIndex]);

  return {
    quickInsert,
    insertAudio,
    insertCatalogAsset,
    duplicateClip,
    deleteClip,
    deleteClipAt,
  };
}
