# 可嵌入分片（Embeddable Fragment）设计 v0.1

> 状态：**V19 v1 已完成**。F1 契约/无头运行时/JSON 包/沙盒导入导出；F2 presenter、JS API、postMessage/DOM、三模式沙盒、iframe 宿主、检查点恢复、分片体检、环境注入与运行时资产占位；F3 官方「旧店来信」3 出口分片、宿主接入文档、移动端与键盘走查。已知限度：手柄硬件未真机、zip/资产打包、跨 origin 配置、exit effects 改写、Tauri 下载未逐台走查。
> 关联：[产品方向](PLAN-product-direction.md)、[关系型叙事](PLAN-relation-novel.md)、[世界志地图](PLAN-world-map.md)。

## 1. 定位：视觉小说不只是一部作品

视觉小说是一种叙事交付形态。它可以是：

1. **完整作品**：`.axsp` / 桌面 / Web，玩家从头玩到尾；
2. **嵌入式叙事层**：嵌进 RPG、解谜、模拟、动作游戏或工具型应用，在需要的地方出现；
3. **无头叙事引擎**：宿主自己渲染 UI，AXS 只负责推进、条件与状态。

分片（Fragment）就是第二种与第三种形态的最小交付单位：**一段自带入口/出口的叙事，不要求宿主也是一部 VN。**

## 2. 为什么这是我们的优势

组合式设计已经把我们逼到正确的形状：

- 舞台是层、声音是层、地图是层、关系是层；
- AXS 是唯一语法，运行时是独立 IR；
- `.axsp` 已经是自包含包。

所以“分片”不是另起一套引擎，而是把现有运行时**切出一个带契约的子集**。竞品里最接近的是 Yarn Spinner 与 ink，但它们主要解决对话层；我们额外携带舞台、关系、地图与 UI 皮肤，因此可以交付“完整的 VN 时刻”，也可以只交付状态。

## 3. 研究：叙事中间件是怎么被嵌入的

| 参考 | 关键做法 | 对我们的意义 |
| --- | --- | --- |
| Yarn Spinner | 剧本像 screenplay；编译后由引擎驱动；自带 presenter，也可无头；Commands 调宿主代码；每行有 line ID 用于本地化/配音；官方明说不做生成式 AI，拒绝承担非对话职责 | 最接近的形态：**headless + 可替换外观 + 命令/变量桥**。我们应把“不做非叙事职责”写进分片契约 |
| ink | “Markup, not programming”；定位就是 middleware；编译成 JSON；Unity/Unreal 有官方集成；Inky 边写边玩 | 作者语言优先、编译产物稳定、引擎适配层薄 |
| articy:draft | 可视化数据库 + Flow；导出/API + Unity/Unreal 集成；把对白、任务、变量、本地化放在同一源 | 分片的 manifest 应该像“可导出的叙事资产”，而不是运行时截图 |
| Polaris 互动叙事笔记 | storylet 按条件激活；dynamic casting 把角色/地点填入剧幕；Hades 用规则化 bark 系统 | 分片可以按宿主状态挑选内容；入口/出口就是 storylet 的契约 |
| Yarn Spinner 用户反馈 | “runs entirely headless… refuses to take on non-dialogue responsibilities… steps out of the way” | 分片应该能“消失”在宿主里，而不是要求宿主变成 VN |

## 4. 三种呈现模式

| 模式 | 谁渲染 | 适用 | v1 |
| --- | --- | --- | --- |
| `stage` | 分片自带完整舞台（背景/立绘/对话框/转场） | 独立 VN、过场、梦境 | 是 |
| `overlay` | 宿主提供画面，分片只出对话框/选项 | RPG 支线、动作游戏对话、解谜提示 | 是 |
| `headless` | 宿主完全自绘；分片只推进状态与发事件 | 已有 UI 系统的游戏、工具型应用 | 是 |

三种模式共用同一份 AXS 与运行时，只换 presenter；不允许为每种模式写一套剧本。

## 5. 分片契约

