import type { WorldAccess, WorldCanonStatus, WorldDocumentV2, WorldReaderState } from "@axiforge/core";
import { err, ok, type StorageResult } from "../types";
import {
  worldForStorage,
  worldSummaryOf,
  isOfficialWorldId,
  readerStateForStorage,
  readerStateWorldIdOf,
  type WorldBinding,
  type WorldBindingMode,
  type WorldLibrary,
  type WorldSaveOptions,
  type WorldSummary,
} from "../worldLibrary";
import type { SqlBackend } from "./backend";
import { nowIso, parseJson } from "./rows";

interface WorldRow {
  id: string;
  title: string;
  logline: string;
  access: string;
  canon_status: string;
  entity_count: number;
  map_count: number;
  story_count: number;
  document_json: string;
  updated_at: string;
}

interface BindingRow {
  world_id: string;
  project_id: string;
  mode: string;
  bound_at: string;
  updated_at: string;
}

function bindingOfRow(row: BindingRow): WorldBinding {
  return {
    worldId: row.world_id,
    projectId: row.project_id,
    mode: row.mode as WorldBindingMode,
    boundAt: row.bound_at,
    updatedAt: row.updated_at,
  };
}

function summaryOfRow(row: WorldRow): WorldSummary {
  return {
    id: row.id,
    title: row.title,
    logline: row.logline,
    access: row.access as WorldAccess,
    canonStatus: row.canon_status as WorldCanonStatus,
    entityCount: Number(row.entity_count) || 0,
    mapCount: Number(row.map_count) || 0,
    storyCount: Number(row.story_count) || 0,
    updatedAt: row.updated_at,
  };
}

export class SqliteWorldLibrary implements WorldLibrary {
  constructor(private readonly backend: SqlBackend) {}

  async list(): Promise<StorageResult<WorldSummary[]>> {
    try {
      const rows = await this.backend.select<WorldRow>(
        `SELECT id, title, logline, access, canon_status, entity_count,
                map_count, story_count, updated_at
         FROM worlds ORDER BY updated_at DESC, id`,
      );
      return ok(rows.map(summaryOfRow));
    } catch (cause) {
      return err({ code: "io", detail: "读取世界库失败", cause });
    }
  }

  async load(id: string): Promise<StorageResult<WorldDocumentV2>> {
    try {
      const rows = await this.backend.select<{ document_json: string }>(
        `SELECT document_json FROM worlds WHERE id = ?`,
        [id],
      );
      if (!rows.length) return err({ code: "not_found", entity: "world", id });
      const parsed = parseJson<unknown>(rows[0]!.document_json, "world.document_json", id, null);
      if (!parsed.ok) return parsed;
      return worldForStorage(parsed.data, id);
    } catch (cause) {
      return err({ code: "io", detail: "读取世界失败", cause });
    }
  }

  async save(world: WorldDocumentV2, options: WorldSaveOptions = {}): Promise<StorageResult<WorldSummary>> {
    const parsed = worldForStorage(world);
    if (!parsed.ok) return parsed;
    if (isOfficialWorldId(parsed.data.id) && !options.allowOfficial) {
      return err({ code: "io", detail: "官方世界只读；请 Fork 后编辑" });
    }
    const doc = parsed.data;
    const updatedAt = nowIso();
    try {
      await this.backend.execute(
        `INSERT INTO worlds (
           id, title, logline, access, canon_status, entity_count, map_count,
           story_count, document_json, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           logline = excluded.logline,
           access = excluded.access,
           canon_status = excluded.canon_status,
           entity_count = excluded.entity_count,
           map_count = excluded.map_count,
           story_count = excluded.story_count,
           document_json = excluded.document_json,
           updated_at = excluded.updated_at`,
        [
          doc.id,
          doc.title,
          doc.logline,
          doc.access,
          doc.canon.status,
          doc.entities.length,
          doc.maps.length,
          doc.stories.length,
          JSON.stringify(doc),
          updatedAt,
          updatedAt,
        ],
      );
      return ok(worldSummaryOf(doc, updatedAt));
    } catch (cause) {
      return err({ code: "io", detail: "保存世界失败", cause });
    }
  }

  async remove(id: string): Promise<StorageResult<void>> {
    if (isOfficialWorldId(id)) {
      return err({ code: "io", detail: "官方世界只读；请 Fork 后编辑" });
    }
    try {
      const exists = await this.backend.select<{ id: string }>(
        `SELECT id FROM worlds WHERE id = ?`,
        [id],
      );
      if (!exists.length) return err({ code: "not_found", entity: "world", id });
      await this.backend.transactional([
        { sql: `DELETE FROM world_bindings WHERE world_id = ?`, params: [id] },
        { sql: `DELETE FROM world_reader_states WHERE world_id = ?`, params: [id] },
        { sql: `DELETE FROM worlds WHERE id = ?`, params: [id] },
      ]);
      return ok(undefined);
    } catch (cause) {
      return err({ code: "io", detail: "删除世界失败", cause });
    }
  }

