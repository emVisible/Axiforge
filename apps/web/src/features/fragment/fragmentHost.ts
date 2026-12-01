import {
  HeadlessFragmentRuntime,
  type FragmentArtifact,
  type FragmentEvent,
  type FragmentSnapshot,
} from "@axiforge/core";

/** 宿主侧最小 JS API：直接把无头运行时翻译成事件，不假设宿主 UI。 */
export class FragmentHostBridge {
  private readonly runtime: HeadlessFragmentRuntime;

  constructor(artifact: FragmentArtifact) {
    this.runtime = new HeadlessFragmentRuntime(artifact.story, artifact.manifest);
  }

  start(): FragmentEvent[] {
    return this.runtime.events();
  }

  advance(): FragmentEvent[] {
    return this.runtime.advance();
  }

  choose(index: number): FragmentEvent[] {
    return this.runtime.choose(index);
  }

  get snapshot(): FragmentSnapshot {
    return this.runtime.snapshot;
  }
}
