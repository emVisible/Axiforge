# Axiforge 核心体验推进计划（2026-11-23）

> 这份文档是后续执行的入口。上下文丢失、换模型、隔天继续时，**先读这份文档，再动代码**。
> 视觉/音频资产的专项调研与升级方案见 [`PLAN-visual-audio-assets.md`](PLAN-visual-audio-assets.md)。
> 进度只看第 5 节的台账；测试通过、文档写完、门禁变绿都**不算**产品进度。

---

## 0. 三十秒版本

- 产品：桌面视觉小说创作器，核心是 **AXS 文本 → 三视图编排 → 试玩 → `.axsp` 交付**。
- 当前阶段：能玩、能写、能交付，但**角色卡没有以立绘为主角**、**道具没有图**、**试玩舞台/对话框体验一般**、**AXS 对非程序员还不够友好**。
- 今天按 V1–V12 推进，核心优先，V12 最后做。
- 每版都必须能演示“用户看到的改善”，否则不算完成。

---

## 1. 核心与非核心（先分清，再动手）

### 1.1 核心功能（Core）

一个创作者从“打开应用”到“别人能玩到我的故事”必须经过的链路：

1. **AXS 语言与写作**：解析、诊断、格式化、补全、语法文档。
2. **工程与文件**：新建、保存、章节/文件组织、导入导出、自动保存。
3. **叙事编排**：剧本 / 剪辑 / 结构三视图，Beat、分支、演出。
4. **角色与素材**：立绘、头像、场景状态、道具图、BGM/音效/语音，以及它们在故事里的绑定。
5. **试玩运行时**：舞台分层、转场、对话框、选项、存档、读档、回顾。
6. **交付**：`.axsp` 导出/导入、官方内容与第一启体验。

### 1.2 核心体验（Core UX）

不新增能力，但显著降低核心链路的摩擦：

- 角色卡直接展示立绘、立绘管理不挤压；
- 道具卡有图，不再只是文字；
- 试玩对话框、选项、层叠关系更专业；
- 错误提示说人话、补全不打断思路。

### 1.3 非核心（Supporting）

以下重要，但**不能当作核心推进**：

- 文档排版与文档数量；
- 测试数量、覆盖率、门禁通过；
- Admin / Nexus / 后端迁移脚本 / 旧服务栈；
- 营销站、运营后台、社区外围；
- 与核心链路无关的视觉微调、组件搬家、命名统一。

> 判定“是否核心进度”的问题只有一个：**用户是否能在写作 → 编排 → 试玩这条路上多做一件事，或明显少一次摩擦？**
> “重构了组件”“测试变多了”“文档更全了”都不是核心进度。

---

## 2. 当前状态快照（2026-11-23）

### 2.1 已具备

- 三视图工程编辑、AXS 解析与诊断、试玩、存档/回顾/设置/鉴赏/档案。
- `SuperCard` 统一卡片：封面/行头、标题描述、标签、动作、删除、链接/按钮语义与 hover 动效。
- 创作列表统一仓库布局：官方卡在前，个人卡分页（角色/场景/道具 12 条、剧本/模板 9 条）。
- 官方角色/场景/道具可查看只读、可 Fork；官方剧本可从文档与剧本页打开副本。
- 官方包不再内嵌素材字节，直接引用随应用分发的 `/media/...`，打开副本不依赖本地素材写入。
- 用户文档分五段：开始使用 / 工作台 / 写作 / 分享与发布 / 参考。

### 2.2 当前明确缺口（按用户反馈）

1. 角色卡还是横向小卡，默认立绘没有成为主角；角色卡需要纵向 2:3 立绘卡。
2. 角色详情的立绘管理在窄容器里会被挤压；需要稳定的纵向画廊。
3. 官方道具没有图片；道具卡只有文字和图标。
4. 试玩舞台：

   - 背景与立绘挤在同一层，前景/遮罩/黑边没有独立层；
   - 对话框是底部通栏卡，姓名牌、继续提示、选项、自动/跳过还可以更专业；
   - 常见 VN 效果（淡入淡出、闪白、推拉、擦除等）还不完整。

5. 教程/剧本卡缺乏“作品感”：时长、结局数、推荐顺序、封面等元数据不足。
6. AXS 对非程序员仍偏“语言”：缺少补全、可读诊断、可插入片段。
7. 账户/设置等壳层页面视觉不统一（非核心，最后做）。

