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
}

export const OFFICIAL_STORIES: readonly OfficialStory[] = [
  {
    file: "tutorial-echo.axsp",
    title: "【教程】回声·第一件旧物",
    description:
      "十五分钟上手：用晏纱、回声修复店与三件旧物走完一次选择，覆盖对白、旁白、选项、立绘与场景状态。",
    badge: "教程",
  },
  {
    file: "showcase-1.axsp",
    title: "【示范】序章·交汇",
    description: "官方示范序章：交汇港的雨夜、一间旧物修复店，以及等着你推门的人。",
    badge: "示范",
  },
  {
    file: "showcase-2.axsp",
    title: "【示范】缘起·选择",
    description:
      "官方示范：你的选择会被写入跨作品记忆。请先游玩本作，再玩「再会·记忆」。",
    badge: "示范",
  },
  {
    file: "showcase-3.axsp",
    title: "【示范】再会·记忆",
    description: "官方示范：若你玩过「缘起·选择」，晏纱会记得你。跨作品记忆首秀。",
    badge: "示范",
  },
];

const OFFICIAL_STORY_BASE = "/seeds";

function describeError(error: { code: string; detail?: string }): string {
  return error.detail ? `${error.code} — ${error.detail}` : error.code;
}

/** 打开官方剧本：已有同名工程就直接进，没有才导入随包副本。返回工程 id。 */
export async function openOfficialStory(story: OfficialStory): Promise<string> {
  const provider = await getStorageProvider();
  const list = await provider.listProjects();
  if (!list.ok) throw new Error(`工程清单读取失败：${describeError(list.error)}`);
  const existing = list.data.find((project) => project.title === story.title);
  if (existing) return existing.id;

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
  return imported.data.id;
}
