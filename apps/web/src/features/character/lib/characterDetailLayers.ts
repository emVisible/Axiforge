import type { ComponentType } from "react";
import { Anchor, Brain, Drama, Link2, ScrollText, UserRound } from "lucide-react";

export const layerTabs: {
  key: string;
  label: string;
  Icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  color: string;
}[] = [
  {
    key: "anchor",
    label: "锚点",
    Icon: Anchor,
    color: "bg-brand-muted text-brand border-border",
  },
  {
    key: "psyche",
    label: "内心",
    Icon: Brain,
    color: "bg-danger/10 text-danger border-danger/25",
  },
  {
    key: "contour",
    label: "轮廓",
    Icon: UserRound,
    color: "bg-panel text-ink border-border",
  },
  {
    key: "demeanor",
    label: "举止",
    Icon: Drama,
    color: "bg-accent-soft/10 text-accent-soft border-accent-soft/25",
  },
  {
    key: "trace",
    label: "轨迹",
    Icon: ScrollText,
    color: "bg-accent/10 text-accent border-accent/25",
  },
  {
    key: "bond",
    label: "羁绊",
    Icon: Link2,
    color: "bg-surface-raised text-ink-muted border-border-strong",
  },
];

export const fieldLabels: Record<string, Record<string, string>> = {
  contour: {
    appearance: "外貌",
    age_era: "年龄/时代",
    identity: "身份",
    first_impression: "第一印象",
  },
  demeanor: {
    speech_style: "说话方式",
    habits: "习惯",
    typical_reaction: "常见反应",
    expressiveness: "情绪外露",
  },
  psyche: {
    desire: "深层欲望",
    fear: "核心恐惧",
    conflict: "内在矛盾",
    self_perception: "自我认知",
  },
  anchor: {
    name: "姓名",
    summary: "描述",
    essence: "概括",
    theme: "主题",
    core_belief: "信仰",
  },
  trace: { background: "出身背景", turning_point: "转折点" },
  bond: {
    attitude_to_others: "对他人态度",
    intimate_pattern: "亲密关系",
    hostile_pattern: "敌对关系",
    group_role: "群体角色",
  },
};
