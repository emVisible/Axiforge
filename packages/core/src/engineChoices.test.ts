import { describe, expect, it } from "vitest";
import { buildChoices } from "./engineChoices";
import { emptyVariables } from "./ir";

describe("分支选项投影", () => {
  it("条件不满足或需要未解锁成就时禁用；空标签给默认名", () => {
    const state = { vars: emptyVariables(), completedBeats: [], codex: {}, unlockedAchievements: [] };
    const choices = buildChoices(state, [
      { label: "A", condition: { type: "flag", key: "ok", operator: "eq", value: true } },
      { label: "", requiresAchievement: "secret" },
      { label: "C" },
    ]);
    expect(choices[0]).toMatchObject({ disabled: true, disabledReason: "条件未满足" });
    expect(choices[1]).toMatchObject({ label: "选项 2", disabled: true, disabledReason: "需要成就解锁" });
    expect(choices[2]).toMatchObject({ label: "C", disabled: false });
  });
});