### 2.3 关键文件地图

| 域 | 主要文件 |
| --- | --- |
| 卡片原语 | `packages/ui/src/components/SuperCard.tsx`、`Card.tsx`、`DetailPanel.tsx` |
| 角色 | `apps/web/src/features/character/components/CharacterCard.tsx`、`CharacterAvatar.tsx`、`CharacterSpriteGallery.tsx`、`pages/MyCharactersPage.tsx`、`pages/CharacterDetailPage.tsx` |
| 剧本/道具/场景 | `apps/web/src/features/studio/pages/{ProjectListPage,ItemsPage,ItemDetailPage,SceneAssetsPage,SceneAssetDetailPage}.tsx`、`studio/components/{ProjectCard,ItemCard,SceneCard,OfficialStoryCards,ProjectLibraryGrid,TemplateProjectGrid}.tsx` |
| 试玩 | `apps/web/src/features/player/pages/PlayerPage.tsx`、`features/player/components/*`（Backlog/SaveSlot/Settings/FxLayer/StageView 等） |
| 音频 | AXS `@bgm/@se/@voice`、`features/player` 的音频播放、`apps/web/public/media/audio/`（V13 建资产层） |
| 剪辑/结构 | `apps/web/src/features/studio/cut/*`、`apps/web/src/features/studio/flow/*` |
| 官方内容 | `content/starter-catalog/manifest.json`、`content/tutorials/echo-first-relic.axs`、`apps/web/public/seeds/*.axsp`、`apps/web/public/media/**` |
| 存储 | `packages/editor-core/src/storage/**`、`apps/web/src/shared/storage/**` |
| 用户文档 | `docs/user/**`、`docs/user/_nav.json` |

### 2.4 命令与基线

```bash
pnpm dev            # 桌面应用（默认入口）
pnpm dev:web        # 浏览器宿主：http://localhost:5174
pnpm gates          # typecheck + 单测 + 覆盖率 + lint + 引用/尺寸等门禁
pnpm e2e:desktop    # 桌面态 Playwright（当前 81 passed + 1 skipped）
pnpm build          # 构建桌面应用
```

- 浏览器测试宿主用 `?storage=memory`，桌面持久化用 SQLite + `~/Documents/Axiforge/assets/`。
- 新文件上限 400 行；超限先拆分（`check:size` 会拦）。
- 不新增硬编码颜色；用 UI token。
- 不提交 git，除非用户在当次指令里明确要求。

---

## 3. 远程执行协议（低智力模型也照这个做）

### 3.1 每次开始

1. 读本文档第 0–3 节和第 5 节台账。
2. `git status --short`：工作区可能有很多未提交改动，**不要清理、回滚、批量格式化**。
3. 从台账找第一个 `未开始` 的版本；如果有 `进行中`，先接着做它。
4. 只读该版本列出的文件与直接调用方；不要顺手重构无关模块。
5. 写一个 3–5 步的任务清单（TaskCreate 或心里列清），按步执行。

### 3.2 每次结束

1. 跑该版本的验收命令；失败就修，不能把失败写成“已知问题”混过去。
2. UI 版本必须真的打开页面看一遍；不能只看单测。无法打开浏览器时，要在报告里明确说“未做视觉走查”。
3. 跑一次 `pnpm gates`；涉及桌面路径再跑 `pnpm e2e:desktop`，最后 `pnpm build`。
4. 更新第 5 节台账：状态、日期、关键文件、验证读数、剩余限度。
5. 报告固定三段：**做了什么 / 怎么验证 / 还差什么**。

### 3.3 禁止事项

- 不把“多写测试 / 多写文档 / 重构非核心模块”当成本版本的进度。
- 不把只通过门禁、没有用户可见变化的版本标成完成。
- 不跨版本顺手做下一版的功能。
- 不在没有截图/手动走查的情况下声称 UI 已优化。
- 不在未确认的情况下改 AXS 语义、公开 API、存储契约。

---

## 4. 版本计划（V1–V12）

优先级：**P0 今天必做 → P1 今天尽量 → P2 时间允许**。
依赖顺序建议：V1 → V2 → V3 → V5 → V7 → V8 → V9 → V10 → V13 → V6 → V11 → V4 → V12。
（V4 需要用户选方向；V6 先出提案再动解析器。）

### V1 · 角色卡改为纵向立绘卡（P0）

