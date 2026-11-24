/**
 * 平台桥的判据（M2）。
 *
 * 这一组测的不是「桥能不能连上 Hub」，而是**桥会不会拖累应用**：
 *
 * ① 导入不产生任何 I/O —— 没有 Hub 的机器上，这个模块连一个请求都不该发；
 * ② 探测失败只有一种代价：一次 800ms 上限的尝试，然后安静地返回 unavailable；
 * ③ 核心创作在 Hub 在线 / 离线两种状态下**逐字节一致** —— 这是 M2 的验收原话，
 *    也是「Hub 是增强不是依赖」唯一可判的形态。
 */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { draftFromProse, parseAxs, printAxs } from '@axiforge/axs'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AXIFORGE_APP, HUB_APPS_URL, probeHub, validateSelf } from './arboristBridge'

type FetchLike = typeof fetch

const hubOk: FetchLike = () =>
  Promise.resolve({
    ok: true,
    status: 200,
    json: () => Promise.resolve({ status: 'ok', value: { totals: { apps: 3, running: 2 } } }),
  } as Response)

const hubDown: FetchLike = () => Promise.reject(new TypeError('Failed to fetch'))

beforeEach(() => {
  vi.restoreAllMocks()
})

describe('应用自述', () => {
  it('声明能被 SDK 接受（能力都在词汇表里、契约版本对得上）', () => {
    const result = validateSelf()

    expect(result.status).toBe('ok')
    if (result.status !== 'ok') return
    expect(result.value.id).toBe('axiforge')
    expect(result.value.capabilities).toEqual(['health', 'deep-link'])
  })

  it('app.toml 的 [hertz] 段与代码里的自述一致', () => {
    // 没有 TOML 解析器，也不想为一个测试引入依赖：manifest 是我们自己写的、
    // 格式稳定，用规范化文本比对最直接。改一边不改另一边会在这里红。
    const manifest = readFileSync(join(__dirname, '../../../../../app.toml'), 'utf8')
    expect(manifest).toContain('name  = "axiforge"')
    expect(manifest).toContain('[hertz]')
    expect(manifest).toContain(`contract = ${AXIFORGE_APP.contract}`)
    expect(manifest).toContain(`entry = "${AXIFORGE_APP.entry}"`)
    expect(manifest).toContain(`capabilities = [${AXIFORGE_APP.capabilities.map((c) => `"${c}"`).join(', ')}]`)
  })
})

describe('探测 Hub', () => {
  it('Hub 在跑：读到成员数', async () => {
    const result = await probeHub({ fetchImpl: hubOk })

    expect(result).toEqual({ status: 'ok', value: { apps: 3 } })
  })

  it('Hub 没开：一次尝试后返回 unavailable，不重试', async () => {
    let calls = 0
    const counting: FetchLike = (...args) => {
      calls += 1
      return hubDown(...args)
    }

    const result = await probeHub({ fetchImpl: counting })

    expect(result.status).toBe('unavailable')
    if (result.status !== 'unavailable') return
    expect(result.reason).toBe('hub_unreachable')
    // 这条是「不发起无限重试」的唯一判据：一次调用 = 一次请求。
    expect(calls).toBe(1)
  })

  it('Hub 不应答：超时也是 unavailable，不是挂住', async () => {
    const hanging: FetchLike = (_url, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))
        })
      })

    const result = await probeHub({ timeoutMs: 10, fetchImpl: hanging })

    expect(result.status).toBe('unavailable')
    if (result.status !== 'unavailable') return
    expect(result.reason).toBe('hub_timeout')
  })

  it('Hub 回了错误状态：是 error，不是「不可用」', async () => {
    const broken: FetchLike = () =>
      Promise.resolve({ ok: false, status: 502, json: () => Promise.resolve({}) } as Response)

    const result = await probeHub({ fetchImpl: broken })

    expect(result.status).toBe('error')
    if (result.status !== 'error') return
    expect(result.reason).toBe('hub_http_error')
  })

  it('Hub 活着但它说 Arborist 不可达：把原因原样透出', async () => {
    const noArborist: FetchLike = () =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({ status: 'unavailable', reason: 'arborist_unreachable' }),
      } as Response)

    const result = await probeHub({ fetchImpl: noArborist })

    expect(result.status).toBe('unavailable')
    if (result.status !== 'unavailable') return
    expect(result.reason).toBe('hub_arborist_unreachable')
  })

  it('默认打到 Hertz 的 /api/hub/apps，不发明第二个端点', async () => {
    const seen: string[] = []
    const recorder: FetchLike = (input) => {
      seen.push(String(input))
      return hubOk(input as RequestInfo)
    }

    await probeHub({ fetchImpl: recorder })

    expect(seen).toEqual([HUB_APPS_URL])
  })
})

describe('导入本模块不产生任何 I/O', () => {
  it('冷导入时一个请求都不发（Hub 没开的机器上启动不该被拖）', async () => {
    vi.resetModules()
    const spy = vi.spyOn(globalThis, 'fetch')

    const mod = await import('./arboristBridge')

    expect(spy).not.toHaveBeenCalled()
    expect(typeof mod.probeHub).toBe('function')
  })
})

describe('核心创作与 Hub 状态无关', () => {
  const snapshot = () => {
    // `draftFromProse` 直接返回 AXS 文本；导出再导回是 `.axsp` 那条 IR 通路的最小形态
    const axs = draftFromProse({
      prose: '他推开门，屋里没有人。桌上放着一封没开封的信。',
      title: '空屋',
      roleNames: ['阿澈'],
    })
    return { axs, printed: printAxs(parseAxs(axs)) }
  }

  it('Hub 在线与离线，规则引擎产出逐字节一致', async () => {
    await probeHub({ fetchImpl: hubOk })
    const withHub = snapshot()

    await probeHub({ fetchImpl: hubDown })
    const withoutHub = snapshot()

    expect(withoutHub).toEqual(withHub)
    expect(withHub.axs.length).toBeGreaterThan(0)
  })
})
