export interface DiagnosticGuidance {
  hint: string;
}

/** 把解析器的技术提示翻译成“下一句该怎么改”。未知消息保留原文，不编造。 */
export function explainDiagnostic(message: string): DiagnosticGuidance {
  if (message.includes("跳转目标未找到")) {
    return { hint: "目标必须是已有 Beat 的标题；检查空格与错别字，或用右侧桥段列表插入。" };
  }
  if (message.includes("选项目标未找到")) {
    return { hint: "写法是 `> 选项文案 -> 目标标题`；目标 Beat 要先存在。" };
  }
  if (message.includes("未知指令")) {
    return { hint: "检查 `@` 指令拼写；点右侧「指令」可插入完整命令。" };
  }
  if (message.includes("未识别的 Beat 标记")) {
    return { hint: "Beat 标记只支持 `[key: 名称]`、`[ending: 名称]`、`[if: 条件]`。" };
  }
  if (message.includes("Beat 标题为空")) {
    return { hint: "在 `#` 后面写标题，例如 `# 开始`。" };
  }
  if (message.includes("无法解析条件")) {
    return { hint: "条件写法如 `@if trust > 2`；比较符支持 == != >= <= > <。" };
  }
  if (message.includes("@wait")) {
    return { hint: "`@wait 1000` 表示等待 1000 毫秒（1 秒）。" };
  }
  if (message.includes("不在可用列表里")) {
    return { hint: "参数不在该指令的枚举里；播放端会忽略这一行，检查拼写或改用列表中的值。" };
  }
  if (message.includes("同名 Beat")) {
    return { hint: "给目标加序号区分，例如 `-> 开始#2`。" };
  }
  if (message.includes("出现在标题之前")) {
    return { hint: "旁白与对白要写在某个 `# Beat` 下面。" };
  }
  if (message.includes("@camera")) {
    return { hint: "镜头参数应为数字，例如 `@camera zoom 1.2`。" };
  }
  return { hint: "检查这一行的引号、冒号与箭头写法；右侧速查可插入标准片段。" };
}

export interface AxsSnippet {
  key: string;
  label: string;
  hint: string;
  text: (roleName?: string) => string;
}

export const AXS_SNIPPETS: readonly AxsSnippet[] = [
  {
    key: "beat",
    label: "+ Beat",
    hint: "# 标题 开一拍",
    text: () => "# 新桥段\n\n",
  },
  {
    key: "dialogue",
    label: "对白",
    hint: "角色名: 台词",
    text: (roleName) => `${roleName || "角色名"}: `,
  },
  {
    key: "narration",
    label: "旁白",
    hint: "直接写一行文字",
    text: () => "雨声落在窗上。\n",
  },
  {
    key: "choice",
    label: "选项",
    hint: "> 文案 -> 目标标题",
    text: () => "> 选项一 -> 目标一拍\n> 选项二 -> 目标二拍\n",
  },
  {
    key: "ending",
    label: "结局",
    hint: "# 标题 [ending: 结局名]",
    text: () => "# 结局 [ending: 结局名]\n",
  },
];
/** `->` / `→` 之后应补全的 Beat 标题；没有箭头或没有候选时返回 null。 */
export function beatTargetCompletion(
  beforeCursor: string,
  beatTitles: readonly string[],
): { word: string; options: string[] } | null {
  const arrow = beforeCursor.match(/(?:->|→)\s*([^\s]*)$/);
  if (!arrow) return null;
  const word = arrow[1] ?? "";
  const options = beatTitles.filter((title) => title.startsWith(word));
  return options.length ? { word, options } : null;
}

/** 选项片段优先指向已有 Beat，避免新手一插入就得到“目标未找到”。 */
export function choiceSnippet(beatTitles: readonly string[]): string {
  const first = beatTitles[0] ?? "目标一拍";
  const second = beatTitles[1] ?? first;
  return `> 选项一 -> ${first}\n> 选项二 -> ${second}\n`;
}
