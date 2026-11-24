/**
 * 平台桥（M2）：**声明自己是谁、能做什么**，并在有 Hub 时探测一次。
 *
 * 三条硬约束，每条都有判据（`arboristBridge.test.ts`）：
 *
 * 1. **不阻断启动**：模块顶层没有任何 I/O 与 await。导入这个文件不会发一个请求，
 *    也不会因为 Hub 没开而抛错。
 * 2. **不重试**：`probeHub()` 一次调用只发一次请求，800ms 上限。Hub 没开是**常态**，
 *    重试只会把「没开」变成一个自己制造的高负载（spec §7 M2 原话：不发起无限重试）。
 * 3. **不影响核心创作**：没有任何创作路径依赖本模块的返回值。规则引擎、`.axsp`
 *    导入导出在 Hub 在线与离线两种状态下必须给出**逐字节相同**的结果。
 *
 * 传输只在这里：SDK 只给类型与校验器，不替应用选 fetch / Tauri invoke / 本地进程。
 *
 * **M2 只交付接缝与清单，不接任何界面**：现在没有一条创作路径调用 `probeHub()`，
 * 这正是「不阻断启动」最强的形态。调用点要等 M3（共享 AI 能力失败时显示降级来源）
 * 与 M4（配对后显示 Hub 状态）的真实需求——先接一个没人看的指示灯，等于给将来的
 * 判断塞一个假前提。
 */

import {
  ok,
  unavailable,
  failure,
  validateManifest,
  type AppDescriptor,
  type CapabilityResult,
} from './arboristSdk'

/** Axiforge 的自述。`app.toml` 的 `[hertz]` 段必须与它一致（测试比对，不靠人记）。 */
export const AXIFORGE_APP: AppDescriptor = {
  id: 'axiforge',
  title: 'Axiforge',
  type: 'app',
  contract: 1,
  entry: '/studio/projects',
  capabilities: ['health', 'deep-link'],
}

/** Hertz Hub 的只读端点。与 `Hertz:backend/config.py:hub_arborist_url` 同源：Hub 在 8787。 */
export const HUB_APPS_URL = 'http://127.0.0.1:8787/api/hub/apps'

/** 单次探测预算。比 Hub 自己的 1.2s 上游超时短——桥不该比被探测方更有耐心。 */
export const PROBE_TIMEOUT_MS = 800

export interface HubProbe {
  /** Hub 报的已注册成员数。只用于「增强可用」的一句话提示，不参与任何决策。 */
  readonly apps: number
}

type FetchLike = typeof fetch

export interface ProbeOptions {
  readonly url?: string
  readonly timeoutMs?: number
  /** 测试注入点。真实运行用 globalThis.fetch。 */
  readonly fetchImpl?: FetchLike
}

const isAbort = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && (error as { name?: string }).name === 'AbortError'

/**
 * 探测 Hub 是否可用。**永不抛异常**——不可用也是结果的一种。
 *
 * 返回四态而不是 boolean：调用方需要区分「没装/没开」（unavailable）、「开了但报错」
 * （error）和「读到了」（ok）。糊成一个 false 会让「Hub 没开」和「Hub 坏了」变成同一件事。
 */
export async function probeHub(options: ProbeOptions = {}): Promise<CapabilityResult<HubProbe>> {
  const url = options.url ?? HUB_APPS_URL
  const timeoutMs = options.timeoutMs ?? PROBE_TIMEOUT_MS
  const doFetch = options.fetchImpl ?? (globalThis as { fetch?: FetchLike }).fetch
  if (typeof doFetch !== 'function') return unavailable('hub_fetch_unavailable')

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await doFetch(url, {
      method: 'GET',
      headers: { accept: 'application/json' },
      signal: controller.signal,
    })
    if (!response.ok) return failure('hub_http_error', `HTTP ${response.status}`)
    const body = (await response.json()) as {
      status?: string
      value?: { totals?: { apps?: number } }
      reason?: string
    }
    if (body?.status !== 'ok' && body?.status !== 'degraded') {
      // Hub 在跑，但它自己说「Arborist 不可达 / 被关掉」——这仍然算本应用不可用，
      // 只是原因在 Hub 那侧，原样透出它的 reason 便于排查。
      return unavailable(`hub_${body?.reason ?? body?.status ?? 'unknown'}`)
    }
    const apps = body.value?.totals?.apps
    return ok({ apps: typeof apps === 'number' ? apps : 0 })
  } catch (error) {
    return unavailable(isAbort(error) ? 'hub_timeout' : 'hub_unreachable')
  } finally {
    clearTimeout(timer)
  }
}

/** 自检：本应用声明的契约是否被 SDK 接受。应用自己的测试用它，运行时不调用。 */
export function validateSelf(): CapabilityResult<AppDescriptor> {
  const result = validateManifest({
    name: AXIFORGE_APP.id,
    title: AXIFORGE_APP.title,
    type: AXIFORGE_APP.type,
    hertz: {
      contract: AXIFORGE_APP.contract,
      ...(AXIFORGE_APP.entry ? { entry: AXIFORGE_APP.entry } : {}),
      capabilities: [...AXIFORGE_APP.capabilities],
    },
  })
  if (!result.ok) return failure('manifest_invalid', result.issues.map((i) => `${i.code}:${i.path}`).join(','))
  const section = result.section
  return ok({
    ...AXIFORGE_APP,
    contract: section?.contract ?? AXIFORGE_APP.contract,
    capabilities: section?.capabilities ?? [],
  })
}