```json
{
  "fragmentId": "fragment:echo/letter",
  "version": 1,
  "title": "旧店来信",
  "entry": "beat:letter-open",
  "exits": [
    {
      "id": "read",
      "effects": { "flags": { "read_letter": true }, "relations": { "yansha.player.trust": 1 } }
    },
    { "id": "ignored", "effects": { "flags": { "read_letter": false } } }
  ],
  "inputs": {
    "flags": ["met_yansha"],
    "relations": ["yansha.player.trust"],
    "device": ["desktop", "mobile", "gamepad"],
    "locale": ["zh-CN", "en"]
  },
  "capabilities": ["stage", "relations"],
  "assets": ["bg:echo/interior", "sprite:yansha/neutral", "audio-se:brass-bell"],
  "presentation": { "modes": ["stage", "overlay", "headless"], "skin": "echo-default" },
  "save": { "mode": "host", "snapshot": ["flags", "memory", "relations"] },
  "budget": { "bytes": 5242880, "durationSec": 180 }
}
```

约定：

- **入口/出口**是契约的核心：宿主只认 exit id 与 effects，不读内部 Beat。
- **输入**只声明需要的状态，不要求宿主交出全部存档。
- **能力**决定宿主是否需要提供地图/关系 UI；不支持的能力在导出时降级或拒绝。
- **资产**用 A4 的目录 ID；宿主包内解析，缺失时给占位与原因，不静默。
- **存档**默认宿主持有；分片只在内存里保留运行时状态。
- **版本**用于宿主兼容；破坏性变更升 major。

## 6. 宿主桥协议（Web 先行）

第一版只做 Web/桌面 WebView 宿主，后续引擎适配复用同一协议。

### 6.1 宿主 → 分片

```ts
// ✓ = 已实现
start(options?)                            // ✓ 幂等；options 带 locale/volume/reducedMotion/mode
resume(checkpoint, options?)               // ✓ 不透明检查点；已结束/坏检查点拒绝
setEnvironment(environment)                // ✓ 运行中更新语言/音量/减少动效
choose(index)                              // ✓
advance()                                  // ✓
setMode("stage" | "overlay" | "headless")  // ✓ 不在 manifest 模式内时回 error
close()                                    // ✓
```

### 6.2 分片 → 宿主

```ts
ready({ fragmentId, version, modes, capabilities })  // ✓
line({ speaker, text, voice, lineId })               // ✓ 另带 beatId/characterId/rich
choice({ options: [{ index, label }] })              // ✓ 另带 disabled
wait({ ms })                                         // ✓
exit({ id, effects, snapshot })                      // ✓
error({ code, detail })                              // ✓
state({ snapshot, checkpoint })                      // ✓ 每次暂停先发；exit 前不发
```

- 事件通过 `postMessage` / DOM CustomEvent / 直接 JS API 暴露；同一份 payload。
- 分片不发网络请求；资源 URL 由宿主或包内解析。
- 宿主可以拒绝/改写 exit effects（例如游戏规则不允许某关系变化）。
- 全部接口可离线；时钟由宿主提供，避免分片自己计时导致暂停不一致。

### 6.3 无头模式的边界

- 分片只回答“下一行/选项/出口”，不假设屏幕尺寸、输入设备、UI 结构。
- 宿主负责打字机效果、自动播放、跳过、历史记录；分片只提供 lineId 与文本。
- 关系/地图状态通过 `state` 事件同步，宿主可以映射到自己的阵营/好感系统。

### 6.4 Web 协议已落地（2026-11-27）

消息信封（`postMessage` 与 DOM `axiforge:fragment` 事件用同一份 payload）：

```json
{
  "channel": "axiforge-fragment",
  "protocol": 1,
  "direction": "host-to-fragment",
  "fragmentId": "fragment:demo/letter",
  "command": { "type": "advance" }
}
```

```json
{
  "channel": "axiforge-fragment",
  "protocol": 1,
  "direction": "fragment-to-host",
  "fragmentId": "fragment:demo/letter",
  "event": { "type": "line", "lineId": "open:0", "speaker": "晏纱", "text": "你来了。" }
}
```

