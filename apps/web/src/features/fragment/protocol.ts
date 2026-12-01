import {
  HeadlessFragmentRuntime,
  isFragmentCheckpoint,
  type FragmentArtifact,
  type FragmentCheckpoint,
  type FragmentEvent,
  type FragmentMode,
  type FragmentSnapshot,
} from "@axiforge/core";

export const FRAGMENT_CHANNEL = "axiforge-fragment";
export const FRAGMENT_PROTOCOL_VERSION = 1;
const FRAGMENT_DOM_EVENT = "axiforge:fragment";

export interface FragmentReadyEvent {
  readonly type: "ready";
  readonly fragmentId: string;
  readonly version: number;
  readonly modes: readonly FragmentMode[];
  readonly capabilities: readonly string[];
}

export interface FragmentStateEvent {
  readonly type: "state";
  readonly snapshot: FragmentSnapshot;
  readonly checkpoint: FragmentCheckpoint;
}

export interface FragmentEnvironment {
  readonly locale?: string;
  readonly volume?: number;
  readonly reducedMotion?: boolean;
  readonly mode?: FragmentMode;
}

export type FragmentProtocolEvent = FragmentEvent | FragmentReadyEvent | FragmentStateEvent;

export type FragmentProtocolCommand =
  | { readonly type: "start"; readonly options?: FragmentEnvironment }
  | {
      readonly type: "resume";
      readonly checkpoint: FragmentCheckpoint;
      readonly options?: FragmentEnvironment;
    }
  | { readonly type: "advance" }
  | { readonly type: "choose"; readonly index: number }
  | { readonly type: "setMode"; readonly mode: FragmentMode }
  | { readonly type: "setEnvironment"; readonly environment: FragmentEnvironment }
  | { readonly type: "close" };

export interface FragmentMessage {
  readonly channel: typeof FRAGMENT_CHANNEL;
  readonly protocol: typeof FRAGMENT_PROTOCOL_VERSION;
  readonly direction: "host-to-fragment" | "fragment-to-host";
  readonly fragmentId: string;
  readonly command?: FragmentProtocolCommand;
  readonly event?: FragmentProtocolEvent;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function isEnvironment(value: unknown): value is FragmentEnvironment {
  if (!isRecord(value)) return false;
  if (
    value.mode !== undefined &&
    value.mode !== "stage" &&
    value.mode !== "overlay" &&
    value.mode !== "headless"
  ) {
    return false;
  }
  if (
    value.locale !== undefined &&
    (typeof value.locale !== "string" || !value.locale.trim())
  ) {
    return false;
  }
  if (
    value.volume !== undefined &&
    (typeof value.volume !== "number" || value.volume < 0 || value.volume > 1)
  ) {
    return false;
  }
  if (value.reducedMotion !== undefined && typeof value.reducedMotion !== "boolean") {
    return false;
  }
  return true;
}

function isCommand(value: unknown): value is FragmentProtocolCommand {
  if (!isRecord(value) || typeof value.type !== "string") return false;
  switch (value.type) {
    case "start":
      return value.options === undefined || isEnvironment(value.options);
    case "advance":
    case "close":
      return true;
    case "resume":
      return (
        isFragmentCheckpoint(value.checkpoint) &&
        (value.options === undefined || isEnvironment(value.options))
      );
    case "choose":
      return (
        typeof value.index === "number" &&
        Number.isInteger(value.index) &&
        value.index >= 0
      );
    case "setMode":
      return value.mode === "stage" || value.mode === "overlay" || value.mode === "headless";
    case "setEnvironment":
      return isEnvironment(value.environment);
    default:
      return false;
  }
}

const EVENT_TYPES = new Set([
  "ready",
  "state",
  "line",
  "choice",
  "wait",
  "exit",
  "error",
]);

function isEvent(value: unknown): value is FragmentProtocolEvent {
  return isRecord(value) && typeof value.type === "string" && EVENT_TYPES.has(value.type);
}

export function isFragmentMessage(value: unknown): value is FragmentMessage {
  if (!isRecord(value)) return false;
  if (value.channel !== FRAGMENT_CHANNEL) return false;
  if (value.protocol !== FRAGMENT_PROTOCOL_VERSION) return false;
  if (typeof value.fragmentId !== "string" || !value.fragmentId) return false;
  if (value.direction === "host-to-fragment") return isCommand(value.command);
  if (value.direction === "fragment-to-host") return isEvent(value.event);
  return false;
}

export function hostCommandMessage(
  fragmentId: string,
  command: FragmentProtocolCommand,
): FragmentMessage {
  return {
    channel: FRAGMENT_CHANNEL,
    protocol: FRAGMENT_PROTOCOL_VERSION,
    direction: "host-to-fragment",
    fragmentId,
    command,
  };
}

export function fragmentEventMessage(
  fragmentId: string,
  event: FragmentProtocolEvent,
): FragmentMessage {
  return {
    channel: FRAGMENT_CHANNEL,
    protocol: FRAGMENT_PROTOCOL_VERSION,
    direction: "fragment-to-host",
    fragmentId,
    event,
  };
}

export function readHostCommand(
  value: unknown,
  fragmentId: string,
): FragmentProtocolCommand | null {
  if (!isFragmentMessage(value)) return null;
  if (value.fragmentId !== fragmentId) return null;
  if (value.direction !== "host-to-fragment") return null;
  return value.command ?? null;
}

export function readFragmentEvent(
  value: unknown,
  fragmentId: string,
): FragmentProtocolEvent | null {
  if (!isFragmentMessage(value)) return null;
  if (value.fragmentId !== fragmentId) return null;
  if (value.direction !== "fragment-to-host") return null;
  return value.event ?? null;
}

interface FragmentSessionOptions {
  targetWindow?: Window;
  targetOrigin?: string;
  commandSource?: Window | null;
  commandOrigin?: string;
  onEvent?: (event: FragmentProtocolEvent) => void;
  onMode?: (mode: FragmentMode) => void;
  onEnvironment?: (environment: FragmentEnvironment) => void;
  onClose?: () => void;
}

/** 分片侧：接收宿主命令，把无头运行时事件发回宿主。 */
export class FragmentProtocolSession {
  private readonly artifact: FragmentArtifact;
  private runtime: HeadlessFragmentRuntime;
  private readonly targetWindow: Window;
  private readonly targetOrigin: string;
  private readonly commandSource: Window | null;
  private readonly commandOrigin: string;
  private readonly options: FragmentSessionOptions;
  private started = false;
  private environment: FragmentEnvironment = {};