**目标**：角色卡的第一视觉是立绘，不再是头像小方块。

- 新增纵向卡型（建议 2:3 媒体区），默认取 `sprites.neutral`，回退 `imagePath` / 任一分差；完整显示，不裁头。
- 名字、本质、标签、官方/Fork/删除放图下；卡片整体仍可点进详情。
- 仅角色列表/发现角色页使用该卡型；道具/场景/剧本卡不变。
- 文件：`CharacterCard.tsx`、`MyCharactersPage.tsx`、Discover 角色列表、必要时 `SuperCard.tsx` 增加 `mediaAspect` 配置。
- 验收：列表不点开就能辨认角色；立绘完整；窄屏 2 列不挤压；E49/E17 不回归。
- 验证：手动看 1280/1440 宽度；`pnpm gates`；相关 E2E。

### V2 · 角色详情与立绘管理修复（P0）

**目标**：立绘管理不再被列宽挤压，详情页能舒服地看全图。

- 调整 `CharacterDetailPage` 内容列宽与 `CharacterSpriteGallery` 的瀑布流断点；大图查看稳定。
- 「调整头像」仍然显眼；立绘/头像/全图之间的切换不需要来回找。
- 文件：`CharacterDetailPage.tsx`、`CharacterSpriteGallery.tsx`、`SpriteEditor.tsx`。
- 验收：1440 宽度下 2 列，1920 下 3–4 列；图片保持原比例、卡片不被压扁；灯箱可用。
- 验证：手动宽度检查 + `CharacterSpriteGallery.test.ts` + E49。

### V3 · 道具图片体系（P0）

**目标**：道具不再是纯文字卡。

- 为官方三件旧物生成简易透明图（票根、受潮录音带、黄铜铃与钥匙），落到 `apps/web/public/media/items/`。
- `manifest.json` / 官方场景/seed 包改用 `/media/items/...` 直链；道具卡有图用图，无图保留图标底座。
- 道具详情展示大图；Fork/导入保持可用。
- 验收：官方道具卡全部有图；离线可见；包内不新增素材字节。
- 验证：官方道具页截图；`seedPlayable`/`officialStories` 测试；E2E 道具页。

### V4 · 剧本/教程卡方向评审（P1，先评审后实现）

**目标**：解决“作品卡没有作品感”，但避免拍脑袋。

- 先交付两套静态对照：
  - A：封面 + 标题 + 时长/结局数/难度；
  - B：极简卡 + 官方剧本说明条。
- 为官方剧本补元数据字段（预计时长、结局数、标签、推荐顺序）。
- 用户选定后才进入实现；未选定不写最终卡。
- 验收：用户给出 A/B 选择；元数据进入 manifest；不改个人剧本卡。

### V5 · AXS 写作辅助（P0）

**目标**：不懂编程、不用 AI 也能写出一场戏。

- 诊断从“第几行”升级到“哪一拍 / 哪一句 / 怎么改”，点击定位。
- 指令与角色名补全；常用片段（对白、旁白、选项、立绘、结局）一键插入。
- 编辑器侧栏放可检索的语法速查。
- 验收：新用户不看文档能写出：一拍对白 + 一个选项 + 一个结局。
- 文件：`features/studio/components/ScriptEditor.tsx`、`MiniAxsEditor.tsx`、`packages/axs` 诊断、语法文档。
- 验证：新增解析/补全判据；手动写一段。

### V6 · AXS 语法现代化（P1）

**目标**：让 AXS 更像“现代语言”，但旧剧本零破坏。

- 先写一页提案：默认写法最少标点、错误可解释、格式化幂等、语法版本标记。
- 第一批实现：保存时格式化、可选宽松写法映射到标准 AXS。
- 不改已有语义；所有新写法格式化回标准形式。
- 验收：现有剧本原样通过；格式化前后解析结果一致；文档同步。
- 文件：`packages/axs/**`、`docs/user/writing/**`、编辑器保存链路。

### V7 · 剪辑体验（P0）

**目标**：把“能编”变成“编得顺手”。

- Beat 卡片直接加对白/旁白/选项/立绘；拖拽排序；从某一拍直接试玩。
- 三视图选中态同步；未保存保护更明确。
- 验收：常用演出操作 3 次点击内完成；切视图不丢编辑。
- 文件：`features/studio/cut/**`、`hooks/useProjectEditor.ts`、`ScriptEditor.tsx`。

