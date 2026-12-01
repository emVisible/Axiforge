import type {
  ManuscriptRef,
  ManuscriptRefKind,
  RelationsMeta,
  WorldDocument,
} from "@axiforge/core";
import type { ProjectResponse } from "@/shared/types/project";
import type { ProjectRoleOption } from "../flow/types";

export interface ManuscriptRefOption {
  readonly key: string;
  readonly ref: ManuscriptRef;
  readonly label: string;
  readonly kindLabel: string;
}

const KIND_LABEL: Record<ManuscriptRefKind, string> = {
  character: "角色",
  scene: "舞台",
  item: "道具",
  place: "地点",
  relation: "关系",
};

export function buildManuscriptRefOptions(
  project: ProjectResponse,
  roles: readonly ProjectRoleOption[],
  world: WorldDocument | null,
  relations: RelationsMeta | null,
): ManuscriptRefOption[] {
  const out: ManuscriptRefOption[] = [];
  const seen = new Set<string>();
  const add = (ref: ManuscriptRef, label: string) => {
    const key = `${ref.kind}:${ref.id}`;
    if (!ref.id.trim() || seen.has(key)) return;
    seen.add(key);
    out.push({ key, ref, label, kindLabel: KIND_LABEL[ref.kind] });
  };

  for (const role of roles) {
    add(
      { kind: "character", id: role.characterRefId, label: role.name },
      role.name,
    );
  }
  for (const scene of project.scenes ?? []) {
    add({ kind: "scene", id: scene.id, label: scene.title }, scene.title);
  }
  for (const ref of project.asset_refs ?? []) {
    add({ kind: "item", id: ref.asset_id }, ref.asset_id);
  }
  for (const place of world?.places ?? []) {
    add({ kind: "place", id: place.id, label: place.name }, place.name);
  }
  for (const pair of relations?.pairs ?? []) {
    add(
      { kind: "relation", id: pair.id },
      `${pair.from} → ${pair.to}`,
    );
  }
  return out;
}

export function manuscriptRefSets(
  project: ProjectResponse,
  roles: readonly ProjectRoleOption[],
  world: WorldDocument | null,
  relations: RelationsMeta | null,
): {
  beatIds: Set<string>;
  characterIds: Set<string>;
  sceneIds: Set<string>;
  itemIds: Set<string>;
  placeIds: Set<string>;
  relationIds: Set<string>;
} {
  return {
    beatIds: new Set((project.nodes ?? []).map((node) => String(node.id))),
    characterIds: new Set(roles.map((role) => role.characterRefId)),
    sceneIds: new Set((project.scenes ?? []).map((scene) => scene.id)),
    itemIds: new Set((project.asset_refs ?? []).map((ref) => ref.asset_id)),
    placeIds: new Set((world?.places ?? []).map((place) => place.id)),
    relationIds: new Set((relations?.pairs ?? []).map((pair) => pair.id)),
  };
}
