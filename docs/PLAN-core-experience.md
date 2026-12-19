# Axiforge 核心体验推进计划（2026-11-25）

> 这份文档是后续执行的入口。上下文丢失、换模型、隔天继续时，**先读这份文档，再动代码**。
> 视觉/音频资产的专项调研与升级方案见 [`PLAN-visual-audio-assets.md`](PLAN-visual-audio-assets.md)。
> 进度只看第 5 节的台账；测试通过、文档写完、门禁变绿都**不算**产品进度。

---

## 0. 三十秒版本

- 产品：桌面叙事创作器（第一形态是视觉小说），核心是 **AXS 文本 → 三视图编排 → 试玩 → `.axsp` 交付**；2D/3D 呈现层方向见 [ADR-033](ADR/033-narrative-presentation-modalities.md)。
- 方向（2026-11-24 定稿）：**Game Maker 式克制**——一门语法、一组可组合模块、不接 AI、不做大而全。详见 [产品方向](PLAN-product-direction.md)。
- 差异化核心：**世界与地图**（世界容器 + 地图视图 + 可玩场景），设计见 [世界与地图](PLAN-world-map.md) 与 [地图系统设计哲学](PLAN-map-system.md)；官方默认世界与长篇示例见 [交汇港计划](PLAN-official-world.md)。
- 当前阶段（2026-11-29）：V1–V14 中除 V12 外全部完成；A1–A4 资产专项完成；V15 RelationNovel 已完成第一版；V16/V17 项目级世界志第一版完成；**V19 可嵌入分片 v1 已完成**；**V20 稿本第一版与长篇迭代已落地**；**V21 世界容器进入 Gate 2 最小切片：数据层、本地世界库、项目绑定、世界库/世界主页、项目卡世界徽标与最小地图编辑已落地**；Gate 0S 已完成 3 轮自我 dogfood；V22 子图导航 + 透镜切换/新建 + 图层可见性 + 读者预览/地点卡 + 已知未知起始切片已落地；2026-12-05 补上迷雾视觉、读者发现状态持久化（世界级读层，不进世界文档）、读者视图防泄漏、透镜键盘导航与手机宽度走查；同日补上世界级地图图、1000 pin 预算（平移/缩放 + 按视口渲染 + 超预算聚合，标记不随缩放放大）与作者侧建图（世界主页新建地图 + 从 pin 开子图）；V22–V23 已入计划。
- 执行顺序（2026-11-29 更新）：**V21 Gate 0S（自我 dogfood）+ Gate 1 数据 → Gate 2 最小切片 → V22 地图工作台 v2 → V12 账户/壳层 → V23 世界发布**；V20 按真实长篇稿本反馈并行迭代；V19 后续专项（手柄硬件、zip/资产打包、跨 origin、exit effects 改写、Tauri 下载）另列；**V18 边玩边改暂缓**（仅原型候选，等用户看过简单效果再定）。
- 每版都必须能演示“用户看到的改善”，否则不算完成。

---

## 1. 核心与非核心（先分清，再动手）

### 1.1 核心功能（Core）

一个创作者从“打开应用”到“别人能玩到我的故事”必须经过的链路：

1. **AXS 语言与写作**：规范 AXS + 写作面（斜杠/素材选择/无 Beat 短篇）；解析、诊断、格式化、补全、语法文档。
2. **工程与文件**：新建、保存、章节/文件组织、导入导出、自动保存。
3. **叙事编排**：剧本 / 剪辑 / 结构三视图，Beat、分支、演出。
4. **角色与素材**：立绘、头像、场景状态、道具图、BGM/音效/语音，以及它们在故事里的绑定。
5. **试玩运行时**：舞台分层、转场、对话框、选项、存档、读档、回顾。
6. **交付**：`.axsp` 导出/导入、官方内容与第一启体验。
7. **关系型叙事（身份核心）**：RelationNovel——关系维度、关系台、关系页；分支是关系的后果。
8. **世界志地图（差异化核心）**：地点/区域/生态/人物行踪；服务需要它的项目，不用地图的项目不受打扰。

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

**方向红线**：工作台不接任何 AI 能力（模型、Key、额度、翻译、润色、MCP）。现有 AI 面由 V14 退役，见 [产品方向 §6](PLAN-product-direction.md)。

---

## 2. 当前状态快照（2026-11-25）

### 2.1 已具备

- 三视图工程编辑、AXS 解析与诊断、试玩、存档/回顾/设置/鉴赏/档案。
- `SuperCard` 统一卡片：封面/行头、标题描述、标签、动作、删除、链接/按钮语义与 hover 动效。
- 创作列表统一仓库布局：官方卡在前，个人卡分页（角色/场景/道具 12 条、剧本/模板 9 条）。
- 官方角色/场景/道具可查看只读、可 Fork；官方剧本可从文档与剧本页打开副本。
- 官方包不再内嵌素材字节，直接引用随应用分发的 `/media/...`，打开副本不依赖本地素材写入。
- 创作侧栏「声音」资源库：官方循环组合/环境/一次性音效与本机音频可试听、上传、删除；道具事件音 v0.1（拾取/使用/查看/放下）已贯通本地/HTTP/后端、详情页试听与 `@item` 运行时触发；资产专项 §5.3。
- 用户文档分五段：开始使用 / 工作台 / 写作 / 分享与发布 / 参考。
- 已关闭的旧体验缺口：纵向角色卡、立绘管理、道具图、舞台分层、阅读交互、VN 效果、教程/剧本卡、AXS 日常写法、音频逐层混音、工程大纲与章节。
- 工作台已去 AI：见 V14 与 ADR-031。

### 2.2 当前明确缺口（2026-11-28，按用户方向）

1. **V15 RelationNovel（已完成）**：维度注册表、关系台/关系图/体检、阅读器关系页、`@relation +=/-=`、官方「回声」示例均落地；已知限度见台账。
2. **V16/V17 世界志**：V16 数据/编辑器已完成；V17 阅读器/AXS/官方「回声港」第一版已落地（地图覆盖层、当前位置/解锁、`@map`）；路线发现待收口；自动保存与更细地图交互仍是后续项。
3. **V19 v1 已完成**：契约、无头运行时、JSON 包导出/导入、三模式沙盒、postMessage/DOM、iframe 宿主、检查点恢复、分片体检、环境注入、运行时资产占位、官方 3 分钟分片、宿主文档、移动端与键盘走查均已落地。后续专项：手柄硬件真机、`.axsp-fragment` zip/资产打包、跨 origin 配置、exit effects 改写、Tauri 下载走查。
4. **V20 稿本（第一版已落地）**：章节树/正文/Beat 映射/引用/批注/快照与 `.axsp` 往返已可用；行内批注锚点、版本 diff、多人协作与真实长篇稿本验证待补。
5. **V12 账户与壳层**：非核心，最后做。
6. **A5/A6/A7 官方包**：A5 等“包粒度/启用方式/是否预装”三题拍板；A6/A7 依赖 A5。
7. **旧版剩余限度**：V13 音频轨裁剪/波形精确编辑；V6 选项目标条件仍靠源码；V11 用户自存片段库；V14 首启可视化引导未做完整。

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
| 稿本 | `packages/core/src/manuscript.ts`、`apps/web/src/features/studio/manuscript/*`、`docs/user/studio/manuscript.md` |
| 世界/地图 | `packages/core/src/{world,map}.ts`、`apps/web/src/features/studio/world/*`、`apps/web/src/features/player/components/PlayerMap*`、`docs/PLAN-world-map.md` |
| 存储 | `packages/editor-core/src/storage/**`、`apps/web/src/shared/storage/**` |
| 用户文档 | `docs/user/**`、`docs/user/_nav.json` |

