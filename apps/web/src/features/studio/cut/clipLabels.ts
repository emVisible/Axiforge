import type { Instruction } from "@axiforge/core";

const OP_LABELS: Record<string, string> = {
  say: "台词",
  narration: "旁白",
  show: "立绘",
  hide: "退场",
  move: "移动",
  bg: "背景",
  bgm: "音乐",
  ambience: "环境声",
  se: "音效",
  voice: "语音",
  wait: "等待",
  choice: "分支",
  transition: "转场",
  camera: "镜头",
  fx: "特效",
};

export function clipLabel(inst: Instruction | null | undefined): string {
  if (!inst) return "—";
  switch (inst.op) {
    case "say":
      return inst.text?.slice(0, 32) || "台词";
    case "narration":
      return inst.text?.slice(0, 32) || "旁白";
    case "choice":
      return inst.options?.map((o) => o.label).join(" / ") || "分支";
    case "bg":
      return inst.image || "背景";
    case "bgm":
    case "ambience":
      return inst.track || OP_LABELS[inst.op] || inst.op;
    case "se":
    case "voice":
      return inst.sound || OP_LABELS[inst.op] || inst.op;
    case "show":
    case "hide":
    case "move":
      return inst.characterId || OP_LABELS[inst.op] || inst.op;
    case "wait":
      return `${inst.ms ?? 500}ms`;
    default:
      return OP_LABELS[inst.op] || inst.op;
  }
}