  async listBindings(worldId: string): Promise<StorageResult<WorldBinding[]>> {
    try {
      const rows = await this.backend.select<BindingRow>(
        `SELECT world_id, project_id, mode, bound_at, updated_at
         FROM world_bindings WHERE world_id = ? ORDER BY updated_at DESC, project_id`,
        [worldId],
      );
      return ok(rows.map(bindingOfRow));
    } catch (cause) {
      return err({ code: "io", detail: "读取世界绑定失败", cause });
    }
  }

  async bindingForProject(projectId: string): Promise<StorageResult<WorldBinding>> {
    try {
      const rows = await this.backend.select<BindingRow>(
        `SELECT world_id, project_id, mode, bound_at, updated_at
         FROM world_bindings WHERE project_id = ?`,
        [projectId],
      );
      return rows.length
        ? ok(bindingOfRow(rows[0]!))
        : err({ code: "not_found", entity: "world-binding", id: projectId });
    } catch (cause) {
      return err({ code: "io", detail: "读取项目绑定失败", cause });
    }
  }

  async bindProject(worldId: string, projectId: string): Promise<StorageResult<WorldBinding>> {
    try {
      const world = await this.backend.select<{ id: string }>(`SELECT id FROM worlds WHERE id = ?`, [worldId]);
      if (!world.length) return err({ code: "not_found", entity: "world", id: worldId });
      const project = await this.backend.select<{ id: string }>(`SELECT id FROM projects WHERE id = ?`, [projectId]);
      if (!project.length) return err({ code: "not_found", entity: "project", id: projectId });
      const at = nowIso();
      await this.backend.execute(
        `INSERT INTO world_bindings (project_id, world_id, mode, bound_at, updated_at)
         VALUES (?, ?, 'live', ?, ?)
         ON CONFLICT(project_id) DO UPDATE SET
           world_id = excluded.world_id,
           mode = excluded.mode,
           updated_at = excluded.updated_at`,
        [projectId, worldId, at, at],
      );
      const rows = await this.backend.select<BindingRow>(
        `SELECT world_id, project_id, mode, bound_at, updated_at
         FROM world_bindings WHERE project_id = ?`,
        [projectId],
      );
      return rows.length
        ? ok(bindingOfRow(rows[0]!))
        : err({ code: "io", detail: "绑定世界后未读到记录" });
    } catch (cause) {
      return err({ code: "io", detail: "绑定世界失败", cause });
    }
  }

  async unbindProject(projectId: string): Promise<StorageResult<void>> {
    try {
      const result = await this.backend.execute(
        `DELETE FROM world_bindings WHERE project_id = ?`,
        [projectId],
      );
      return result.rowsAffected > 0
        ? ok(undefined)
        : err({ code: "not_found", entity: "world-binding", id: projectId });
    } catch (cause) {
      return err({ code: "io", detail: "解绑世界失败", cause });
    }
  }

  async loadReaderState(worldId: string): Promise<StorageResult<WorldReaderState>> {
    try {
      const rows = await this.backend.select<{ state_json: string }>(
        `SELECT state_json FROM world_reader_states WHERE world_id = ?`,
        [worldId],
      );
      if (!rows.length) {
        return err({ code: "not_found", entity: "world-reader-state", id: worldId });
      }
      const parsed = parseJson<unknown>(
        rows[0]!.state_json,
        "world_reader_states.state_json",
        worldId,
        null,
      );
      if (!parsed.ok) return parsed;
      return readerStateForStorage(parsed.data, worldId);
    } catch (cause) {
      return err({ code: "io", detail: "读取读者发现记录失败", cause });
    }
  }

  async saveReaderState(state: WorldReaderState): Promise<StorageResult<WorldReaderState>> {
    const parsed = readerStateForStorage(state, readerStateWorldIdOf(state));
    if (!parsed.ok) return parsed;
    try {
      const world = await this.backend.select<{ id: string }>(
        `SELECT id FROM worlds WHERE id = ?`,
        [parsed.data.worldId],
      );
      if (!world.length) {
        return err({ code: "not_found", entity: "world", id: parsed.data.worldId });
      }
      await this.backend.execute(
        `INSERT INTO world_reader_states (world_id, state_json) VALUES (?, ?)
         ON CONFLICT(world_id) DO UPDATE SET state_json = excluded.state_json`,
        [parsed.data.worldId, JSON.stringify(parsed.data)],
      );
      return ok(parsed.data);
    } catch (cause) {
      return err({ code: "io", detail: "保存读者发现记录失败", cause });
    }
  }

  async clearReaderState(worldId: string): Promise<StorageResult<void>> {
    try {
      const result = await this.backend.execute(
        `DELETE FROM world_reader_states WHERE world_id = ?`,
        [worldId],
      );
      return result.rowsAffected > 0
        ? ok(undefined)
        : err({ code: "not_found", entity: "world-reader-state", id: worldId });
    } catch (cause) {
      return err({ code: "io", detail: "清除读者发现记录失败", cause });
    }
  }
}