### 2.4 命令与基线

```bash
pnpm dev            # 桌面应用（默认入口）
pnpm dev:web        # 浏览器宿主：http://localhost:5174
pnpm gates          # typecheck + 单测 + 覆盖率 + lint + 引用/尺寸等门禁
pnpm e2e:desktop    # 桌面态 Playwright（当前 103 passed + 1 skipped）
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

## 4. 版本计划（V1–V23）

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

### V4 · 剧本/教程卡方向评审（P1，已完成）

**目标**：解决“作品卡没有作品感”，但避免拍脑袋。

**2026-11-25 评审结论**：
- 现状：官方剧本卡只有图标/标题/描述/徽标，没有时长、结局数、难度、推荐顺序；四个官方卡在 3 列网格里第二行只剩一张，作品感弱。
- 元数据已补进 `OFFICIAL_STORIES`：教程 5–8 分钟/2 结局/入门；长篇「潮汐档案」25 分钟/3 结局/长篇；三幕示范各约 2–3 分钟/2 结局/短篇；封面暂用对应场景图。
- 静态对照（`docs/screenshots/`）：`v4-option-a.png`（封面卡 + 时长/结局/难度）、`v4-option-b.png`（极简卡 + 官方说明条）、`v4-current.png`（现状）。
- **用户选定 A**（2026-11-25）：官方剧本也是作品，封面直接建立“可玩”的预期。
- 已实现：`OfficialStoryCards` 改为 16:9 封面卡（封面、官方/类型徽标、时长与结局角标），底部显示难度/推荐顺序；官方区用 `CardGrid density="feature"` 独立 2 列网格；个人剧本卡未改。
- 证据：`OfficialStoryCards.test.ts` 2 条（封面/元数据/4 张/open 动作）；截图 `docs/screenshots/v4-official-cards.png`；A/B 对照保留为 `v4-option-a/b.png`、`v4-current.png`。
- **剩余限度**：封面暂用随包场景图，未做专属封面；官方卡超过 4 张时 2 列网格会变长。

### V5 · AXS 写作辅助（P0）

**目标**：不懂编程、不用 AI 也能写出一场戏。

- 诊断从“第几行”升级到“哪一拍 / 哪一句 / 怎么改”，点击定位。
- 指令与角色名补全；常用片段（对白、旁白、选项、立绘、结局）一键插入。
- 编辑器侧栏放可检索的语法速查。
- 验收：新用户不看文档能写出：一拍对白 + 一个选项 + 一个结局。
- 文件：`features/studio/components/ScriptEditor.tsx`、`MiniAxsEditor.tsx`、`packages/axs` 诊断、语法文档。
- 验证：新增解析/补全判据；手动写一段。

### V6 · AXS 日常语法 v1（P0，已完成）

**2026-11-25 完成**：无 Beat 短篇（隐式「开始」）；`/背景 /音乐 /环境 /立绘 /等待 /选项` 解析与补全；素材显示名/中文表情/位置映射；保存时 `formatAxs` 归一为规范 AXS；写作面「素材」选择器（背景/音乐/环境/音效 + 成套场景）与侧栏「进入条件」四格卡片；用户文档 `docs/user/writing/axs-everyday.md`；AXS `everyday.test.ts` 4 条 + 条件回写 3 条；E69/E70/E71（三拍零 `@` 保存并试玩）。

**目标**：让不会写代码的作者也能完成三拍短篇，同时规范 AXS 仍是唯一真相。

- 写作面：斜杠命令、素材选择器、无 Beat 短篇、条件/关系卡片；不输入 `@` 也能写完。
- 输入别名：常用演出短句、可选中文别名；全部格式化为规范 AXS；旧剧本零改动。
- 格式化器：保存/切换源码面时归一；`parse(format(x))` 幂等；goldens 增加日常样本。
- 详见 [AXS 日常语法](PLAN-axs-everyday.md)。
- 验收：非程序员路径零 `@` 完成三拍并通过试玩；现有剧本全量回归；格式化前后解析一致。
- 文件：`packages/axs/**`、`apps/web/src/features/writer/**`、`docs/user/writing/**`、编辑器保存链路。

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
- **组合编排**：支持命名音频组（例如“雨夜氛围 = 雨声 + 远处汽笛 + 低音铺底”），在剪辑台作为**一组音频片段**插入；组内逐层音量可调，整组跟着 Beat 走。
- **逐层混音与波形**：展开组合即可逐层调音量，按作品持久化；层波形按需解码，失败只留占位，不影响播放。
- **AXS**：保留 `@bgm` / `@se` / `@voice`，补组合引用与淡入淡出参数；旧语法不破坏。
- **播放器**：BGM 交叉淡入淡出、环境声循环、一次性音效、语音与音量设置接通；切页/暂停/静音行为明确，离线可用。
- **交付**：音频字节进 `.axsp`，或随官方媒体包分发；导入后按接收方 ref 重映射。
- 验收：导入一段 BGM + 一个音效，建一个“雨夜”组，插进某拍；试玩能听到带淡入的组合音频；导出/导入后仍可播放；桌面离线成立。
- 验证：音频资产/组存储判据；AXS 组合指令解析判据；播放器手动走查；`pnpm gates`、相关 E2E、`pnpm build`。

### V11 · 工程与文件管理（P1/P2，已完成）

**目标**：长剧本也能组织，而不是一坨文本。

**2026-11-25 已完成**：桥段搜索（标题/锚点/舞台）、点击跳转、上下移动整拍；移动只换文本块，`->` 目标逐字保留；`[chapter:]` 章节元数据与大纲分组、侧栏章节写回；工程内查找替换；桌面本地库跨工程正文搜索（只读 `axsSource`，不上传）。判据：`outline.test.ts` 4 条、`findReplace.test.ts` 2 条、E72（大纲/替换/保存目标不变）、E73（章节分组）、E74（跨工程正文搜索）；截图 `docs/screenshots/v11-outline-find.png`。**剩余**：用户自存片段库未做；内置片段/成套场景可复用；章节没有独立文档类型。

- 验收：长剧本 3 次操作内定位任一拍；重排不破坏选项目标。

### V12 · 账户、设置与全局壳层（P2，非核心）

**目标**：壳层统一，不抢核心时间。

- 账户页、侧栏、顶栏、空态、错误态统一组件与动效。
- 桌面离线边界继续显式表达；云端入口不演成空态。
- 验收：全站视觉一致；桌面零云端请求。

### V14 · 工作台净化：反 AI 与二三条律（P0，已完成）

**2026-11-25 完成**：移除全部 AI 面（前端草稿/角色建议/传记转 AXS、LLM 徽标与端点配置、`draftDispatch`/`localLlm`/`llmSettings`；后端 `domains/llm` 与 narrative AI 端点；`packages/axs` 提示词与规则草稿；未使用的 PromptExport），`backend/uv.lock` 与 `providers/__init__.py` 按长期约束保持不动。新增 [ADR-031](ADR/031-no-ai-workbench.md) 并取代 ADR-015/020；用户桌面文档删掉本机模型段落。二三律第一批：写作顶栏去掉重复 `+ Beat`（保留片段区入口）、诊断增加确定性小修（`@wait`/转场/特效/无效图层），新工程仍只问标题。判据：E75（两态创建角色页无 AI 徽标/按钮）、`diagnosticFixes.test` 3 条；web 387 passed + 3 skipped；`gates` 0；`e2e:desktop` 84 passed + 1 skipped；`build` 成功。

**目标**：先把“我们不是 AI 工具、也不是大而全引擎”落到代码、界面与文档里。

- 退役全部 AI 面：ScriptEditor AI 草稿、角色/故事页 AI 建议、`LlmStatusBadge`/`LlmEndpointDialog`/`draftDispatch`/`localLlm`/`llmSettings`；后端 `domains/llm` 与 narrative 的三个生成端点。
- ADR-015 / ADR-020 标记 Superseded，写清新结论。
- 写入模块七件套与模块预算（见产品方向 §5），作为后续模块的验收模板。
- 二三条律第一批：新工程三步到可玩、首屏主动作 ≤ 3、诊断带修复动作；验收指标写进[创作者体验](PLAN-creator-experience.md) §7。
- 不做：任何新创作功能；不引入替代模型。
- 验收：全仓无 LLM 调用面；界面无 AI 入口；首启步骤与主动作达标记；`pnpm gates` / `e2e:desktop` / `build` 绿。

### V15 · RelationNovel v1：关系台与关系页（P0，身份核心）

**目标**：把“关系是叙事第一结构”做成可写、可看、可判定的模块。

- `relations.json` 维度注册表（默认亲近/信任，张力可选），角色 ref 规范化；矩阵 + 关系图 + 检查器 + 体检。
- 阅读器「关系」页：定性状态、最近变化、单侧可见；条件与结局接入。
- `@relation` 增量（`+=/-=`）与未注册维度 warning；`.axsp` 打包/导入。
- 官方「回声」示例：2 维、3 个关键选择、2 个结局。
- 详见 [关系型叙事](PLAN-relation-novel.md)。
- 验收：不显示数字也能复述状态；关系页/阈值分支 E2E；`.axsp` 往返不丢。
- **进度（2026-11-25）**：R1/R2/R3 已完成；官方教程双结局与 E2E 阈值分支均通过；见台账与 `PLAN-relation-novel.md` §9.1。**下一步：V16 世界志地图。**

### V16 · 世界志地图 v1：数据与编辑器（P0，核心）

**目标**：项目里第一次有“地理”，且不把它做成 GIS。

- `world.json` schema（Page/Region/Place/Route）、SQLite 与云端存储、`.axsp` 打包与导入。
- 工作台「世界」页：Page 树、画布（底图 + 标记 + 路线）、检查器、从场景导入、校验、撤销。
- 详见 [世界志地图](PLAN-world-map.md)。
- 不做：阅读器、AXS 指令、自由旅行（V17）。
- 验收：schema/axsp 往返；ID 唯一与未关场景校验；新增地点并关联场景 ≤ 3 步。
- **进度（2026-11-25）**：V16 已完成；页/地点/路线/区域、从场景导入、解锁条件、存储与 `.axsp`、工作台与体检通过。**下一步：V17 阅读器与 `@map`。** 世界构建与地图的调研/未来方向见 [世界志 §14](PLAN-world-map.md#14-调研与未来方向2026-11-25)。

### V17 · 世界志地图 v2：阅读器、AXS 与官方示例（P0，核心）

**目标**：地图进入故事，而不只是编辑器里的图。

- 舞台状态 `currentPlace` / `unlockedPlaces`；`@map open/close/goto/unlock`。
- 阅读器地图覆盖层：当前地点高亮、锁定态、地点卡（场景/角色/环境声）。
- 官方「回声港」两页地图、6 地点、3 路线；教程接入与截图。
- 详见 [世界志地图](PLAN-world-map.md)。
- 验收：5 分钟短篇可开图、可跳转、可解锁；文本与编辑器结果一致；`.axsp` 往返不丢。
- **进度（2026-11-25）**：V17 已完成第一版，官方教程带两页地图与 `@map goto/unlock`；见 `PLAN-world-map.md` §10.2 与 `v17-world-reader.png`。

### V18 · 边玩边改 v1（暂缓，可选原型）

**状态（2026-11-25）**：暂缓，不进入当前执行顺序。先按现有编辑模式推进旧计划；只保留一个低成本原型（暂停后改当前台词/背景），等用户看过效果再决定是否进入主线。

**目标**：试玩与编辑共用一块舞台，但编辑只发生在暂停时刻。

- 试玩暂停、选中台词/立绘/背景/音频、检查器编辑、应用/丢弃、撤销；从检查点重折叠继续。
- 读者/作者模式、变更托盘、冲突提示；结构编辑不在 Live 里做。
- 先做当前行、当前镜头、当前拍；关系/地图暂停跳转放 L3。
- 详见 [边玩边改](PLAN-live-authoring.md)。
- 验收：5 分钟内完成“试玩→改一句→换背景→继续→保存”，全程不离开舞台；读者模式无编辑手柄。

### V19 · 可嵌入分片 v1：契约与 Web 宿主（P0/P1，交付层）

**状态（2026-11-27）**：**已完成 v1**。F1 契约/无头运行时/JSON 包/沙盒导出导入；F2 presenter、JS API、postMessage/DOM、iframe 宿主、检查点恢复、分片体检、环境注入与运行时资产占位；F3 官方「旧店来信」3 出口分片、宿主接入文档、移动端与键盘走查。剩余专项见台账。

**目标**：同一段叙事可以完整 VN，也可以嵌进别的游戏/应用。

- `FragmentManifest` 契约（入口/出口/输入/输出/能力/资产/存档/预算）；契约校验与导出。
- 三种 presenter：`stage` / `overlay` / `headless`；Web 宿主 JS API、postMessage/DOM 协议、iframe 宿主示例。
- 官方 3 分钟分片示例；宿主接入文档与设备走查。
- 详见 [可嵌入分片](PLAN-embeddable-fragment.md)。
- 验收：非 VN 的 Web 页面嵌入分片，宿主保存/恢复状态；同一内容三种模式不重写。

### V20 · 稿本工作台（P1，第一版已落地）

**状态（2026-11-28）**：进行中。第一版已落地并完成一轮长篇迭代：章节树/子章、正文、Beat 手工映射、引用、按章批注、版本快照、三端存储与 `.axsp` 往返；新增 Markdown/TXT 导入、Markdown 导出、全文检索、同级排序与 1.2 秒防抖自动保存。

**目标**：让作者的长篇小说与演出并排生长。

- 稿本与演出双轨：长文在稿本，演出仍在 AXS；稿本只引用 ID，不复制数值。
- 手工映射到 Beat；不做“一键把正文变剧本”，不做自动生成。
- 第一版验收：创建稿本 → 写章 → 映射 Beat → 加引用/批注 → 存快照 → 保存 → 离开再回读；`.axsp` 往返保留稿本。
- 长篇验收：导入 Markdown 多章长稿 → 检索 → 同级排序 → 自动保存 → 导出 Markdown → 离开再回读；在 1.2 秒防抖窗口内切走视图也不能丢改动（卸载时冲刷）。
- 不做：行内批注锚点、版本 diff、多人协作、小说→AXS 自动转换。

### V21 · 世界容器与迁移（P0，进行中）

**状态（2026-11-30）**：Gate 1 数据层与 Gate 2 最小 UI 已落地；Gate 0S 自我 dogfood 已完成（3 轮 × 10 项，0 P0/0 P1，[记录](GATE0S-SELF-DOGFOOD.md)）。`worldV2.ts` / `worldV2Normalize.ts` / `worldV2Validate.ts` / `worldV2Migrate.ts` / `worldV2Package.ts`：实体/地图/透镜/pin/路线/变体/子图 schema、坏数据归一、结构校验、V16/V17 迁移（保留旧 id）、Markdown 导出、`axiforge-world` JSON 包；editor-core `worldMigration.ts` 项目迁移适配器、`WorldLibrary` 本地世界库（Memory/SQLite，HTTP 明示缺席）与世界绑定（`world_bindings`，一项目一世界、世界可多项目）、`worldMigrationStore.ts` 迁移落库/读回校验/回滚、`worldTransfer.ts` 世界包导入/导出与覆盖回滚；web 世界库/世界主页/项目卡世界徽标与最小地图编辑（放点/拖动/连线/秘密/保存）。两个 Gate 0S 低保真原型在 `prototypes/gate0-world/`，可做作者/读者任务；[ADR-032](ADR/032-world-container-binding-visibility.md) 为提案。**未做**：V22 完整地图工作台（透镜/图层/子图/读者状态）、`.axsp` 世界快照、公开端过滤、HTTP 世界 API。

**目标**：把世界从“项目里的一个视图”提升为可独立存在、可复用、可公开的顶层容器。

- 顶层世界库（`/worlds`）；世界主页；无剧本也能建世界。
- 项目 ↔ 世界绑定（live / snapshot）；同一世界可被多个项目复用；剧本只是世界中的事件。
- 现有项目级 `world.json` 迁移为 World 记录：pages → maps、places → entities + pins、routes → 地图 routes；保留 id 映射与回滚。
- `.axsp` 写世界快照，保证离线可读；独立 `.axworld` 后置。
- **开放导出**：世界/地图至少 Markdown + JSON，保证作者能带走；这是世界-first 的信任底线。
- **前置验证门槛（独立开发）**：Gate 0S 自我 dogfood——3 轮结构化自测 + 10 个真实任务，连续 2 轮无 P0；外部访谈/冷读可选，不阻塞；公开 beta 才是市场证据。
- 不做新地图绘制能力，不改 AXS/剪辑/试玩；验收：建世界 → 两个项目绑定 → 改地图两端可见 → 导出/导入不丢。
- 详见 [世界与地图](PLAN-world-map.md) §15、§16。

### V22 · 地图工作台 v2（P0）

**目标**：把地图做成世界的核心视图与叙事界面，而不是项目里的一张底图。

- 地图类型：世界 / 区域 / 城市 / 室内 / 路线 / 势力 / 时代 / 角色手绘。
- 图层、图例、pin 类型、Zone、子地图、地图图；同一实体多图投影。
- 读者地图：已知/未知、迷雾、地点卡、时代/势力/角色视角；与 `@map` 状态打通。
- pin 连接实体/角色/道具/势力/事件/音频/场景/子地图；不复制实体。
- 不做 GIS、地形笔刷、程序化生成、实时天气/旅行模拟。
- 验收：世界图 → 城市图 → 室内图；至少 3 种地图类型与 5 个图层预设；读者状态可回放。
- 交互与视觉规范见 [地图系统设计哲学](PLAN-map-system.md)：Scale/Lens/Variant/Nesting、内隐式创建、三工具、作者/读者切换；顶层缺口与 Gate 0S/1 见同文 §14。

### V23 · 世界发布与传播（P1，依赖 V12）

**目标**：让世界本身成为可传播的作品，而不只是剧本的附属设定。

- 公开世界页：地图 + 词条 + 时间线 + 故事目录；秘密 pin/迷雾按读者状态隐藏。
- 地图分享/嵌入、世界卡、公开阅读；世界可以独立于剧本被关注。
- 依赖 V12 的身份与权限；匿名只读可先降级实现。
- 验收：非作者打开世界链接，30 秒内能看懂“这是哪、谁在这里、从哪开始读”。
- 不做实时协作与完整百科模板市场；先把只读传播做扎实。

---

## 5. 进度台账（每版结束必须更新）

> 状态只允许：`未开始` / `进行中` / `已完成` / `阻塞`。
> “已完成”必须同时有验收证据；“阻塞”必须写清等谁/等什么。

| 版本 | 状态 | 日期 | 关键文件 | 验收证据 | 剩余限度 |
| --- | --- | --- | --- | --- | --- |
| V1 角色纵向立绘卡 | 已完成 | 2026-11-23 | `CharacterCard.tsx`、`CharacterAvatar.tsx`、`SuperCard.tsx`、`Card.tsx`、`MyCharactersPage.tsx`、`DiscoverCharactersTab.tsx` | 浏览器 1440 宽度走查纵向比例；`CharacterCard.test.ts` 3 条；`pnpm gates` 0；`pnpm e2e:desktop` 81 passed + 1 skipped；`pnpm build` 成功 | 上传真实立绘后的视觉走查受浏览器内存宿主限制，已用组件判据钉住 `/media/...` neutral 渲染 |
| V2 立绘管理修复 | 已完成 | 2026-11-23 | `CharacterDetailPage.tsx`、`CharacterSpriteGallery.tsx`、`Shell.tsx`、`CharacterSpriteGallery.test.ts` | 浏览器 1440 宽度走查真实 8 张立绘：默认立绘主视觉 + 3/4 列差分；操作栏常驻；`pnpm gates` 0；`pnpm e2e:desktop` 81 passed + 1 skipped；`pnpm build` 成功 | 移动端宽度未逐档手动走查 |
| V3 道具图片 | 已完成 | 2026-11-23 | `apps/web/public/media/items/*.png`、`content/starter-catalog/manifest.json`、`ItemCard.tsx`、`ItemDetailPage.tsx`、`DiscoverItemsTab.tsx` | 浏览器 1440 走查三张道具卡与详情；`starterCatalog.test.ts` 断言目录道具都有 `/media/items/` 图；`pnpm gates` 0；`pnpm e2e:desktop` 81 passed + 1 skipped；`pnpm build` 成功 | 道具图是单状态插画，没有多状态/损坏版变体 |
| V4 剧本/教程卡评审 | 已完成 | 2026-11-25 | `shared/storage/officialStories.ts`、`OfficialStoryCards.tsx`、`ProjectLibraryGrid.tsx`、`OfficialStoryCards.test.ts` | 用户选 A；官方剧本改 16:9 封面卡 + 时长/结局/难度/推荐顺序；官方区独立 2 列；`OfficialStoryCards.test` 2 条；`pnpm gates` 0；`e2e:desktop` 83+1；`build` 成功；截图 `v4-official-cards.png` | 封面暂用随包场景图；官方卡超过 4 张时 2 列会变长；个人卡未改 |
| V5 AXS 写作辅助 | 已完成 | 2026-11-23 | `writer/components/WriterPanel.tsx`、`AxsCodeEditor.tsx`、`writer/lib/axsGuidance.ts` | 浏览器实际工程走查：片段插入、诊断可点击、选项指向已有 Beat；`axsGuidance.test.ts` 3 条；`pnpm gates` 0；`pnpm e2e:desktop` 81 passed + 1 skipped（首轮 E50 在途请求抖动，单测与复跑均绿）；`pnpm build` 成功 | 未做自动修复；补全是 token 级，不含语义参数补全 |
| V6 AXS 日常语法 v1（P0） | 已完成 | 2026-11-25 | `packages/axs/src/everyday.ts`、`format.ts`、`apps/web/src/shared/lib/everydayAxs.ts`、`writer/lib/slashCompletions.ts`、`writer/lib/beatConditions.ts`、`WriterAssetPicker.tsx`、`WriterConditionCard.tsx`、`WriterPanel.tsx`、`AxsCodeEditor.tsx`、`useProjectEditor.ts` | 无 Beat 隐式开头；6 个斜杠命令；素材名/中文表情/位置解析；保存归一；写作面素材选择器 + 两套成套场景；Beat 进入条件四格卡片；`everyday.test.ts` 4 条、`beatConditions.test.ts` 3 条、E69/E70/E71（三拍零 `@` 保存并试玩）；`gates` 0；`e2e:desktop` 87 passed + 1 skipped；`build` 成功；截图 `v6-slash-menu.png`、`v6-writer-assets.png`、`v6-condition-card.png`、`v6-everyday-saved.png` | 选项目标条件仍靠源码；斜杠未覆盖效果/条件；无宏/模板语言；「素材」只服务写作面 |
| V7 剪辑体验 | 已完成 | 2026-11-23 | `cut/CutInsertBar.tsx`、`cut/hooks/useCutClipActions.ts`、`CutStudioView.tsx`、`TransportBar.tsx`、`KeyboardShortcutsModal.tsx`、`TimelineShell.tsx` | 浏览器实际工程走查：插入栏可见、插入旁白后自动选中并进检查器；`pnpm gates` 0；`pnpm e2e:desktop` 81 passed + 1 skipped；`pnpm build` 成功 | 快速插入立绘默认用第一位角色；尚无跨轨拖拽与撤销/重做 |
| V8 舞台分层与转场 | 已完成 | 2026-11-23 | `player/components/StageView.tsx`、`FxLayer.tsx`、`PlayerPage.tsx`、`index.css` | 真实教程播放器走查旁白/立绘对话；`StageView.test.ts` 钉住分层与安全区；`pnpm gates` 0；`pnpm e2e:desktop` 81 passed + 1 skipped（修掉旁白层拦截 HUD 的回归）；`pnpm build` 成功；截图在 `docs/screenshots/` | `@bg` 仍是瞬时切换，没有自动背景交叉淡入；未新增转场语法 |
| V9 对话框与阅读交互 | 已完成 | 2026-11-23 | `player/components/ReaderDialogue.tsx`、`ReaderChoices.tsx`、`PlayerPage.tsx` | 教程真实播放器走查对话框/选项；`ReaderDialogue.test.ts` 2 条；`pnpm gates` 0；`pnpm e2e:desktop` 81 passed + 1 skipped；`pnpm build` 成功；截图 `docs/screenshots/v9-reader-*.png` | 跳过模式遇到选项自动停；没有专属“已读文本回顾”分页 |
| V10 VN 效果包 v1 | 已完成 | 2026-11-23 | `packages/core/src/ir.ts`、`packages/axs/src/instructions.ts`、`backend/app/domains/narrative/ir.py`、`player/components/FxLayer.tsx`、`index.css`、`ScriptEditor.tsx`、教程 AXS | 新增 `iris` 转场、`flash_black`、`letterbox`；教程使用 dissolve/iris/flash/shake/zoom/letterbox；真实播放器走查黑边；`parse.test.ts` 合法值判据；`pnpm gates` 0；`pnpm e2e:desktop` 81 passed + 1 skipped；`pnpm build` 成功；截图 `docs/screenshots/v10-letterbox.png` | letterbox 与普通 FX 共用同一状态槽，不能与雨雪同时存在 |
| V11 工程与文件管理 | 已完成 | 2026-11-25 | `packages/axs/src/parse.ts`、`print.ts`、`writer/lib/outline.ts`、`findReplace.ts`、`writer/components/WriterOutline.tsx`、`WriterFindReplace.tsx`、`WriterChapterField.tsx`、`studio/components/ProjectContentSearch.tsx` | 桥段搜索/跳转/上下移动；移动不改 `->` 目标；`[chapter:]` 分组与写回；工程内查找替换；桌面跨工程正文搜索；`outline.test` 4 条、`findReplace.test` 2 条、E72/E73/E74；`gates` 0；`e2e:desktop` 89 passed + 1 skipped；`build` 成功；截图 `v11-outline-find.png` | 用户自存片段库未做；内置片段/成套场景可复用；章节不是独立文档类型 |
| V12 账户与壳层 | 进行中（账户页与桌面身份已收口；工作室设置与剧本自动保存已做；壳层视觉统一未做） | 2026-12-19 | `apps/web/src/features/profile/pages/ProfilePage.tsx`、`apps/web/src/features/studio/components/StudioSettingsDialog.tsx`、`apps/web/src/shared/lib/studioPreferences.ts`、`e2e/account-local.spec.ts`、`e2e/studio-autosave.spec.ts` | 账户页：会话异步回来后回填昵称/邮箱输入框（原先首帧是空串，看着像没绑邮箱）；桌面态给出**完整本机身份 ID + 复制按钮 + 归属说明**（原先只给后六位，没法备份）；桌面分支补 `Toast`；错误文案区分「这个邮箱没账号」与其它；在线态加「正在读取账户信息…」 | **工作室设置与自动保存**（2026-12-19 16:0x）：侧栏左下角「设置」进 `StudioSettingsDialog`（自动保存开关、间隔 2/5/15/30 秒、进工程默认视图 剪辑/剧本），偏好存本机 `localStorage`（`studioPreferences.ts` 纯数据 + 订阅）；剧本停笔后自动保存，计时从最后一次键入算起，只在剧本视图生效；保存期间用户又敲了字时**不 refreshProject、不清「未保存」**（此前会用库里的旧文本盖掉新字）；自动保存不弹「已保存」toast 但失败必须出声；写作面板在自动保存开着时显示「自动保存」。判据：`studioPreferences.test.ts` 6 条、E2E `e2e/studio-autosave.spec.ts` 2 条（双向：关着不偷偷存、打开后停笔就存；牙各红过一次）。同轮把 `useProjectEditor` 1115→1023（外提 `hooks/useNodeEditing.ts`），行数基线收紧到 1023。壳层全站视觉统一（侧栏/顶栏/空态/错误态动效）未做；在线动作仍全直连协作服务，无本地替身；偏好只在本机，不跨设备；画布与结构视图没有自动保存 |
| V13 音频与音乐资产 / 组合编排 | 已完成 | 2026-11-25 | `shared/storage/audioCatalog.ts`、`customAudio.ts`、`shared/lib/playerSettings.ts`、`studio/cut/outliner/AudioSection.tsx`、`AudioLayerMixer.tsx`、`AudioWaveform.tsx`、`player/hooks/usePlayerAudio.ts`、`player/lib/audioMix.ts`、`packages/editor-core/src/axspRemap.ts` | 4 个多层组（含原创「雨夜·轻钢琴」）+ 黄铜铃；音乐/环境/音效/语音四总线；逐层音量按作品持久化、层波形按需解码；玩家与剪辑试听共用同一套增益；语音让音乐 35%/环境 70%；自定义音频进入 `.axsp` 并重映射；`audioCatalog`/`audioMix`/`layerVolume` 判据；E67 覆盖逐层滑杆持久化；截图 `docs/screenshots/v13-layer-mixer.png`、`a3-audio-mixer.png` | 音频轨裁剪、波形精确编辑未做；「我的音频」不跨设备同步 |
| V14 工作台净化（反 AI / 模块契约） | 已完成 | 2026-11-25 | `apps/web/src/features/studio/components/ScriptEditor.tsx`、`CreateCharacterPage.tsx`、`StoryEditPage.tsx`、`backend/app/main.py`、`backend/app/domains/narrative/router.py`、`packages/axs/src/index.ts`、`docs/ADR/031-no-ai-workbench.md` | AI 面全部退役；ADR-031 取代 ADR-015/020；写作顶栏去掉重复 `+ Beat`；诊断小修 4 类；`diagnosticFixes.test` 3 条、E75；web 387 passed + 3 skipped；`gates` 0；`e2e:desktop` 84 passed + 1 skipped；`build` 成功 | 首启三步的可视化引导未做完整；二三律仍需逐版审查 |
| V15 RelationNovel v1（关系台 + 关系页） | 已完成 | 2026-11-25 | `packages/core/src/relationMeta.ts`、`engineRelations.ts`、`packages/editor-core/src/storage/{records,types,memoryNarrative,contractRelations}.ts`、`sqlite/sqliteProject.ts`、`axspRemap.ts`、`apps/web/src/features/studio/relation/*`、`features/player/components/PlayerRelationPanel.tsx`、`packages/axs/src/{parse,print}.ts` | 关系文档三端往返与 `.axsp` 往返；关系台矩阵/可拖拽图/检查器/体检；维度范围与定性带编辑；阅读器关系页与最近变化；`@relation +=/-=`、初值注入、越界截断；写作面未注册维度 warning；官方教程关系阈值 + 事实双结局；`relationMeta.test` 7 条、`relationDraft/Health.test` 9 条、`relationSourceDiagnostics.test` 2 条、`contractRelations` 2 条、`seedPlayable` 官方教程双路径、E2E `relations.spec.ts`；结束拍不再自动接下一拍（`parse.test.ts`）；web 401 passed + 3 skipped、backend 213 passed、`gates` 0、`e2e:desktop` 87 passed + 1 skipped、`build` 成功；截图 `v15-relations.png`、`v15-reader-relations.png` | 最近变化不带 Beat 名称；关系图布局不持久化；截断只在关系页提示，不弹播放 toast |
| V16 世界志地图 v1（数据 + 编辑器） | 已完成 | 2026-11-25 | `packages/core/src/world.ts`、`packages/editor-core/src/storage/{records,types,memoryDocuments,contractWorld}.ts`、`sqlite/sqliteProject.ts`、`axsp.ts`、`axspRemap.ts`、`apps/web/src/shared/storage/axspImport.ts`、`apps/web/src/features/studio/world/*` | 世界志三端往返与 `.axsp`；页树/底图/地点拖动/路线/区域/检查器/体检/撤销；从场景新建地点与单条解锁条件；`world.test.ts` 6 条、`worldDraft.test.ts` 5 条、`contractWorld` 2 条、`axsp`/`remap` 世界志往返、E2E `world.spec.ts`；`gates` 0；截图 `v16-world-editor.png` | 自动保存未接；图片/音频 ref 仍手动输入；V17 阅读器与 `@map` 进行中 |
| V17 世界志地图 v2（阅读器 + AXS + 官方示例） | 已完成 | 2026-11-25 | `packages/core/src/{map,ir,engine,compiler}.ts`、`packages/axs/src/{instructions,print}.ts`、`backend/app/domains/narrative/{ir,compiler}.py`、`apps/web/src/features/player/components/{PlayerMapPanel,PlayerMapOverlay,PlayerMapLayer}.tsx`、`seedTutorial.test.ts`、`public/media/maps/*` | `@map open/close/goto/unlock`；世界志随 StoryPackage 下发；阅读器地图覆盖层（当前位置/未发现/地点卡）；官方教程两页 6 地点 3 路线；`map.test`、编译/引擎/教程、E2E `world-map.spec.ts`；截图 `v17-world-reader.png` | 路线发现全已知；路线标签/分钟未在阅读器显示；地点试听未套总线混音 |
| V18 边玩边改 v1（暂停编辑 + 舞台） | 阻塞 | 2026-11-25 | | 等用户看过简单原型再决定是否进入主线 | 仅保留原型候选，不排期 |
| V19 可嵌入分片 v1 | 已完成 | 2026-11-27 | `packages/core/src/{fragment,fragmentPackage}.ts`、`apps/web/src/features/fragment/{echoFragment,protocol,fragmentHostClient,FragmentStage,FragmentSandboxPage,FragmentHostPage,FragmentEmbedPage}.ts(x)`、`e2e/{fragment-sandbox,fragment-host,fragment-devices}.spec.ts`、`docs/user/publish/fragments.md` | 契约/无头运行时/检查点恢复；JSON 包导出导入；postMessage/DOM 协议（源窗口+origin、幂等、state/environment）；三模式沙盒与 iframe 宿主；分片体检；官方「旧店来信」3 出口/关系 IO/立绘；宿主接入文档；移动端无横向溢出 + 键盘焦点推进；core 180、web 411 + 3 skipped、`gates` 0、`e2e:desktop` 93 passed + 1 skipped、`build` 成功；截图 `v19-fragment-sandbox.png`、`v19-fragment-official.png`、`v19-fragment-mobile.png`、`v19-fragment-host.png` | 后续专项：手柄硬件真机、`.axsp-fragment` zip/资产打包、跨 origin 配置、exit effects 改写、Tauri 下载走查 |
| V20 稿本工作台 | 进行中（第一版 + 长篇迭代） | 2026-11-28 | `packages/core/src/manuscript.ts`、`packages/editor-core/src/storage/{contractManuscript,memoryDocuments,memory,sqlite/sqliteProject,sqlite/backend,axsp,axspRemap}.ts`、`apps/web/src/features/studio/manuscript/*`、`apps/web/src/shared/storage/{httpStorageProvider,httpProjectPlayMeta,index,axspImport}.ts`、`e2e/manuscript.spec.ts`、`docs/user/studio/manuscript.md` | 章节树/子章、正文、Beat 映射、引用、按章批注、版本快照；Memory/SQLite 契约与 `.axsp` 往返；导入重映射；Markdown/TXT 导入、Markdown 导出、全文检索、同级排序、1.2 秒防抖自动保存；E2E 建稿本→引用/批注/快照→保存→回读→导入长稿/检索/排序/自动保存/导出→防抖窗口内切视图仍回读；core 184、editor-core 216、web 420 + 3 skipped、`gates` 0、`e2e:desktop` 94 passed + 1 skipped、`build` 成功；截图 `v20-manuscript.png`、`v20-manuscript-long.png` | 行内批注锚点、版本 diff、多人协作、真实作者长篇验证、小说→AXS 模板未做；稿本只引用 ID，不复制数值 |
| V21 世界容器与迁移 | 进行中（Gate 2 最小切片） | 2026-11-29 | `packages/core/src/{worldV2,worldV2Normalize,worldV2Validate,worldV2Migrate,worldV2Package}.ts`、`worldV2*.test.ts`、`packages/editor-core/src/{worldMigration,worldMigrationStore,worldTransfer}.ts`、`storage/{worldLibrary,memoryWorlds,contractWorldLibrary}.ts`、`storage/sqlite/{sqliteWorlds,backend}.ts`、`storage/sqlite/sqliteProject.ts`、`apps/web/src/features/studio/pages/{WorldListPage,WorldDetailPage,WorldMapEditorPage}.tsx`、`apps/web/src/features/studio/worldLibrary/*`（含地图设置/底图上传）、`apps/web/src/shared/hooks/useWorlds.ts`、`storage/worldFiles.ts`、组件与测试 | World/Entity/Map/Lens/Pin/Route/Story schema；坏数据归一；父级/变体/透镜/pin/路线校验；V16/V17 迁移保留旧 id 与跨图路线；Markdown 导出；`axiforge-world` JSON 包；项目迁移适配器；本地世界库（Memory/SQLite，HTTP 明示缺席）；项目↔世界绑定契约与删除清理；迁移可同时绑定、失败回滚；世界包导入/导出与覆盖回滚；世界库/世界主页/绑定 UI/项目卡世界徽标；官方世界只读/Fork/seed；70 Beat / 7 章官方长篇「潮汐档案」；最小地图编辑（放点/拖动/连线/秘密/底图/保存）；Gate 0S 作者/读者原型与自动走查；[ADR-032](ADR/032-world-container-binding-visibility.md) 为提案；core 196、editor-core 241、web 446 + 4 skipped、E2E 97 + 1 skipped、`gates` 0、`build` 成功 | V22 完整地图工作台（透镜/图层/子图/读者状态）、`.axsp` 世界快照、HTTP 世界 API、正式 Gate 0S 记录未做；ADR-032 待复核 |
| V22 地图工作台 v2 | 进行中（子图 + 透镜/图层 + 读者预览 + 迷雾/读者发现状态 + 地图图 + 千点预算 + 作者建图） | 2026-12-05 | `apps/web/src/features/studio/pages/WorldMapEditorPage.tsx`、`apps/web/src/features/studio/components/WorldSections.tsx`、`worldLibrary/{WorldMapCanvas,WorldPlaceInspector,WorldMapBreadcrumb,WorldMapLensBar,WorldMapLensControls,WorldMapReaderPreview,WorldMapReaderPlaceCard,WorldMapOfficialView,WorldMapFog,WorldMapToolRail,WorldMapGraphView,WorldMapPinButton,WorldMapZoomControls,worldMapDraft,worldMapGraph,worldMapViewport,worldReaderDiscovery}.ts(x)`、`packages/core/src/worldReaderState.ts`、`packages/editor-core/src/storage/{worldLibrary,memoryWorlds,contractWorldLibrary}.ts`、`storage/sqlite/{sqliteWorlds,backend}.ts`、`apps/web/src/shared/hooks/useWorlds.ts`、`packages/ui/src/components/Badge.tsx`、`e2e/world-library.spec.ts` | 放地点/拖动/连线/秘密可见性/底图导入与地图设置/显式保存/⌘S/离开确认；`mapTrail` 父链面包屑；官方只读 pin 下钻，可编辑地图检查器进入子地图；透镜切换/新建，自动带独立图层；图层行可勾选/取消，画布按透镜与可见图层过滤 pin；读者预览隐藏工具栏/检查器/非 reader pin，保留透镜切换，并可沿子图 pin 下钻；读者地点卡显示类型/名称/摘要与子图入口；读者可从起点预览：起点显示「从这里开始」，点击起点沿路线揭示相邻地点；新增透镜 id 撞车自动加后缀；**2026-12-05 追加**：读者视图两处防泄漏（未知 pin 完全不渲染，不再在真实坐标画「?」；只画 reader 路线，揭示只沿两端都在当前透镜读者视野内的路线）、迷雾视觉（SVG mask 开孔 + 走廊 + 点阵纹理）、读者发现状态作为世界级读层持久化（core 类型 + Memory/SQLite + 契约判据，独立 `world_reader_states` 表，不进世界文档，导出/公开不带读者进度，官方世界可写，删世界连带清）、透镜 tab 键盘导航（roving tabindex + ←/→/Home/End）、换透镜/图层后选中 pin 只有仍可见才保留（`pinStaysVisible`）、共享 `Badge` 补 `shrink-0 whitespace-nowrap`、官方只读地图页抽成 `WorldMapOfficialView`（编辑器页 399→357 行）；**2026-12-19 追加**：作者端 `⌘K` 世界内搜索（地点/词条/地图/透镜，跨图命中带 `?pin=` 跳过去并选中；搜索框用 portal 挂 body，否则被画布浮层吃掉点击）、地点检查器新增「正文」输入（`entity.body` 此前没有写入入口）；**同轮补齐**（2026-12-19 15:4x）：地图编辑页可见性过滤（全部/读者可见/秘密，只动画布不改数据）+ 视口定位（`focusPoint` + `useFocusPin`，命中把地点挪到视口中心，固定最小 1.5×）；画布的定位 effect 与空态文案外提（`useFocusPin.ts` / `MapEmptyHint.tsx`）以守住 400 行棘轮。判据：视口 `focusPoint` 2 条、E2E `world-search.spec.ts` 3 条（定位后视口真的动到 150%、过滤双向可筛；牙各红过一次）。判据：`worldReaderState.test.ts` 5 条、`worldReaderDiscovery.test.ts` 4 条、`worldMapDraft.test.ts` 12 条、`worldMapGraph.test.ts` 5 条、`worldMapViewport.test.ts` 8 条、世界库契约新增读者发现状态 1 条；E2E 世界图→旧城区→店内、势力/地理切换、新建势力透镜、隐藏/恢复图层、Fork 后隐藏底图、读者预览隐藏秘密地点、地点卡→子图→返回编辑、从起点揭示相邻地点、退出重进保留已发现、子图按起点播种、恢复全部已知、透镜键盘导航、手机 390×844 读者预览不横向溢出、地图图点节点进图、千点预算（1000 pin 不堆满 DOM / 聚合点可点开放大 / 适配画布）；截图 `v22-submap-{world,city,interior,editable}.png`、`v22-lens-{faction,physical,add-menu,authored}.png`、`v22-layer-{toggle,hidden}.png`、`v22-reader-preview.png`、`v22-reader-place-card.png`、`v22-reader-{unknown,known}.png`；core 203、axs 182、editor-core 243、web 474 + 4 skipped、admin 39、`gates` 0、`e2e:desktop` 103 passed + 1 skipped | 公开端过滤**（2026-12-19：`toPublicWorld` + 世界主页「导出公开版」已做，见 V23 行）**、HTTP 世界 API 未做；`.axsp` 世界快照**已做**（2026-12-06/12-11：JSON + 底图/图层图/pin 图标字节一起进包，界面导出路径由 `e2e/world-snapshot.spec.ts` 钉住）；迷雾半径固定（44–120px）不做逐 pin 半径；读者发现状态只按地图分桶、不随世界包迁移；**读者进度已接进播放器运行时（2026-12-12：`@map goto/unlock` 按 pin id / 标签 / 实体 id / 名字命中，揭示目标与读者视野内相邻地点，写入世界读层；规则下沉到 core，读者预览与播放器共用一份）**；**阅读器世界地图面板已接 V2（2026-12-13：`@map open` 打开新面板，按已知集渲染点与线，未发现与秘密点不渲染，`@map open <地图id或标题>` 可指定图；2026-12-14 补界面闭环 `e2e/player-world-map.spec.ts`，同轮修掉开场/续玩第一拍 `@map` 被静默跳过、以及地点按钮显示 `ent:…` 内部 id；`M` 快捷键判据从 `pkg.world` 放开到 `pkg`，V2 工程也能开图**）**；聚合只在超预算时出现、聚合态下不画路线、聚合网格固定 16×10；E2E 用 Memory provider，重载不保留（持久化由 SQLite 实现与契约覆盖） |
| V23 世界发布与传播 | 进行中（公开视图 + 公开导出 + 本地公开世界页；托管公开页未做） | 2026-12-19 | `packages/core/src/worldV2Public.ts`、`packages/editor-core/src/worldTransfer.ts`、`packages/editor-core/src/worldArchive.ts`、`packages/editor-core/src/worldAssets.ts`、`apps/web/src/shared/hooks/useWorlds.ts`、`apps/web/src/features/studio/lib/exportWorldFile.ts`、`apps/web/src/features/studio/pages/WorldDetailPage.tsx`、`apps/web/src/features/worldPublic/*`、`apps/web/src/app/App.tsx`、`apps/web/src/shared/lib/routes.ts`、`e2e/world-public-export.spec.ts`、`e2e/public-world-page.spec.ts` | `toPublicWorld`：只留 reader 的 pin/route、删只挂秘密 pin 的实体并清 `refs.regions`、`access` 记 `public`；世界主页「导出公开版」走 `publicOnly`，完整导出不受影响；导出结果带回 `stripped` 计数，页面提示「已隐藏 N 个非公开地点、M 条路线、K 个实体」。判据：`worldV2Public.test.ts` 3 条（剥秘密/过校验/干净世界不动）、`worldTransfer.test.ts` 公开导出 1 条（含 stripped）、E2E `world-public-export.spec.ts` 1 条闭环（公开版 1 个 pin、完整版 2 个、另一 storage 导入后只有公开内容、提示可见）。**公开世界页（本地读者页）**：`/worlds/:id` 不挂工作室壳层，只渲染公开视图（私有世界整页不展示内容）；地图复用读者视图 + 读层探索/揭示，切换地图写 `?map=`；词条按类型分组 + 故事目录（词条可按名字/摘要/正文/标签搜索，正文可展开读）；世界主页「公开页」入口；判据 `publicWorldModel.test.ts` 4 条、E2E `public-world-page.spec.ts` 2 条（含牙：剥秘密与私有门禁各红过一次）。**`.axworld` 独立世界包（zip：世界文档 + 底图/图层图/图标字节）**：`worldAssetRefs`/`remapWorldAssetRefs`、`packAxworld`/`unpackWorldArchive`（兼容旧 `.axworld.json`）、`importWorldArchive`（素材先落库再改写引用，返回 restoredAssets/missingAssets）；导出/导入链路改走 zip，页面提示缺图数量。判据：`worldAssets.test.ts` 3 条、`worldArchive.test.ts` 6 条、`worldTransfer.test.ts` 新增 4 条；E2E `world-library.spec.ts` 导出包断言底图 ref 的字节在包内（去掉素材收集时红在 `Received array: []`）；`world-public-export.spec.ts` 新增旧 JSON 包缺图弹提示一条。同轮摘除已退役的 Arborist/M2 接缝（Hertz 0.43.0 / D-238），web 单测 487→477、死面基线 11→10 | 托管公开世界页（匿名访问 / HTTP 世界 API 与发布状态）未做——当前公开页读本地世界库；地图分享/嵌入、世界卡未做；`toPublicWorld` 只剥 pin/route/entity，`entity.summary` 正文里的剧透不处理；旧 `.axworld.json` 文本包缺图会弹一句提示（导入仍成功）；词条只显示 summary 不渲染 body；`.axworld` 未签名/加密 |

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

- `pnpm gates`：0（core 203、axs 182、editor-core 243、web 474 + 4 skipped、admin 39；2026-12-05 实测）
- `pnpm e2e:desktop`：103 passed + 1 skipped（2026-12-05 全量实测）
- Web 单测：474 passed + 4 skipped；后端：213 passed（2026-11-30 读数，本轮未重跑）
- `pnpm build`：成功（2026-12-05）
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
