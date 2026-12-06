/**
 * 读者发现状态（读层，ADR-032 的第三层）。
 *
 * 刻意**不进世界文档**：世界是作者数据，会被导出成世界包、也可能公开；
 * 「这个读者已经发现哪些地点」是运行时状态，公开端必须按各自的读者状态过滤，
 * 而不是把它写进世界本身。所以它独立存储、按世界 id 归属、可以随时丢弃。
 */

export const WORLD_READER_STATE_VERSION = 1 as const;

export interface WorldReaderState {
  readonly version: typeof WORLD_READER_STATE_VERSION;
  readonly worldId: string;
  /** 每张地图上已发现的 pin id；未列出的地图表示这张图还没开始发现 */
  readonly known: Readonly<Record<string, readonly string[]>>;
}

export function emptyWorldReaderState(worldId: string): WorldReaderState {
  return { version: WORLD_READER_STATE_VERSION, worldId, known: {} };
}

export function knownPinsOf(state: WorldReaderState, mapId: string): string[] {
  return [...(state.known[mapId] ?? [])];
}

/** 用一张图的已知集合覆盖这张图，其它地图的记录原样保留。 */
export function withKnownPins(
  state: WorldReaderState,
  mapId: string,
  pinIds: Iterable<string>,
): WorldReaderState {
  const ids = [...new Set(pinIds)];
  const known = { ...state.known };
  if (ids.length) known[mapId] = ids;
  else delete known[mapId];
  return { ...state, known };
}

/**
 * 存储边界解码。身份不符一律判坏（不允许把甲世界的进度挂到乙世界）；
 * 过期或脏的 pin id 归一化时丢掉——读者进度可以丢，但不能因此让读者预览打不开。
 */
export function normalizeWorldReaderState(
  raw: unknown,
  worldId: string,
): WorldReaderState | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  if (!worldId.trim()) return null;
  const record = raw as Record<string, unknown>;
  if (record.worldId !== worldId) return null;
  const known: Record<string, string[]> = {};
  const source = record.known;
  if (source && typeof source === "object" && !Array.isArray(source)) {
    for (const [mapId, pins] of Object.entries(source as Record<string, unknown>)) {
      const id = mapId.trim();
      if (!id || !Array.isArray(pins)) continue;
      const list = [
        ...new Set(
          pins
            .filter((pin): pin is string => typeof pin === "string")
            .map((pin) => pin.trim())
            .filter(Boolean),
        ),
      ];
      if (list.length) known[id] = list;
    }
  }
  return { version: WORLD_READER_STATE_VERSION, worldId, known };
}