### V8 · 试玩舞台分层与转场（P0）

**目标**：背景、立绘、前景、UI 各归其层，构图稳定。

- 明确四层：背景 / 立绘 / 前景特效 / HUD；统一 z-index 与安全区。
- 窗口缩放不破构图；立绘不与对话框硬碰。
- 第一批转场：淡入淡出、溶解、黑场、简单推拉。
- 文件：`PlayerPage.tsx`、`FxLayer.tsx`、`playerTheme`、舞台样式。
- 验收：教程四状态切换自然；立绘进出不闪；不同窗口比例不压扁。

### V9 · 对话框与阅读交互重做（P0）

**目标**：连续阅读十分钟不累。

- 对话框：姓名牌、正文排版、继续指示、点击/空格推进、打字机速度统一。
- 自动/跳过/回顾/选项/存档从同一套视觉层出发；选项不再挤在对话框外。
- 文件：`PlayerPage.tsx`、`SettingsPanel.tsx`、`SaveSlotPanel.tsx`、`BacklogPanel.tsx`。
- 验收：对白、旁白、选项、自动、跳过、回顾都走通；移动/窄屏可用。

### V10 · Visual Novel 常见效果包 v1（P1）

**目标**：补齐“视觉小说该有的效果”。

- 第一批：淡入淡出、闪白/闪黑、震屏、镜头推近、平移、遮罩擦除、黑边。
- 每个效果有 AXS 指令、剪辑入口、运行时实现、文档和示例。
- 验收：教程/示范作至少使用 4 种效果；参数可在剪辑调。
- 文件：`packages/axs`（若需语法）、`player/FxLayer.tsx`、`studio/cut` 演出面板。

### V13 · 音频与音乐资产 / 组合编排（P1，核心）

**目标**：让声音成为可管理的资产，而不是只能手写 `@bgm` 的字符串。

- **资产池**：BGM / 环境声 / 音效 / 语音统一成音频资产（导入、试听、时长、循环点、音量基线）；官方先补一套“雨夜 / 旧店 / 黄铜铃”基础音。
- **组合编排**：支持命名音频组（例如“雨夜氛围 = 雨声 + 远处汽笛 + 低音铺底”），在剪辑台作为**一组音频片段**插入；组内可调音量/淡入淡出，整组跟着 Beat 走。
- **AXS**：保留 `@bgm` / `@se` / `@voice`，补组合引用与淡入淡出参数；旧语法不破坏。
- **播放器**：BGM 交叉淡入淡出、环境声循环、一次性音效、语音与音量设置接通；切页/暂停/静音行为明确，离线可用。
- **交付**：音频字节进 `.axsp`，或随官方媒体包分发；导入后按接收方 ref 重映射。
- 验收：导入一段 BGM + 一个音效，建一个“雨夜”组，插进某拍；试玩能听到带淡入的组合音频；导出/导入后仍可播放；桌面离线成立。
- 验证：音频资产/组存储判据；AXS 组合指令解析判据；播放器手动走查；`pnpm gates`、相关 E2E、`pnpm build`。

### V11 · 工程与文件管理（P1/P2）

**目标**：长剧本也能组织，而不是一坨文本。

- 章节/文件式大纲：拆分与重排 Beat、跨工程搜索、查找替换。
- 可复用片段/场景模板的小步实现（不引入破坏性语法）。
- 验收：长剧本 3 次操作内定位任一拍；重排不破坏选项目标。

### V12 · 账户、设置与全局壳层（P2，非核心）

**目标**：壳层统一，不抢核心时间。

- 账户页、侧栏、顶栏、空态、错误态统一组件与动效。
- 桌面离线边界继续显式表达；云端入口不演成空态。
- 验收：全站视觉一致；桌面零云端请求。

---

## 5. 进度台账（每版结束必须更新）

> 状态只允许：`未开始` / `进行中` / `已完成` / `阻塞`。
> “已完成”必须同时有验收证据；“阻塞”必须写清等谁/等什么。

