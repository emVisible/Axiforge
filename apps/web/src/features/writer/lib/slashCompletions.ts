export interface EverydayChoices {
  bg: string[];
  bgm: string[];
  ambience: string[];
  roles: string[];
}

const SLASH_COMMANDS = [
  { label: "/背景 ", detail: "换背景（按素材名）" },
  { label: "/音乐 ", detail: "换 BGM 组（按组名）" },
  { label: "/环境 ", detail: "换环境声（按名字）" },
  { label: "/立绘 ", detail: "显示角色（角色 表情 位置）" },
  { label: "/等待 ", detail: "停顿毫秒" },
  { label: "/选项 ", detail: "玩家选项（文案 -> 目标）" },
] as const;

export function slashCompletion(
  beforeCursor: string,
  everyday: EverydayChoices,
): { word: string; options: { label: string; type: "keyword" | "constant"; detail?: string }[] } | null {
  const command = beforeCursor.match(/^\s*\/([^\s]*)$/);
  if (command) {
    const word = `/${command[1]}`;
    const options = SLASH_COMMANDS.filter((item) =>
      item.label.trim().startsWith(word),
    ).map((item) => ({
      label: item.label,
      type: "keyword" as const,
      detail: item.detail,
    }));
    return options.length > 0 ? { word, options } : null;
  }
  const asset = beforeCursor.match(/^\s*\/(背景|音乐|环境|立绘)\s+(\S*)$/);
  if (!asset) return null;
  const kind = asset[1];
  const word = asset[2] ?? "";
  const names =
    kind === "背景"
      ? everyday.bg
      : kind === "音乐"
        ? everyday.bgm
        : kind === "环境"
          ? everyday.ambience
          : everyday.roles;
  const options = names
    .filter((name) => name.startsWith(word))
    .slice(0, 30)
    .map((name) => ({ label: name, type: "constant" as const }));
  return options.length > 0 ? { word, options } : null;
}
