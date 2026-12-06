import type { WorldDocumentV2, WorldReaderState } from "@axiforge/core";
import { err, ok, type StorageResult } from "./types";
import {
  worldForStorage,
  worldSummaryOf,
  isOfficialWorldId,
  readerStateForStorage,
  readerStateWorldIdOf,
  type WorldBinding,
  type WorldLibrary,
  type WorldSaveOptions,
  type WorldSummary,
} from "./worldLibrary";

interface WorldRow {
  readonly world: WorldDocumentV2;
  readonly updatedAt: string;
}

export class MemoryWorldLibrary implements WorldLibrary {
  private readonly rows = new Map<string, WorldRow>();
  private readonly bindings = new Map<string, WorldBinding>();
  private readonly readerStates = new Map<string, WorldReaderState>();

  constructor(
    private readonly nowIso: () => string = () => new Date().toISOString(),
    private readonly projectExists: (projectId: string) => boolean = () => true,
  ) {}

  async list(): Promise<StorageResult<WorldSummary[]>> {
    const list = [...this.rows.values()]
      .map((row) => worldSummaryOf(row.world, row.updatedAt))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return ok(list);
  }

  async load(id: string): Promise<StorageResult<WorldDocumentV2>> {
    const row = this.rows.get(id);
    if (!row) return err({ code: "not_found", entity: "world", id });
    return ok(row.world);
  }

  async save(world: WorldDocumentV2, options: WorldSaveOptions = {}): Promise<StorageResult<WorldSummary>> {
    const parsed = worldForStorage(world);
    if (!parsed.ok) return parsed;
    if (isOfficialWorldId(parsed.data.id) && !options.allowOfficial) {
      return err({ code: "io", detail: "官方世界只读；请 Fork 后编辑" });
    }
    const updatedAt = this.nowIso();
    this.rows.set(parsed.data.id, { world: parsed.data, updatedAt });
    return ok(worldSummaryOf(parsed.data, updatedAt));
  }

  async remove(id: string): Promise<StorageResult<void>> {
    if (isOfficialWorldId(id)) {
      return err({ code: "io", detail: "官方世界只读；请 Fork 后编辑" });
    }
    if (!this.rows.delete(id)) {
      return err({ code: "not_found", entity: "world", id });
    }
    for (const [projectId, binding] of this.bindings) {
      if (binding.worldId === id) this.bindings.delete(projectId);
    }
    this.readerStates.delete(id);
    return ok(undefined);
  }

  async listBindings(worldId: string): Promise<StorageResult<WorldBinding[]>> {
    if (!this.rows.has(worldId)) return ok([]);
    return ok([...this.bindings.values()]
      .filter((binding) => binding.worldId === worldId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  }

  async bindingForProject(projectId: string): Promise<StorageResult<WorldBinding>> {
    const binding = this.bindings.get(projectId);
    return binding
      ? ok(binding)
      : err({ code: "not_found", entity: "world-binding", id: projectId });
  }

  async bindProject(worldId: string, projectId: string): Promise<StorageResult<WorldBinding>> {
    if (!this.rows.has(worldId)) {
      return err({ code: "not_found", entity: "world", id: worldId });
    }
    if (!this.projectExists(projectId)) {
      return err({ code: "not_found", entity: "project", id: projectId });
    }
    const existing = this.bindings.get(projectId);
    const at = this.nowIso();
    const binding: WorldBinding = {
      worldId,
      projectId,
      mode: "live",
      boundAt: existing?.boundAt ?? at,
      updatedAt: at,
    };
    this.bindings.set(projectId, binding);
    return ok(binding);
  }

  async unbindProject(projectId: string): Promise<StorageResult<void>> {
    return this.bindings.delete(projectId)
      ? ok(undefined)
      : err({ code: "not_found", entity: "world-binding", id: projectId });
  }

  async loadReaderState(worldId: string): Promise<StorageResult<WorldReaderState>> {
    const state = this.readerStates.get(worldId);
    return state
      ? ok(state)
      : err({ code: "not_found", entity: "world-reader-state", id: worldId });
  }

  async saveReaderState(state: WorldReaderState): Promise<StorageResult<WorldReaderState>> {
    const parsed = readerStateForStorage(state, readerStateWorldIdOf(state));
    if (!parsed.ok) return parsed;
    if (!this.rows.has(parsed.data.worldId)) {
      return err({ code: "not_found", entity: "world", id: parsed.data.worldId });
    }
    this.readerStates.set(parsed.data.worldId, parsed.data);
    return ok(parsed.data);
  }

  async clearReaderState(worldId: string): Promise<StorageResult<void>> {
    return this.readerStates.delete(worldId)
      ? ok(undefined)
      : err({ code: "not_found", entity: "world-reader-state", id: worldId });
  }
}