| 版本 | 状态 | 日期 | 关键文件 | 验收证据 | 剩余限度 |
| --- | --- | --- | --- | --- | --- |
| V1 角色纵向立绘卡 | 已完成 | 2026-11-23 | `CharacterCard.tsx`、`CharacterAvatar.tsx`、`SuperCard.tsx`、`Card.tsx`、`MyCharactersPage.tsx`、`DiscoverCharactersTab.tsx` | 浏览器 1440 宽度走查纵向比例；`CharacterCard.test.ts` 3 条；`pnpm gates` 0；`pnpm e2e:desktop` 81 passed + 1 skipped；`pnpm build` 成功 | 上传真实立绘后的视觉走查受浏览器内存宿主限制，已用组件判据钉住 `/media/...` neutral 渲染 |
| V2 立绘管理修复 | 已完成 | 2026-11-23 | `CharacterDetailPage.tsx`、`CharacterSpriteGallery.tsx`、`Shell.tsx`、`CharacterSpriteGallery.test.ts` | 浏览器 1440 宽度走查真实 8 张立绘：默认立绘主视觉 + 3/4 列差分；操作栏常驻；`pnpm gates` 0；`pnpm e2e:desktop` 81 passed + 1 skipped；`pnpm build` 成功 | 移动端宽度未逐档手动走查 |
| V3 道具图片 | 已完成 | 2026-11-23 | `apps/web/public/media/items/*.png`、`content/starter-catalog/manifest.json`、`ItemCard.tsx`、`ItemDetailPage.tsx`、`DiscoverItemsTab.tsx` | 浏览器 1440 走查三张道具卡与详情；`starterCatalog.test.ts` 断言目录道具都有 `/media/items/` 图；`pnpm gates` 0；`pnpm e2e:desktop` 81 passed + 1 skipped；`pnpm build` 成功 | 道具图是单状态插画，没有多状态/损坏版变体 |
| V4 剧本/教程卡评审 | 未开始 | | | | |
| V5 AXS 写作辅助 | 已完成 | 2026-11-23 | `writer/components/WriterPanel.tsx`、`AxsCodeEditor.tsx`、`writer/lib/axsGuidance.ts` | 浏览器实际工程走查：片段插入、诊断可点击、选项指向已有 Beat；`axsGuidance.test.ts` 3 条；`pnpm gates` 0；`pnpm e2e:desktop` 81 passed + 1 skipped（首轮 E50 在途请求抖动，单测与复跑均绿）；`pnpm build` 成功 | 未做自动修复；补全是 token 级，不含语义参数补全 |
| V6 AXS 语法现代化 | 未开始 | | | | |
| V7 剪辑体验 | 已完成 | 2026-11-23 | `cut/CutInsertBar.tsx`、`cut/hooks/useCutClipActions.ts`、`CutStudioView.tsx`、`TransportBar.tsx`、`KeyboardShortcutsModal.tsx`、`TimelineShell.tsx` | 浏览器实际工程走查：插入栏可见、插入旁白后自动选中并进检查器；`pnpm gates` 0；`pnpm e2e:desktop` 81 passed + 1 skipped；`pnpm build` 成功 | 快速插入立绘默认用第一位角色；尚无跨轨拖拽与撤销/重做 |
| V8 舞台分层与转场 | 已完成 | 2026-11-23 | `player/components/StageView.tsx`、`FxLayer.tsx`、`PlayerPage.tsx`、`index.css` | 真实教程播放器走查旁白/立绘对话；`StageView.test.ts` 钉住分层与安全区；`pnpm gates` 0；`pnpm e2e:desktop` 81 passed + 1 skipped（修掉旁白层拦截 HUD 的回归）；`pnpm build` 成功；截图在 `docs/screenshots/` | `@bg` 仍是瞬时切换，没有自动背景交叉淡入；未新增转场语法 |
| V9 对话框与阅读交互 | 已完成 | 2026-11-23 | `player/components/ReaderDialogue.tsx`、`ReaderChoices.tsx`、`PlayerPage.tsx` | 教程真实播放器走查对话框/选项；`ReaderDialogue.test.ts` 2 条；`pnpm gates` 0；`pnpm e2e:desktop` 81 passed + 1 skipped；`pnpm build` 成功；截图 `docs/screenshots/v9-reader-*.png` | 跳过模式遇到选项自动停；没有专属“已读文本回顾”分页 |
| V10 VN 效果包 v1 | 已完成 | 2026-11-23 | `packages/core/src/ir.ts`、`packages/axs/src/instructions.ts`、`backend/app/domains/narrative/ir.py`、`player/components/FxLayer.tsx`、`index.css`、`ScriptEditor.tsx`、教程 AXS | 新增 `iris` 转场、`flash_black`、`letterbox`；教程使用 dissolve/iris/flash/shake/zoom/letterbox；真实播放器走查黑边；`parse.test.ts` 合法值判据；`pnpm gates` 0；`pnpm e2e:desktop` 81 passed + 1 skipped；`pnpm build` 成功；截图 `docs/screenshots/v10-letterbox.png` | letterbox 与普通 FX 共用同一状态槽，不能与雨雪同时存在 |
| V11 工程与文件管理 | 未开始 | | | | |
| V12 账户与壳层 | 未开始 | | | | |
| V13 音频与音乐资产 / 组合编排 | 进行中 | 2026-11-24 | `shared/storage/audioCatalog.ts`、`customAudio.ts`、`shared/lib/playerSettings.ts`、`studio/cut/outliner/AudioSection.tsx`、`player/hooks/usePlayerAudio.ts`、`player/lib/audioMix.ts`、`packages/editor-core/src/axspRemap.ts` | 4 个多层组（新增原创「雨夜·轻钢琴」）+ 黄铜铃；音乐/环境/音效/语音四总线，剪辑台混音按作品存、播放器「设置」同源；语音时音乐 35%、环境 70%；官方/「我的音频」试听与插入；BGM 450ms 淡入淡出；自定义音频进入 `.axsp` 并按接收方 ref 重映射；`audioCatalog`/`audioMix`/`axspRemap` 判据；E67 覆盖组合插入与混音持久化；截图 `docs/screenshots/a3-audio-mixer.png` | 创作端逐层滑杆/波形/音频轨裁剪未做；「我的音频」不跨设备同步 |

