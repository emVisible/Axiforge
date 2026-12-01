import type { FragmentCheckpoint, FragmentMode } from "@axiforge/core";
import {
  hostCommandMessage,
  readFragmentEvent,
  type FragmentEnvironment,
  type FragmentProtocolCommand,
  type FragmentProtocolEvent,
} from "./protocol";

interface FragmentHostClientOptions {
  fragmentId: string;
  frameWindow: Window;
  origin?: string;
  targetOrigin?: string;
}

/** 宿主侧：向 iframe 发命令，并订阅分片事件。 */
export class FragmentHostClient {
  private readonly frameWindow: Window;
  private readonly fragmentId: string;
  private readonly origin: string;
  private readonly targetOrigin: string;
  private readonly listeners = new Set<(event: FragmentProtocolEvent) => void>();

  constructor(options: FragmentHostClientOptions) {
    this.frameWindow = options.frameWindow;
    this.fragmentId = options.fragmentId;
    this.origin = options.origin ?? window.location.origin;
    this.targetOrigin = options.targetOrigin ?? this.origin;
    window.addEventListener("message", this.handleMessage);
  }

  subscribe(listener: (event: FragmentProtocolEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  start(options?: FragmentEnvironment): void {
    this.send({ type: "start", options });
  }

  resume(checkpoint: FragmentCheckpoint, options?: FragmentEnvironment): void {
    this.send({ type: "resume", checkpoint, options });
  }

  advance(): void {
    this.send({ type: "advance" });
  }

  choose(index: number): void {
    this.send({ type: "choose", index });
  }

  setMode(mode: FragmentMode): void {
    this.send({ type: "setMode", mode });
  }

  setEnvironment(environment: FragmentEnvironment): void {
    this.send({ type: "setEnvironment", environment });
  }

  close(): void {
    this.send({ type: "close" });
  }

  dispose(): void {
    this.listeners.clear();
    window.removeEventListener("message", this.handleMessage);
  }

  private send(command: FragmentProtocolCommand): void {
    this.frameWindow.postMessage(
      hostCommandMessage(this.fragmentId, command),
      this.targetOrigin,
    );
  }

  private handleMessage = (event: MessageEvent): void => {
    if (event.source !== this.frameWindow) return;
    if (event.origin !== this.origin) return;
    const fragmentEvent = readFragmentEvent(event.data, this.fragmentId);
    if (!fragmentEvent) return;
    for (const listener of this.listeners) listener(fragmentEvent);
  };
}
