import { parseAxs } from "./parse";
import { printAxs } from "./print";
import type { ParseOptions } from "./types";

/** 日常写法 → 规范 AXS；解析结果不变，输出始终可回读 */
export function formatAxs(source: string, options: ParseOptions = {}): string {
  return printAxs(parseAxs(source, options), { roles: options.roles });
}