---

## 6. 验收与验证基线

### 6.1 每版最低门槛

1. `pnpm typecheck`
2. `pnpm lint`
3. 相关单测（新增行为必须有判据）
4. `pnpm gates`
5. UI 版本：手动打开页面检查（桌面或 `?storage=memory` 浏览器宿主）
6. 涉及桌面路径：`pnpm e2e:desktop`
7. 最后：`pnpm build`

### 6.2 当前基线读数（更新后同步修改）

- `pnpm gates`：0
- `pnpm e2e:desktop`：81 passed + 1 skipped
- `pnpm build`：成功
- 文件大小：新文件 ≤ 400 行

### 6.2.1 动效基线（2026-11-24 已落地）

- 页面入场 `pageIn`；Modal 遮罩/面板分离（overlayIn + modalIn）；Toast、菜单、图片查看器各有专属入场。
- 卡片 hover 抬升 + 封面缩放 + 按压回弹；按钮/分段控件/菜单触发器统一焦点环与 active 反馈。
- 全局 `prefers-reduced-motion` 降级：动画/过渡缩短，滚动不注入平滑。
- 新增浮层必须复用上述 keyframes/类，不另造一套。

### 6.3 视觉基线

- 卡片只允许一套原语：`SuperCard`；不要新增第二套卡片。
- 官方内容与个人内容共用卡片，只加官方标识与动作。
- 颜色/字号只走 token；新增动效要有 `hover/focus` 反馈。
- 图片默认 `loading="lazy"`、`decoding="async"`，保持比例。

---

## 7. 已知风险与限制

1. **视觉回归没有像素级判据**：UI 版本必须人眼检查，不能只看 E2E。
2. **旧库迁移**：旧 `.axsp` 导入记录可能带官方目录身份，同步时会释放；SQLite 的真实旧库只做了逻辑兼容，没有专门夹具。
3. **试玩文件很大**：`PlayerPage.tsx` 超过 1300 行，V8/V9 改版时必须先拆层，不要继续堆。
4. **官方包直接引用 `/media`**：依赖应用自带媒体；不要把它们改回内嵌字节。
5. **Web/Desktop 定位**：桌面 = 工作台 + 社区；Web 未来 = 宣传 + 运营。不要把营销功能塞进桌面工作台，也不要在本次计划里启动 Web 站点重构。

---

## 8. 上下文丢失后的恢复步骤

1. 打开本文件，读 0–3 节。
2. `git status --short`，确认未提交改动还在；不要清理。
3. `pnpm gates` 确认基线；失败先记录，不要盲目改。
4. 看第 5 节台账，接第一个 `进行中` / `未开始`。
5. 打开该版本“文件”列出的文件，读直接调用方。
6. 实现、验证、更新台账、按三段式报告。

> 本文件是路线图，不是进度证明。**只有台账里的“已完成 + 验收证据”才算推进。**
