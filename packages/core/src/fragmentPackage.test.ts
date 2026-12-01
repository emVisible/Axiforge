import { describe, expect, it } from "vitest";
import {
  createFragmentArtifact,
  inspectFragmentArtifact,
  parseFragmentArtifact,
  serializeFragmentArtifact,
} from "./fragmentPackage";
import type { FragmentManifest } from "./fragment";
import type { StoryPackage } from "./ir";

const story: StoryPackage = {
  irVersion: 1, projectId: "p", title: "分片", startBeatId: "open",
  characters: [], scenes: [], transitions: [],
  beats: [{ id: "open", script: [{ op: "narration", text: "信。" }], isEnding: true, endingLabel: "读" }],
};
const manifest: FragmentManifest = {
  fragmentId: "fragment:p/letter", version: 1, title: "信", entry: "beat:open",
  exits: [{ id: "read", beatId: "open" }], capabilities: ["headless"],
};

describe("分片产物", () => {
  it("序列化往返保留 manifest 与 story", () => {
    const artifact = createFragmentArtifact(manifest, story);
    expect(parseFragmentArtifact(serializeFragmentArtifact(artifact))).toEqual({
      artifact,
      issues: [],
    });
  });

  it("坏 JSON/错误 format/坏契约都显式拒绝", () => {
    expect(parseFragmentArtifact("{").artifact).toBeNull();
    expect(parseFragmentArtifact(JSON.stringify({ ...createFragmentArtifact(manifest, story), format: "x" })).issues[0]).toContain("format");
    expect(parseFragmentArtifact(JSON.stringify({ ...createFragmentArtifact({ ...manifest, exits: [] }, story) })).issues.join()).toContain("exit");
  });

  it("体检：字节预算、缺失资产与契约问题", () => {
    const artifact = createFragmentArtifact(
      {
        ...manifest,
        assets: ["bg:echo/interior", "sprite:yansha/neutral"],
        budget: { bytes: 10 },
      },
      story,
    );
    const bad = inspectFragmentArtifact(artifact, {
      knownAssets: new Set(["bg:echo/interior"]),
    });
    expect(bad.bytes).toBeGreaterThan(10);
    expect(bad.overBudget).toBe(true);
    expect(bad.missingAssets).toEqual(["sprite:yansha/neutral"]);
    expect(bad.issues.join()).toContain("超过预算");
    expect(bad.issues.join()).toContain("缺失资产");

    const ok = inspectFragmentArtifact(artifact, {
      knownAssets: new Set(["bg:echo/interior", "sprite:yansha/neutral"]),
    });
    expect(ok.missingAssets).toEqual([]);
    expect(ok.budgetBytes).toBe(10);

    const noBudget = inspectFragmentArtifact(createFragmentArtifact(manifest, story));
    expect(noBudget.budgetBytes).toBeNull();
    expect(noBudget.overBudget).toBe(false);
    expect(noBudget.missingAssets).toEqual([]);

    const emoji = inspectFragmentArtifact(
      createFragmentArtifact({ ...manifest, title: "信😀" }, story),
    );
    expect(emoji.bytes).toBeGreaterThan(0);
  });
});
