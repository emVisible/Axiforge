export interface Demeanor {
  speech_style?: string;
  habits?: string;
  typical_reaction?: string;
  expressiveness?: string;
}

export interface Psyche {
  desire?: string;
  fear?: string;
  conflict?: string;
  self_perception?: string;
}
export interface Contour {
  appearance?: string;
  age_era?: string;
  identity?: string;
  first_impression?: string;
}

export interface Anchor {
  essence: string;
  name: string;
  tags: string[];
  theme?: string;
  core_belief?: string;
  summary?: string;
}


export interface Trace {
  background?: string;
  key_events: string[];
  turning_point?: string;
}

export interface Bond {
  attitude_to_others?: string;
  intimate_pattern?: string;
  hostile_pattern?: string;
  group_role?: string;
}

export interface CharacterAvatar {
  /** 头像取自主立绘，或某个表情差分 */
  source?: "image" | "sprite";
  key?: string;
  /** 裁剪焦点（0–100，默认居中） */
  x?: number;
  y?: number;
  /** 1 = 不放大；越大越贴近 */
  zoom?: number;
}

export interface CharacterData {
  contour: Contour;
  demeanor: Demeanor;
  psyche: Psyche;
  anchor: Anchor;
  trace: Trace;
  bond: Bond;
  // 表情差分组（桥5）：{ 表情key: 图片路径 }，供演出 show(char, expr) 直连立绘
  sprites?: Record<string, string>;
  /** 卡片/详情头像的取材与裁剪；缺席时回退主立绘或 neutral 差分 */
  avatar?: CharacterAvatar;
}


export interface ForkRequest {
  new_name?: string;
  author_id?: string;
}

export interface ForkChainItem {
  id: string;
  name: string;
  author_id: string;
  created_at: string;
  is_current: boolean;
}

export interface ForkChain {
  original_id: string;
  original_name: string;
  total_forks: number;
  chain: ForkChainItem[];
}


export interface Tag {
  id: string;
  name: string;
  color: string;
  usage_count: number;
  created_at: string;
}

export interface Character {
  id: string;
  name: string;
  author_id: string;
  character_data: CharacterData;
  is_public: boolean;
  tags: Tag[];
  image_path?: string;
  fork_from: string | null;
  created_at: string;
  updated_at: string;
  catalog_key?: string | null;
  catalog_version?: string | null;
  view_count?: number;
}

export interface CharacterCreate {
  character_data: CharacterData;
  is_public: boolean;
  image_path?: string;
  author_id?: string;
}

export interface CharacterUpdate {
  character_data?: CharacterData;
  is_public?: boolean;
  image_path?: string;
}
export interface CharacterSearchResult {
  items: Character[];
  total: number;
  skip: number;
  limit: number;
}

// ============================================
// 关系系统
// ============================================

export interface RelationResponse {
  id: string;
  source_id: string;
  target_id: string;
  target_name: string;
  target_essence?: string;
  relation_name: string;
  relation_type: string;
  description?: string;
  is_mutual: boolean;
  created_at: string;
  direction?: "in" | "out";
}

export interface RelationCreate {
  target_id: string;
  relation_name: string;
  relation_type: string;
  description?: string;
  is_mutual: boolean;
}

export interface RelationGraphNode {
  id: string;
  name: string;
  essence?: string;
  is_center: boolean;
}

export interface RelationGraphLink {
  source: string;
  target: string;
  relation_name: string;
  is_mutual: boolean;
}

export interface RelationGraph {
  nodes: RelationGraphNode[];
  links: RelationGraphLink[];
}

export interface PresetCategory {
  [category: string]: PresetRelation[];
}

export interface PresetRelation {
  name: string;
  category: string;
  mutual: boolean;
}
export interface ExportOptions {
  format: "system" | "plain" | "markdown" | "json";
  include_stories: boolean;
  include_relations: boolean;
}

export interface ExportResult {
  character_data: CharacterData;
  name: string;
  tags: string[];
  stories?: { title: string; content: string; word_count: number }[];
  relations?: any[];
}