  constructor(artifact: FragmentArtifact, options: FragmentSessionOptions = {}) {
    this.artifact = artifact;
    this.runtime = new HeadlessFragmentRuntime(artifact.story, artifact.manifest);
    this.options = options;
    this.targetWindow = options.targetWindow ?? window.parent;
    this.targetOrigin = options.targetOrigin ?? window.location.origin;
    this.commandSource = options.commandSource ?? window.parent;
    this.commandOrigin = options.commandOrigin ?? window.location.origin;
  }

  get fragmentId(): string {
    return this.artifact.manifest.fragmentId;
  }

  attach(): void {
    window.addEventListener("message", this.handleMessage);
    this.emit({
      type: "ready",
      fragmentId: this.fragmentId,
      version: this.artifact.manifest.version,
      modes: this.modes(),
      capabilities: [...(this.artifact.manifest.capabilities ?? [])],
    });
  }

  detach(): void {
    window.removeEventListener("message", this.handleMessage);
  }

  start(options?: FragmentEnvironment): FragmentEvent[] {
    this.applyEnvironment(options);
    if (this.started) return [];
    this.started = true;
    return this.publish(this.runtime.events());
  }

  resume(
    checkpoint: FragmentCheckpoint,
    options?: FragmentEnvironment,
  ): FragmentEvent[] {
    this.applyEnvironment(options);
    if (this.started) return [];
    if (checkpoint.state.status === "ended") {
      this.emit({
        type: "error",
        code: "checkpoint_ended",
        detail: "检查点已结束；请用 exit 快照而不是继续恢复",
      });
      return [];
    }
    try {
      this.runtime = new HeadlessFragmentRuntime(
        this.artifact.story,
        this.artifact.manifest,
        { checkpoint },
      );
    } catch (cause) {
      this.emit({
        type: "error",
        code: "bad_checkpoint",
        detail: String(cause),
      });
      return [];
    }
    this.started = true;
    return this.publish(this.runtime.events());
  }

  advance(): FragmentEvent[] {
    if (!this.started) return [];
    return this.publish(this.runtime.advance());
  }

  choose(index: number): FragmentEvent[] {
    if (!this.started) return [];
    return this.publish(this.runtime.choose(index));
  }

  private modes(): FragmentMode[] {
    return [...(this.artifact.manifest.presentation?.modes ?? ["stage", "overlay", "headless"])];
  }

  private applyEnvironment(options?: FragmentEnvironment): void {
    if (!options) return;
    const next: {
      locale?: string;
      volume?: number;
      reducedMotion?: boolean;
      mode?: FragmentMode;
    } = { ...this.environment };
    if (options.mode !== undefined) {
      if (!this.modes().includes(options.mode)) {
        this.emit({
          type: "error",
          code: "unsupported_mode",
          detail: `分片不支持模式：${options.mode}`,
        });
      } else {
        next.mode = options.mode;
        this.options.onMode?.(options.mode);
      }
    }
    if (options.locale !== undefined) {
      const allowed = this.artifact.manifest.inputs?.locales;
      if (allowed && allowed.length > 0 && !allowed.includes(options.locale)) {
        this.emit({
          type: "error",
          code: "unsupported_locale",
          detail: `分片未声明语言：${options.locale}`,
        });
      } else {
        next.locale = options.locale;
      }
    }
    if (options.volume !== undefined) {
      next.volume = Math.min(1, Math.max(0, options.volume));
    }
    if (options.reducedMotion !== undefined) {
      next.reducedMotion = options.reducedMotion;
    }
    this.environment = next;
    this.options.onEnvironment?.({ ...next });
  }

  private handleMessage = (event: MessageEvent): void => {
    if (event.source !== this.commandSource) return;
    if (event.origin !== this.commandOrigin) return;
    const command = readHostCommand(event.data, this.fragmentId);
    if (!command) return;
    switch (command.type) {
      case "start":
        this.start(command.options);
        break;
      case "resume":
        this.resume(command.checkpoint, command.options);
        break;
      case "advance":
        this.advance();
        break;
      case "choose":
        this.choose(command.index);
        break;
      case "setMode":
        this.applyEnvironment({ mode: command.mode });
        break;
      case "setEnvironment":
        this.applyEnvironment(command.environment);
        break;
      case "close":
        this.options.onClose?.();
        break;
    }
  };

  private publish(events: FragmentEvent[]): FragmentEvent[] {
    if (!events.some((event) => event.type === "exit")) {
      this.emit({
        type: "state",
        snapshot: this.runtime.snapshot,
        checkpoint: this.runtime.checkpoint(),
      });
    }
    for (const event of events) this.emit(event);
    return events;
  }

  private emit(event: FragmentProtocolEvent): void {
    const message = fragmentEventMessage(this.fragmentId, event);
    this.targetWindow.postMessage(message, this.targetOrigin);
    window.dispatchEvent(new CustomEvent(FRAGMENT_DOM_EVENT, { detail: message }));
    this.options.onEvent?.(event);
  }
}