- 分片侧 `FragmentProtocolSession`：`start/resume/advance/choose/setMode/setEnvironment/close` 命令分发，事件同时发 `postMessage` 与 DOM CustomEvent；只在源窗口与来源 origin 都对上时接受命令，默认同源，不默认 `*`。
- 宿主侧 `FragmentHostClient`：按 `frameWindow` 与 origin 过滤事件，`start()`/`resume()` 幂等；宿主在 iframe `load` 与 `ready` 各发一次初始命令，覆盖懒加载竞态。
- 检查点：`state` 事件带公开 `snapshot` 与不透明 `checkpoint`；宿主存 JSON，`resume(checkpoint)` 从暂停点恢复。分片校验检查点版本与核心结构，拒绝已结束/坏检查点；exit 前不发 `state`，宿主用 exit 的 snapshot 收尾。
- 环境：`start/resume` 可带 `locale`/`volume`/`reducedMotion`/`mode`；`setEnvironment` 运行中更新。分片按 manifest 声明的模式与语言校验；分片页把 `locale` 落到 `<html lang>`，把 `reducedMotion` 落到 `data-reduced-motion`，供皮肤/宿主读取。
- 真实嵌入：`/fragment-embed`（裸路由，不分发 Studio 壳层）由 `/studio/fragment-host` 用 iframe 承载；宿主按钮全部走协议，检查点自动写入宿主 localStorage，刷新后从暂停点恢复；沙盒页顶部可进入示例。
- 舞台：官方「旧店来信」带晏纱立绘；背景加载失败显示「背景缺失」占位而不是破图。
- 判据：`protocol.test.ts` 3 条（信封往返、拒绝错频道/方向/分片/负索引/坏环境、state 事件反序列化）；`fragment.test.ts` 检查点恢复与坏检查点拒绝；E2E `fragment-host.spec.ts` 走 stage → headless → stage，验证 lang/reduced-motion、推进到选项、刷新恢复、再完成读信出口；截图 `v19-fragment-host.png`。
- 尚未实现：`postMessage` 跨 origin 配置界面、宿主对 exit effects 的拒绝/改写、`.axsp-fragment` zip 与资产打包、手柄硬件真机走查。

## 7. 设备与类型适配

| 场景 | 要求 | 分片策略 |
| --- | --- | --- |
| 桌面 VN | 16:9 舞台、键鼠 | `stage`，完整演出 |
| 手机 | 安全区、触控、竖屏/横屏 | `overlay`/`stage` 自适应；文本行长与按钮高度下限 |
| 主机/手柄 | 焦点导航、无鼠标 | 选项/对话框可聚焦；不依赖 hover |
| RPG 支线 | 宿主地图/角色，对话覆盖 | `overlay`，对话不遮关键 HUD；exit 写任务 flag |
| 解谜提示 | 短句、快速关闭、无存档 | `headless` 或 `overlay`，exit 只写提示已读 |
| 动作游戏 bark | 短、可打断、无选项 | `headless`，一次 line 即结束 |
| 模拟/经营事件 | 由数值触发，结果影响关系 | storylet + `state` 输入输出 |

原则：**同一段内容可以按模式降级呈现，但不按模式重写。**

已完成：手机宽度（390×844）沙盒无横向溢出并能推进；键盘焦点可直接操作宿主「继续」。手柄硬件尚未真机走查，键盘焦点路径作为无鼠标替代证据。

## 8. 创作流

1. 在现有工程里正常写 AXS、编排、试玩；
2. 选中一段 Beat 范围 →「导出分片」；
3. 填写入口、出口、输入/输出、能力、目标设备；
4. 契约校验：未声明的关系/flag、缺失资产、exit 不可达、体积超预算（`inspectFragmentArtifact` 静态体检 + 背景缺失运行时占位已落地；导出 UI 后置）；
5. 在「宿主沙盒」里试运行三种模式；
6. 导出分片包：沙盒已提供 `.axiforge-fragment.json` 下载/导入；`.axsp-fragment` zip 与资产打包后置；
7. 宿主接入文档：[可嵌入分片与宿主接入](user/publish/fragments.md) 已提供事件表与示例代码；自动生成后置。

不做：一键生成 Unity/Godot SDK；第一版只给协议与 Web 示例，社区可移植。

## 9. 与组合式设计的关系

