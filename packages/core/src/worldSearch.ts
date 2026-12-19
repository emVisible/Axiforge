/**
 * 世界内检索（⌘K）：地点、实体、地图、透镜一处找完。
 *
 * 命中判定按「作者会怎么找」排序：先精确名，再前缀，再包含，再摘要/正文/标签。
 * pin 的显示名取它指向的实体名（作者写的是实体名，pin 只是投影），
 * 命中结果带着 `mapId` / `pinId`，界面可以直接跳到那张图的那个点。
 */
import type { WorldDocumentV2 } from "./worldV2";

export type WorldSearchKind = "entity" | "pin" | "map" | "lens";

export interface WorldSearchHit {
  readonly kind: WorldSearchKind;
  /** 实体 id / pin id / 地图 id / 透镜 id */
  readonly id: string;
  readonly title: string;
  /** 副标题：摘要片段、所属地图、透镜所在图… */
  readonly subtitle: string;
  /** 命中所在地图（地点与透镜有） */
  readonly mapId?: string;
  /** 命中的地点投影 id */
  readonly pinId?: string;
}

export interface WorldSearchOptions {
  /** 最多返回多少条（默认 20） */
  readonly limit?: number;
  /** 只搜这些类别；缺省全搜 */
  readonly kinds?: readonly WorldSearchKind[];
}

const KIND_ORDER: Record<WorldSearchKind, number> = {
  entity: 0,
  pin: 1,
  map: 2,
  lens: 3,
};

/** 匹配档位：数字越小越靠前；0 表示没命中。 */
function rank(query: string, title: string, ...texts: string[]): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const t = title.trim().toLowerCase();
  if (t === q) return 1;
  if (t.startsWith(q)) return 2;
  if (t.includes(q)) return 3;
  for (const text of texts) {
    if (text && text.toLowerCase().includes(q)) return 4;
  }
  return 0;
}

function snippet(text: string, limit = 60): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > limit ? `${clean.slice(0, limit)}…` : clean;
}

/** 在世界里检索；查询为空返回空清单（界面据此显示提示，而不是列出一屏东西）。 */
export function searchWorld(
  world: WorldDocumentV2,
  query: string,
  options: WorldSearchOptions = {},
): WorldSearchHit[] {
  if (!query.trim()) return [];
  const kinds = new Set(options.kinds ?? (["entity", "pin", "map", "lens"] as const));
  const limit = options.limit ?? 20;
  const hits: Array<WorldSearchHit & { readonly score: number }> = [];

  if (kinds.has("entity")) {
    for (const entity of world.entities) {
      const score = rank(query, entity.name, entity.summary, entity.body ?? "", (entity.tags ?? []).join(" "));
      if (!score) continue;
      hits.push({
        score,
        kind: "entity",
        id: entity.id,
        title: entity.name,
        subtitle: snippet(entity.summary || entity.body || ""),
      });
    }
  }

  if (kinds.has("pin")) {
    for (const map of world.maps) {
      for (const pin of map.pins) {
        const entity = world.entities.find((item) => item.id === pin.entityId);
        const title = pin.label || entity?.name || pin.id;
        const score = rank(query, title, entity?.summary ?? "");
        if (!score) continue;
        hits.push({
          score,
          kind: "pin",
          id: pin.id,
          title,
          subtitle: map.title,
          mapId: map.id,
          pinId: pin.id,
        });
      }
    }
  }

  if (kinds.has("map")) {
    for (const map of world.maps) {
      const score = rank(query, map.title);
      if (!score) continue;
      hits.push({
        score,
        kind: "map",
        id: map.id,
        title: map.title,
        subtitle: `${map.pins.length} 个地点 · ${map.lenses.length} 个透镜`,
        mapId: map.id,
      });
    }
  }

  if (kinds.has("lens")) {
    for (const map of world.maps) {
      for (const lens of map.lenses) {
        const score = rank(query, lens.name);
        if (!score) continue;
        hits.push({
          score,
          kind: "lens",
          id: lens.id,
          title: lens.name,
          subtitle: map.title,
          mapId: map.id,
        });
      }
    }
  }

  return hits
    .sort((a, b) => a.score - b.score || KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.title.localeCompare(b.title))
    .slice(0, limit)
    .map(({ score: _score, ...hit }) => hit);
}
