
import type { ItemSoundBindings } from "@axiforge/core";

// ============================================================
// AssetScene
// ============================================================

export interface AssetSceneState {
  key: string;
  name: string;
  image_path: string | null;
  description?: string;
}

export interface AssetSceneCreate {
  name: string;
  description?: string;
  location?: string | null;
  atmosphere?: string | null;
  era?: string | null;
  world_setting?: string | null;
  rules?: string | null;
  tags?: string[];
  node_templates?: Record<string, unknown>[];
  states?: AssetSceneState[];
  image_path?: string | null;
  author_id?: string;
  is_public?: boolean;
}

export interface AssetSceneUpdate {
  name?: string;
  description?: string;
  location?: string | null;
  atmosphere?: string | null;
  era?: string | null;
  world_setting?: string | null;
  rules?: string | null;
  tags?: string[];
  node_templates?: Record<string, unknown>[];
  states?: AssetSceneState[];
  image_path?: string | null;
  is_public?: boolean;
}

export interface AssetSceneResponse {
  id: string;
  name: string;
  description: string;
  location: string | null;
  atmosphere: string | null;
  era: string | null;
  world_setting: string | null;
  rules: string | null;
  tags: string[];
  node_templates: Record<string, unknown>[];
  states?: AssetSceneState[];
  image_path: string | null;
  author_id: string;
  is_public: boolean;
  view_count: number;
  ref_count?: number;
  fork_from_id: string | null;
  created_at: string;
  updated_at: string;
  catalog_key?: string | null;
  catalog_version?: string | null;
}

// ============================================================
// AssetItem
// ============================================================

export interface AssetItemCreate {
  name: string;
  description?: string;
  category?: string;
  rarity?: string;
  mechanism_tags?: string[];
  effects?: string[];
  image_path?: string | null;
  sound_bindings?: ItemSoundBindings;
  author_id?: string;
  is_public?: boolean;
}

export interface AssetItemUpdate {
  name?: string;
  description?: string;
  category?: string;
  rarity?: string;
  mechanism_tags?: string[];
  effects?: string[];
  image_path?: string | null;
  sound_bindings?: ItemSoundBindings;
  is_public?: boolean;
}

export interface AssetItemResponse {
  id: string;
  name: string;
  description: string;
  category: string;
  rarity: string;
  effects: string[];
  mechanism_tags: string[];
  image_path: string | null;
  sound_bindings?: ItemSoundBindings;
  author_id: string;
  is_public: boolean;
  view_count: number;
  ref_count?: number;
  created_at: string;
  updated_at: string;
  catalog_key?: string | null;
  catalog_version?: string | null;
}