- 分片 = 模块的子集 + 契约；不新增运行时。
- 地图/关系作为能力：宿主不支持时，分片可以只用它们的“状态”，不显示 UI。
- 官方示例包可以同时提供完整作品与一个可嵌入分片，证明“同一内容、多种交付”。
- 反 AI：分片不携带任何模型调用；“内容适配”靠作者写变体或确定性条件，不靠生成。

## 10. 里程碑（V19）

### F1 契约与无头运行时

- `FragmentManifest` schema、契约校验、分片 JSON 包序列化/解析（zip 与资产校验后置）；
- headless presenter + `start/advance/choose/exit`；
- 判据：manifest 往返、exit effects 正确、缺出口报错。

### F2 舞台/覆盖层与宿主桥

- `stage` / `overlay` presenter；Web 宿主 JS API 桥；`postMessage`/DOM 协议与 iframe 宿主示例；
- 宿主沙盒页面；locale/音量/reduced motion；
- 判据：E2E 在沙盒里完成一段分片并获得 exit effects；E2E 用协议驱动嵌入分片。
- 状态：**完成**。presenter、JS API、postMessage/DOM、iframe 示例、检查点恢复、分片体检、locale/volume/reducedMotion 注入与运行时资产占位均已落地。

### F3 官方示例与设备

- 「回声」3 分钟分片：3 个出口、关系输入输出、手机与手柄走查；
- 文档：宿主接入一页、事件表、示例代码；
- 验收：一个非 VN 的 Web 页面嵌入分片，宿主保存状态，刷新后可恢复。
- 状态：**第一版完成**。官方「旧店来信」3 出口、关系输入输出、移动端与键盘走查、宿主接入文档已落地；手柄硬件真机待补。

## 11. 已落地

### 11.1 F1（2026-11-26）

- `packages/core/src/fragment.ts`：`FragmentManifest` / `FragmentExit` / `FragmentEvent` / `FragmentSnapshot`；`validateFragmentManifest`；`HeadlessFragmentRuntime`。
- `packages/core/src/fragmentPackage.ts`：`axiforge-fragment` JSON 包（`format`/`version`/`manifest`/`story`）的创建、序列化与解析；坏 JSON、错格式、坏契约显式拒绝。
- 已覆盖：Beat 入口解析、line/choice/wait 事件、lineId、按 Beat 或 endingLabel 匹配出口、exit effects 写回快照、没有出口时显式 error、契约校验（重复出口/缺入口/不存在 Beat/缺出口映射）、包往返。
- 判据：`fragment.test.ts` 5 条、`fragmentPackage.test.ts` 2 条。
- 未完成：`.axsp-fragment` zip 与资产打包、运行时资产缺失占位、manifest 编辑器 UI；JSON 分片包导出/导入已在 11.6 落地，静态字节/预算/已知目录缺失体检已在 11.5 落地。

### 11.2 F2 第一切片（2026-11-26）

- `apps/web/src/features/fragment/fragmentHost.ts`：`FragmentHostBridge`，以 `start/advance/choose/snapshot` 暴露同一份无头运行时；事件与快照由宿主读取，不直接操作内部状态。
- `apps/web/src/features/fragment/demoFragment.ts`：「旧店来信」演示分片（2 个出口：读信/不收；exit effects 写 flags 与关系）。
- `apps/web/src/features/fragment/FragmentSandboxPage.tsx`：`stage` / `overlay` / `headless` 三模式沙盒，可重开、走 line/choice、看出口 effects 与 headless 事件流；入口 `/studio/fragment-sandbox`，侧栏「更多 → 分片」。
- 判据：E2E `fragment-sandbox.spec.ts`（stage 读到 read 出口，切 headless 看到 `read_letter` 事件）；截图 `docs/screenshots/v19-fragment-sandbox.png`。
- 当时剩余：`postMessage`/DOM 协议、跨窗口宿主、locale/音量/reduced motion、资产缺失占位、overlay 换皮；其中前两项已在 11.3 落地。

### 11.3 F2 协议与宿主示例（2026-11-27）

