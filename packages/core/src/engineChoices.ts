import { evaluateCondition } from "./conditions";
import type { ChoiceOption, CodexLedger, RuntimeVariables } from "./ir";

export interface ViewChoice {
  index: number;
  label: string;
  to?: string | null;
  disabled: boolean;
  disabledReason?: string | null;
}

export function buildChoices(
  state: {
    vars: RuntimeVariables;
    completedBeats: string[];
    codex: CodexLedger;
    unlockedAchievements: string[];
  },
  options: ChoiceOption[] | undefined | null,
): ViewChoice[] {
  const completed = new Set(state.completedBeats);
  const achievements = new Set(state.unlockedAchievements);
  return (options ?? []).map((opt, index) => {
    const okCond = evaluateCondition(
      opt.condition,
      state.vars,
      completed,
      state.codex,
      achievements,
    );
    const okAch =
      !opt.requiresAchievement || achievements.has(opt.requiresAchievement);
    const ok = okCond && okAch;
    return {
      index,
      label: opt.label || `选项 ${index + 1}`,
      to: opt.to ?? null,
      disabled: !ok,
      disabledReason: ok
        ? null
        : opt.requiresAchievement
          ? "需要成就解锁"
          : "条件未满足",
    };
  });
}
