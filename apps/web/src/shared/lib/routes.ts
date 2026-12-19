const STUDIO = "/studio";

export const routes = {
  studio: STUDIO,
  dashboard: `${STUDIO}/dashboard`,
  discover: "/discover",
  discoverProject: (id: string) => `/discover/projects/${id}`,
  discoverCharacter: (id: string) => `/discover/characters/${id}`,
  discoverItem: (id: string) => `/discover/items/${id}`,
  discoverScene: (id: string) => `/discover/scenes/${id}`,
  discoverTopic: (slug: string) => `/discover/topics/${encodeURIComponent(slug)}`,
  author: (id: string) => `/author/${id}`,
  projects: `${STUDIO}/projects`,
  projectNew: `${STUDIO}/projects/new`,
  project: (id: string) => `${STUDIO}/projects/${id}`,
  worlds: `${STUDIO}/worlds`,
  world: (id: string) => `${STUDIO}/worlds/${encodeURIComponent(id)}`,
  /** 公开世界页（读者视角，不挂工作室壳层） */
  publicWorld: (id: string) => `/worlds/${encodeURIComponent(id)}`,
  worldMap: (worldId: string, mapId: string) =>
    `${STUDIO}/worlds/${encodeURIComponent(worldId)}/maps/${encodeURIComponent(mapId)}`,
  /** @deprecated 与 project 同址，保留兼容旧链接 */
  projectFlow: (id: string) => `${STUDIO}/projects/${id}`,
  items: `${STUDIO}/items`,
  audio: `${STUDIO}/audio`,
  fragmentSandbox: `${STUDIO}/fragment-sandbox`,
  fragmentHost: `${STUDIO}/fragment-host`,
  fragmentEmbed: "/fragment-embed",
  item: (id: string) => `${STUDIO}/items/${id}`,
  scenes: `${STUDIO}/scenes`,
  scene: (id: string) => `${STUDIO}/scenes/${id}`,
  characters: {
    index: `${STUDIO}/characters`,
    create: `${STUDIO}/characters/new`,
    mine: `${STUDIO}/characters/mine`,
    detail: (id: string) => `${STUDIO}/characters/${id}`,
    edit: (id: string) => `${STUDIO}/characters/${id}/edit`,
    story: (characterId: string, storyId: string) =>
      `${STUDIO}/characters/${characterId}/stories/${storyId}`,
    storyEdit: (characterId: string, storyId: string) =>
      `${STUDIO}/characters/${characterId}/stories/${storyId}/edit`,
  },
  play: (projectId: string) => `/play/${projectId}`,
  profile: "/profile",
  docs: "/docs",
  doc: (slug: string) => `/docs/${slug.replace(/^\/+|\/+$/g, "")}`,
} as const;