- `apps/web/src/features/fragment/protocol.ts`：`FragmentProtocolSession`（分片侧命令分发 + `postMessage`/DOM CustomEvent）与 `FragmentHostClient`（宿主侧命令与事件订阅）；信封带 `channel`/`protocol`/`direction`/`fragmentId`，按源窗口与 origin 过滤，默认同源。
- `FragmentStage.tsx`：stage/overlay 共用舞台；宿主未给回调时只显示内容与“等待宿主推进”，不提供绕过协议的按钮。
- `/fragment-embed`：裸路由，分片自绘 stage/overlay；headless 只显示“分片不绘制画面”。
- `/studio/fragment-host`：真实 iframe 宿主示例，模式和推进全部走 `postMessage`；沙盒页顶部可进入。
- 稳定性：`start()` 幂等；宿主在 iframe `load` 与 `ready` 各发一次，覆盖懒加载竞态；重复 `ready` 不重复入日志。
- 判据：`protocol.test.ts` 3 条；E2E `fragment-host.spec.ts` 在宿主里 stage → headless → stage，再完成读信出口；web 411 passed + 3 skipped；`e2e:desktop` 91 passed + 1 skipped；截图 `v19-fragment-host.png`。
- 当时剩余：checkpoint/`state`、locale/音量/reduced motion、跨 origin 配置、exit effects 改写、资产校验、官方分片；其中 checkpoint/`state` 已在 11.4、静态资产体检已在 11.5 落地。

### 11.4 F2 检查点与宿主恢复（2026-11-27）

- `packages/core/src/fragment.ts`：`FragmentCheckpoint`（版本 1 + 不透明 `RuntimeState`）、`isFragmentCheckpoint` 结构守卫、`HeadlessFragmentRuntime` 构造时恢复与 `checkpoint()`。
- 协议：`state` 事件携带公开 `snapshot` 与不透明 `checkpoint`，在每个暂停点先于 line/choice 发出；exit 前不发。`resume(checkpoint)` 从暂停点重建运行时；已结束/坏检查点回 `error`，不悄悄重开。
- 宿主示例：每次 `state` 写入 localStorage，刷新 `/studio/fragment-host` 后自动 `resume`；出口清除检查点；存储不可用时仍可继续游玩。
- 判据：core 179 passed（新增 checkpoint 往返与坏检查点拒绝、分支覆盖守卫）；web 411 + 3 skipped；`gates` 0；完整 `e2e:desktop` 91 passed + 1 skipped（宿主测试包含刷新恢复）；`build` 成功；截图 `v19-fragment-host.png`。
- 未完成：locale/音量/reduced motion 注入、跨 origin 配置界面、exit effects 拒绝/改写、运行时资产占位与 zip 导出、官方 3 分钟分片。

### 11.5 F2 分片体检（2026-11-27）

- `packages/core/src/fragmentPackage.ts`：`inspectFragmentArtifact(artifact, { knownAssets? })` 返回 UTF-8 包体字节、预算、是否超预算、缺失资产与契约问题；字节数用内置 UTF-8 长度计算，不依赖 DOM/Node 类型。
- 沙盒新增「分片体检」条：包体/预算/声明资产/缺失数/通过或问题数；演示分片补 64 KB 预算。
- 校验口径：`knownAssets` 由调用方给（沙盒用官方 `ASSET_CATALOG`）；未给时不判缺失，避免把自定义资产误判死。运行时缺失占位与 zip 导出仍未做。
- 判据：`fragmentPackage.test.ts` 新增预算/缺失资产/无预算/四字节 UTF-8 判据（core 180）；E2E `fragment-sandbox.spec.ts` 断言「分片体检」与「通过」；`gates` 0；完整 `e2e:desktop` 91 passed + 1 skipped；`build` 成功；截图 `v19-fragment-sandbox.png`。

### 11.6 分片包导出/导入（2026-11-27）

- 沙盒把当前 artifact 提为状态：导出用 `serializeFragmentArtifact` 下载 `${title}.axiforge-fragment.json`；导入用 `parseFragmentArtifact(await file.text())`，成功后重建宿主桥、重跑体检；失败只显示原因，不打断当前分片。
- 导入是数据路径：不执行包内代码，不做网络请求；manifest/Beat 契约必须过校验。
- 判据：E2E 导出下载 → 改标题 → 原文件再导入 → 标题与第一行都更新；`gates` 0；完整 `e2e:desktop` 91 passed + 1 skipped；`build` 成功；截图 `v19-fragment-sandbox.png`。
- 未完成：Tauri WebView 的下载路径未真机走查；zip/资产打包与 manifest 编辑器未做。

