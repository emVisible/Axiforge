import type { Instruction, WorldDocumentV2, WorldReaderState } from "@axiforge/core";
import { emptyWorldReaderState, revealByTarget } from "@axiforge/core";
import type { StorageProvider, WorldLibrary } from "@axiforge/editor-core";

/**
 * 「故事里走到哪，世界地图上点亮哪」（2026-12-12）。
 *
 * 此前 `@map` 只驱动旧的项目级 `WorldDocument`；绑定了 V2 世界的工程里，`@map goto X`
 * 在引擎里直接 `return state`——指令完全无效，且没有任何提示。这一层把同一条指令
 * 接到世界的读者发现状态上：`goto` / `unlock` 都算「到达」，命中的 pin 与读者视野内的
 * 相邻地点一起点亮，写进世界级读层（不进世界文档、不进存档）。
 *
 * 目标怎么写：pin id、pin 标签、实体 id、实体名字，四种任一。**不要求写地图 id**——
 * 命中的是哪张图的 pin 就点亮哪张图，与 `@map goto 旧码头` 这种不带地图的写法一致。
 */
export interface WorldRevealTracker {
  /** 处理一帧的指令（非 `@map` 的会被跳过）；落库异步排队，连续指令不会互相覆盖。 */
  handle(directives: readonly Instruction[]): void;
  /** 等队列里的写入完成（测试、离开页面前用）。 */
  flush(): Promise<void>;
}

function mapTargets(directives: readonly Instruction[]): string[] {
  const targets: string[] = [];
  for (const d of directives) {
    if (d.op !== "map") continue;
    if (d.action !== "goto" && d.action !== "unlock") continue;
    if (d.target) targets.push(d.target);
  }
  return targets;
}

/**
 * 「读层刚被点亮」的通知（模块级，世界 id 作载荷）。
 *
 * 地图面板可以在**开着的时候**继续收到揭示：原先它只在覆盖层打开那一刻读一次读层，
 * 于是玩家一边看地图一边推进剧情，新点亮的地点不会出现，要关掉再开才看得见。
 * 这里只传世界 id、不传整份状态——订阅方自己重读读层，避免让所有人都持有一份副本。
 */
type RevealListener = (worldId: string) => void;
const revealListeners = new Set<RevealListener>();

export function onWorldReveal(listener: RevealListener): () => void {
  revealListeners.add(listener);
  return () => {
    revealListeners.delete(listener);
  };
}

function trackerFor(
  library: WorldLibrary,
  world: WorldDocumentV2,
  onIssue?: (message: string) => void,
): WorldRevealTracker {
  let state: WorldReaderState | null = null;
  let warned = false;
  let queue: Promise<void> = Promise.resolve();

  const ensure = async (): Promise<WorldReaderState> => {
    if (state) return state;
    const existing = await library.loadReaderState(world.id);
    state = existing.ok ? existing.data : emptyWorldReaderState(world.id);
    return state;
  };

  const process = async (targets: readonly string[]) => {
    let current = await ensure();
    let changed = false;
    for (const target of targets) {
      const result = revealByTarget(world, current, target);
      if (result.state !== current) {
        current = result.state;
        changed = true;
      }
    }
    if (!changed) return;
    state = current;
    const saved = await library.saveReaderState(current);
    // 失败只说一次：读者进度丢了不该刷屏，但不能一个字都不说
    if (!saved.ok && !warned) {
      warned = true;
      onIssue?.(`地图发现进度没存上：${saved.error.code}`);
    }
    // 落库之后才通知：订阅方重读读层时该看到新状态（先通知再写会读到旧值）
    if (saved.ok) {
      for (const listener of revealListeners) listener(world.id);
    }
  };

  return {
    handle(directives) {
      const targets = mapTargets(directives);
      if (targets.length === 0) return;
      queue = queue.then(() => process(targets)).catch(() => {});
    },
    flush: () => queue,
  };
}

/** 项目绑定了 V2 世界才有得接；没有世界库（HTTP 后端）/ 未绑定 → null。 */
export async function createWorldRevealTracker(
  provider: StorageProvider,
  projectId: string,
  onIssue?: (message: string) => void,
): Promise<WorldRevealTracker | null> {
  const library = provider.worldLibrary;
  if (!library) return null;
  const binding = await library.bindingForProject(projectId);
  if (!binding.ok) return null;
  const loaded = await library.load(binding.data.worldId);
  if (!loaded.ok) return null;
  return trackerFor(library, loaded.data, onIssue);
}
