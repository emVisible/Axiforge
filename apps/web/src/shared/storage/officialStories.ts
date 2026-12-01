import { getStorageProvider, importProjectFromAxsp } from "./index";

/**
 * 随应用分发的官方剧本。
 *
 * 不再靠“文档里教你怎么粘贴”：首次打开时导入一份**可编辑副本**，
 * 之后按同名工程复用，和普通剧本走同一条编辑器/播放链路。
 */
export interface OfficialStory {
  /** `public/seeds/` 下的包名，同时作为列表 key */
  file: string;
  title: string;
  description: string;
  badge: string;
  /** 预计游玩时长（分钟） */
  minutes: number;
  /** 结局数（来自包内 is_ending 节点） */
  endings: number;
  /** 难度/定位：入门 / 短篇 / 长篇 */
  difficulty: string;
  /** 推荐顺序，从 1 开始 */
  order: number;
  /** 封面：随包场景图 */
  cover: string;
  /** 可选：打开后绑定到的官方世界 */
  worldId?: string;
}

export const OFFICIAL_STORIES: readonly OfficialStory[] = [
  {
    file: "tutorial-echo.axsp",
    title: "【教程】回声·第一件旧物",
    description:
      "5–8 分钟上手：用晏纱、回声修复店与三件旧物走完一次选择，覆盖对白、旁白、选项、立绘与场景状态。",
    badge: "教程",
    minutes: 8,
    endings: 2,
    difficulty: "入门",
    order: 1,
    cover: "/media/scenes/echo-shop-interior.jpg",
  },
  {
    file: "tide-archive.axsp",
    title: "【示例】潮汐档案",
    description:
      "25 分钟官方长篇：退潮集市、旧灯塔、白鹭号与港务档案馆；7 章、3 个结局。",
    badge: "示例",
    minutes: 25,
    endings: 3,
    difficulty: "长篇",
    order: 2,
    cover: "/media/worlds/jiaohuigang/scenes/tidal-market.jpg",
    worldId: "world:official/jiaohuigang",
  },
  {
    file: "showcase-1.axsp",
    title: "【示范】序章·交汇",
    description: "官方示范序章：交汇港的雨夜、一间旧物修复店，以及等着你推门的人。",
    badge: "示范",
    minutes: 3,
    endings: 2,
    difficulty: "短篇",
    order: 3,
    cover: "/media/scenes/echo-shop-exterior.jpg",
  },
  {
    file: "showcase-2.axsp",
    title: "【示范】缘起·选择",
    description:
      "官方示范：你的选择会被写入跨作品记忆。请先游玩本作，再玩「再会·记忆」。",
    badge: "示范",
    minutes: 2,
    endings: 2,
    difficulty: "短篇",
    order: 4,
    cover: "/media/scenes/echo-shop-counter.jpg",
  },
  {
    file: "showcase-3.axsp",
    title: "【示范】再会·记忆",
    description: "官方示范：若你玩过「缘起·选择」，晏纱会记得你。跨作品记忆首秀。",
    badge: "示范",
    minutes: 2,
    endings: 2,
    difficulty: "短篇",
    order: 5,
    cover: "/media/scenes/harbor-platform-rain.jpg",
  },
];

const OFFICIAL_STORY_BASE = "/seeds";

function describeError(error: { code: string; detail?: string }): string {
  return error.detail ? `${error.code} — ${error.detail}` : error.code;
}

async function bindStoryWorld(
  provider: Awaited<ReturnType<typeof getStorageProvider>>,
  story: OfficialStory,
  projectId: string,
): Promise<void> {
  if (!story.worldId || !provider.worldLibrary) return;
  // 世界缺失/只读异常不阻断剧本打开；世界绑定是附加信息，不是播放前置条件。
  await provider.worldLibrary.bindProject(story.worldId, projectId);
}

/** 打开官方剧本：已有同名工程就直接进，没有才导入随包副本。返回工程 id。 */
export async function openOfficialStory(story: OfficialStory): Promise<string> {
  const provider = await getStorageProvider();
  const list = await provider.listProjects();
  if (!list.ok) throw new Error(`工程清单读取失败：${describeError(list.error)}`);
  const existing = list.data.find((project) => project.title === story.title);
  if (existing) {
    await bindStoryWorld(provider, story, existing.id);
    return existing.id;
  }

  const res = await fetch(`${OFFICIAL_STORY_BASE}/${story.file}`);
  if (!res.ok) throw new Error(`官方剧本读取失败（HTTP ${res.status}）`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  const imported = await importProjectFromAxsp(provider, bytes);
  if (!imported.ok) {
    throw new Error(
      imported.error.code === "corrupted"
        ? "官方剧本包已损坏"
        : `官方剧本导入失败：${describeError(imported.error)}`,
    );
  }
  await bindStoryWorld(provider, story, imported.data.id);
  return imported.data.id;
}