### 11.7 F2 环境注入与运行时资产占位（2026-11-27）

- 协议：`start/resume` 可带 `locale`/`volume`/`reducedMotion`/`mode`，`setEnvironment` 运行中更新；分片按 manifest 的 `inputs.locales` 与 `presentation.modes` 校验，坏值回 `error`。
- 分片页：`locale` 落到 `<html lang>`，`reducedMotion` 落到 `data-reduced-motion`；宿主示例提供「减少动效」开关。
- 舞台：`line` 事件新增 `characterId`；官方分片显示晏纱立绘；背景图片加载失败显示「背景缺失」与 asset ref，不出现破图。
- 判据：`protocol.test.ts` 覆盖 start/resume 选项、setEnvironment、坏 mode/locale/volume；E2E 宿主断言 `lang=zh-CN` 与 `data-reduced-motion=true`；沙盒导入缺失背景后断言「背景缺失」。
- 未完成：音量目前只作为宿主环境值传递（分片本身尚未播放音频）；跨 origin 配置、exit effects 改写、手柄硬件待补。

### 11.8 F3 官方分片、宿主文档与设备（2026-11-27）

- 官方分片：`echoFragment.ts` 取代演示页，`fragment:echo/letter`「旧店来信」；3 个出口 `read`/`bell`/`leave`，关系输入输出（closeness/trust），20+ 行分支内容，预算 128 KB / 180 秒；官方立绘与背景来自 `/media`。
- 宿主文档：新增[可嵌入分片与宿主接入](user/publish/fragments.md)，含命令/事件表、最小 `postMessage` 示例、检查点/环境约定与安全边界；已挂进用户文档导航与「分享与发布」。
- 设备：新增 `fragment-devices.spec.ts`：390×844 沙盒无横向溢出并能推进；宿主可用键盘焦点 + Enter 推进。顺带修掉移动端 header 溢出（小屏隐藏全局搜索、账户只留图标）。
- 判据：分片 E2E 4 条（沙盒、宿主、移动、键盘）全绿；完整 `e2e:desktop` 93 passed + 1 skipped；`gates` 0；`build` 成功；截图 `v19-fragment-official.png`、`v19-fragment-mobile.png`、`v19-fragment-host.png`。
- **V19 v1 验收**：非 VN 宿主页嵌入分片、检查点刷新恢复、三种模式不重写内容、官方 3 分钟分支示例与接入文档均已具备。剩余作为后续专项：手柄硬件真机、`.axsp-fragment` zip/资产打包、跨 origin 配置、exit effects 改写、Tauri 下载走查。

## 12. 风险与对策

| 风险 | 对策 |
| --- | --- |
| 变成通用引擎 SDK | v1 只做 Web 协议与三种 presenter；引擎适配后置 |
| 资产体积失控 | manifest 预算 + 导出前体积报告 + 可裁剪资产 |
| 宿主 API 不稳定 | 版本化 manifest；破坏性变更升 major；事件表冻结 |
| 存档冲突 | 默认宿主持有；分片只给快照，不写宿主存储 |
| UI 风格冲突 | `overlay` 允许宿主换皮；`stage` 用官方皮肤，不承诺任意主题 |
| 关系/地图能力缺失 | 能力声明 + 降级策略 + 校验 |

## 13. 研究来源

- [Yarn Spinner](https://yarnspinner.dev/)（headless、presenter、commands、line ID、localisation、明确不用生成式 AI）
- [ink — inkle](https://www.inklestudios.com/ink/)（markup-first、middleware、JSON、Unity/Unreal）
- [articy:draft](https://www.articy.com/en/)（叙事数据库、导出/API、Unity/Unreal 集成）
- [Notes from the Boundaries of Interactive Storytelling — Polaris](https://polarisgamedesign.com/2024/notes-from-the-boundaries-of-interactive-storytelling/)（storylet、dynamic casting、Hades bark 系统）
