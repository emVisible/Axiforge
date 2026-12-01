import type { AxsDiagnostic } from "@axiforge/axs";

export interface DiagnosticFix {
  label: string;
  next: string;
}

/** 只给确定性的小修：不猜剧情、不改目标、不删除作者正文 */
export function diagnosticFix(
  source: string,
  diagnostic: AxsDiagnostic,
): DiagnosticFix | null {
  const lines = source.split(/\r?\n/);
  const index = diagnostic.line - 1;
  const raw = lines[index];
  if (raw == null) return null;
  const line = raw.trim();
  const indent = raw.match(/^\s*/)?.[0] ?? "";
  const replace = (text: string) => {
    const next = [...lines];
    next[index] = `${indent}${text}`;
    return next.join("\n");
  };

  if (line.startsWith("@wait")) {
    if (diagnostic.message.includes("@wait")) {
      return { label: "改为 @wait 500", next: replace("@wait 500") };
    }
  }
  if (line.startsWith("@transition") && diagnostic.message.includes("转场种类")) {
    return { label: "改为 @transition fade", next: replace("@transition fade") };
  }
  if (line.startsWith("@fx") && diagnostic.message.includes("特效")) {
    return { label: "改为 @fx none", next: replace("@fx none") };
  }
  if (line.startsWith("@bg") && diagnostic.message.includes("图层")) {
    return {
      label: "移除无效图层",
      next: replace(line.replace(/\s*layer=\S+/g, "")),
    };
  }
  return null;
}
