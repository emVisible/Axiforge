# 世界与地图（World & Map）设计 v0.2

> 状态：V16（数据 + 编辑器）与 V17（阅读器/AXS/官方「回声港」）作为**项目级世界志**第一版已完成（2026-11-25）；2026-11-28 方向调整：**世界上升为顶层容器，剧本是世界中的事件，地图是世界最直观的视图**。v2 方向与 V21+ 路线见 §15；V21 Gate 1 的 `worldV2` schema/归一/校验/V16-V17 迁移、`axiforge-world` 包、本地世界库与 Gate 2 最小 UI（世界库/绑定/世界主页/最小地图编辑）已落地，HTTP 世界 API 与 V22 完整地图工作台（透镜/图层/子图/读者状态）未做。
> 关联：[产品方向](PLAN-product-direction.md)、[核心体验路线](PLAN-core-experience.md)、[地图系统哲学与交互](PLAN-map-system.md)、[视觉/音频资产](PLAN-visual-audio-assets.md)。

## 0. 方向调整（2026-11-28）

v0.1 把 `world.json` 放进项目，地图是项目里的一个视图。这与真实创作关系相反：

- **世界是容器**：地理、生态、势力、宗教、价值观、历史、角色、道具、事件都在世界里；
- **剧本是世界中的一段事件**：一个世界可以承载多个剧本、多个时代、多个角色的故事；
- **地图是世界的视图**，不是世界的本体：同一个地点可以在世界图、区域图、城市图、势力图、角色手绘图中出现；
- **地图是核心，但不是唯一入口**：只写 AXS 的作者可以完全不用世界；只建世界的作者也可以不写剧本。

本文件保留 v0.1 的 V16/V17 实现记录；**v2 的层级、数据与路线以 §15 为准**。V16/V17 是过渡形态，后续由 V21 迁移。

## 1. 定位：地图是叙事层，不是流程图

世界志地图要回答三个问题：**故事发生在哪、谁在哪、去那里意味着什么。**

它同时承载：

- **自然地理**：地形、水系、气候、生态群落；
- **人文地理**：城镇、势力、语言、风俗、经济与交通；
- **叙事地理**：地点与场景、角色、事件、音频、解锁条件的关系。

地图不是：

- LetsGal 那种“章节/分支结构图”——那是 AXS 的投影，已有「结构」视图；
- 关卡选择界面——地点不是关卡，进入一个地点是叙事行为；
- GIS 或策略沙盘——不做坐标投影、寻路与模拟。

差异化就在这里：竞品补的是“逻辑可视化”，我们补的是**世界本身**。一个地点的生态与人文标签，会决定它默认的背景、环境声、可出现的角色和可触发的事件。

## 2. 非目标（v1 明确不做）

- 不做 tile / 地形笔刷 / 自动生成地理；
- 不做实时寻路、移动动画、角色在地图上的行走模拟；
- 不做自由旅行与时间/体力系统（v2 再评估）；
- 不做多边形边界编辑（区域先以标签与聚类表达）；
- 不做天气/季节模拟（用标签与预设间接表达）；
- 不做 3D、GIS 坐标、多投影。

## 3. 核心概念

| 概念 | 含义 | 例子 |
| --- | --- | --- |
| Atlas | 一个项目的世界志文档 | `world.json` |
| Page | 一张地图页；可互相嵌套 | 世界图 → 交汇港区域图 → 旧店室内图 |
| Region | 地理/生态/人文分区，可跨页引用 | 潮汐旧城区、内海航道 |
| Place | 可定位的地点，挂场景与角色 | 回声修复店、三号站台 |
| Route | 地点之间的路线，带方式与时长 | 石阶路（步行 8 分钟） |
| Location | 运行时“当前位置”状态 | `place:echo/shop` |

Page 是“地图的层级”，Place 是“叙事的锚点”。一个 Place 必须属于一张 Page，可以属于多个 Region。

## 4. 数据模型 v1（草案）

存储为项目级文档 `world.json`，随 `.axsp` 打包；桌面 SQLite 与云端各有一列 JSON 文档（或独立表），不塞进 `narrative_data`。

```json
{
  "version": 1,
  "pages": [
    {
      "id": "page:echo/city",
      "name": "交汇港",
      "parentPageId": "page:echo/world",
      "image": "bg:echo/map-city",
      "kind": "region",
      "defaultZoom": 1
    }
  ],
  "regions": [
    {
      "id": "region:echo/old-town",
      "pageId": "page:echo/city",
      "name": "潮汐旧城区",
      "summary": "涨潮时会被水没过的石阶与旧仓。",
      "tags": ["terrain:stone", "climate:rainy", "ecology:tidal", "faction:repair-guild"],
      "color": "#6b7f8a"
    }
  ],
  "places": [
    {
      "id": "place:echo/shop",
      "pageId": "page:echo/city",
      "name": "回声修复店",
      "kind": "shop",
      "x": 0.42,
      "y": 0.57,
      "regionIds": ["region:echo/old-town"],
      "summary": "门边挂着黄铜铃的旧物修复店。",
      "sceneRefs": ["scene:echo-shop"],
      "characterRefs": ["character:yansha"],
      "ambience": "audio-amb:rain",
      "bgm": "group:shop-warm",
      "unlockCondition": null,
      "icon": "icon:shop"
    }
  ],
  "routes": [
    {
      "id": "route:echo/shop-platform",
      "from": "place:echo/shop",
      "to": "place:echo/platform",
      "kind": "path",
      "minutes": 8,
      "label": "沿石阶下到站台"
    }
  ]
}
```

约定：

- 坐标是页面内的归一化值 `0..1`，与分辨率无关；缩放/平移只影响视图。
- `sceneRefs` 指向项目场景；`characterRefs` 指向项目角色；音频与背景用 A4 的目录 ID 或本地 ref。
- `unlockCondition` 复用现有条件系统（flag / memory / state / relationship）。
- Page 的 `image` 先走资产目录；官方地图底图入包，自定义底图走项目素材。
- v1 一个项目一份 `world.json`；模块关闭时文档可以不创建。

## 5. 编辑器表面（V16）

工作台新增顶层「世界」页（与 剪辑 / 剧本 / 结构 并列，但只在项目已有地图或用户打开时出现，保持轻）。

- **左栏**：Page 树。支持新建世界图/区域图/室内图；面包屑返回上级。
- **画布**：地图底图 + 标记 + 路线；滚轮缩放、拖拽平移、`F` 适配。
- **加地点**：在画布上点一下即落点，右侧检查器命名；`从场景导入` 可把已有场景变成地点（反向也支持“在地点里新建场景”）。
- **加路线**：选中两个地点 → 「连线」；检查器选交通方式与时长。
- **检查器分组**：基本（名称/类型/图标）、地理（Region、生态/气候标签）、叙事（简介、场景、角色、解锁条件）、声音（环境声/BGM）、位置（x/y、页）。
- **校验**：地点未关场景、重复 ID、路线指向不存在的点、Page 循环嵌套；错误在页头汇总，点击定位。
- **自动保存**：与工程保存同一节奏；撤销/重做进入现有编辑器事务。

不做：图层系统、笔刷、路径曲线编辑（v2 可评估）。

## 6. 阅读器表面（V17）

- HUD 增加「地图」入口；打开为覆盖层，不打断当前台词。
- 当前地点高亮；未解锁地点以雾/问号显示；路线显示方式与时长。
- 点击地点 → 地点卡：简介、所属区域、相关角色、相关场景（只读链接）、环境声试听。
- v1 不允许玩家自由旅行：移动由剧本 `@map goto` 驱动，避免地图变成关卡选择器。
- 关闭地图回到原台词位置；键盘 `M` 开关、`Esc` 关闭；减少动效遵循系统设置。
- 视觉：底图压暗、地点 pin 与标签、路线为低对比线；整体与阅读层同一套色板。

## 7. AXS 语义 v1

```axs
@map open page:echo/city
@map close
@map goto place:echo/platform
@map unlock place:echo/shop
```

| 指令 | 行为 |
| --- | --- |
| `@map open [page]` | 打开地图；可指定页，缺省为当前位置所在页 |
| `@map close` | 关闭地图 |
| `@map goto <place>` | 设置当前位置并解锁；若地点跨页，切到对应 Page |
| `@map unlock <place>` | 只解锁，不移动 |

运行时在舞台状态里保存 `currentPlace` 与 `unlockedPlaces`；地点卡、当前高亮、后续事件都读它。v1 不新增条件类型；需要判断“是否到过某地”时，先写入 flag/memory（`@flag visited_station = true`），后续再评估 `map.visited` 条件。

## 8. 与现有系统的结合

| 系统 | 结合方式 |
| --- | --- |
| 场景 | `sceneRefs` 双向；场景状态可对应地点状态（如雨停/夜雨） |
| 角色 | `characterRefs` 显示“谁在这里”；不复制角色资料 |
| 音频 | 地点可带默认 ambience / BGM，进入地点时由脚本决定是否套用 |
| 资产目录 | 底图/图标走 A4 的目录 ID；官方地图包可复用 |
| 条件 | `unlockCondition` 复用 flag/memory/state/relationship |
| codex | 解锁地点可写 codex 词条（后续小步） |
| `.axsp` | `world.json` 与引用素材一起打包；导入端按 ID/ref 重映射 |
| 离线 | 底图与图标随包；桌面零云端请求 |

## 9. 资产

- 底图：手绘/生成的区域图，建议 2:1 或 16:9，带足够留白放 pin；
- 图标：地点类型（店、站台、码头、树林、遗迹）与状态（锁定、当前、事件）；
- 雾/锁定遮罩：复用现有 `overlay:fog` 或新做更薄的 map fog；
- 路线样式：CSS 线型即可，v1 不需要贴图。

包形态（底图 + 图标 + 环境声）等 A5 的“官方包定义”拍板后再定；候选编号 A7。

## 10. 里程碑

### M1（V16，数据 + 编辑器）

- `world.json` schema、存储（SQLite + 云端）、`.axsp` 打包/导入；
- 工作台「世界」页：Page 树、画布、地点、路线、检查器、校验、撤销；
- 判据：schema 往返、axsp 往返、id 唯一、未关场景校验。

### M2（V17，阅读器 + AXS）

- 舞台状态 `currentPlace` / `unlockedPlaces`；`@map open/close/goto/unlock`；
- 阅读器地图覆盖层、当前高亮、锁定态、地点卡；
- 判据：指令解析/编译、舞台折叠、阅读器组件、E2E（地图打开 → 高亮 → 解锁）。

### M3（官方示例）

- 「回声港」官方地图：世界图 + 区域图两页、6 个地点、3 条路线；
- 教程接入：开场 `@map goto`、关键剧情开地图、结局前解锁站台；
- 文档：作者手册一页；截图两张（编辑器与阅读器）。

## 10.1 V16 已落地（2026-11-25）

- 核心类型与校验：`packages/core/src/world.ts`（Page/Region/Place/Route、归一化坐标、页深/重复 id/悬挂引用/坐标/场景与人物引用）。
- 存储：`ProjectBundle.world` 三端往返（Memory / SQLite `world_json` / HTTP `play_meta.world`）；`saveWorld` 进入契约；`.axsp` 打包、导入重映射与素材收集。
- 工作台第五个「世界」页：页树、底图、地点拖动、路线连线、区域、检查器、体检、局部撤销/重做、缩放/平移/适配。
- 判据：`world.test.ts` 4 条、`worldDraft.test.ts` 4 条、`contractWorld` 2 条、`axsp`/`remap` 世界志往返、E2E `world.spec.ts`；截图 `docs/screenshots/v16-world-editor.png`。
- 已补：页面设置内「从场景新建地点」；地点解锁条件可编辑（单条原子条件）。已知限度：图片/音频仍以 ref 文本或素材库 id 输入；自动保存未接（使用显式保存）；V17 阅读器与官方「回声港」底图未开始。

## 10.2 V17 第一版（2026-11-25）

- 运行时：`MapRuntimeState`（`currentPlaceId` / `pageId` / `unlockedPlaceIds` / `knownRouteIds`）随存档保存；`@map open/close/goto/unlock` 进入 IR、解析器、打印器和 Python IR。
- 阅读器：HUD 菜单「地图」覆盖层，当前地点高亮、未发现地点问号、路线、地点卡（区域/人物/场景）；`@map open` 指令可以指定页。
- 官方：教程 `.axsp` 带 `echo-world.svg` / `echo-harbor.svg` 两页、6 地点、3 路线；`@map goto` 跟随开场与进店，结局前解锁三号站台。
- 判据：`map.test.ts`、编译器世界志测试、`seedPlayable` 世界志/地图状态、E2E `world-map.spec.ts`；截图 `docs/screenshots/v17-world-reader.png`。
- 收口：`M` 开关、地图页切换、地点卡环境声/BGM 试听、舞台 HUD 当前地点均已覆盖。
- 已知限度（不阻塞 V17）：路线发现条件尚未实现（`knownRouteIds` 目前全已知）；路线标签/分钟还没有在阅读器地图上显示；地点音频试听走单文件预览，不套用总线混音。

## 11. 验收（V17 完成时）

1. 5 分钟短篇：地图可开、两页可切、6 个地点、1 条路线、当前地点高亮；
2. 文本写 `@map goto` 与在编辑器里点地点，播放结果一致；
3. `.axsp` 导出再导入，地图与引用不丢；
4. 桌面全程零 `/api/v1`；不触发任何模型调用；
5. 编辑器里“新增地点并关联场景”≤ 3 步。

## 12. 风险与开放问题

| 风险 | 对策 |
| --- | --- |
| 范围膨胀成 GIS/模拟器 | 坚持“地点 + 路线 + 标签”三件套；旅行/时间/天气放 v2 |
| 地图美术成本高 | 官方先做一张区域图；作者可先用任意背景图当底图 |
| 层级页太深 | v1 最多三层；面包屑与返回固定 |
| 地图剧透 | 未解锁地点默认只显示轮廓与问号；由作者配置 |
| 移动端手势冲突 | 画布单指平移、双指缩放；关闭地图不误触台词 |
| 地点与场景多对多 | 允许一个地点多场景、一个场景多地点；以 `sceneRefs` 为准 |
| 与结构图混淆 | 文案统一叫「世界志」；「结构」只讲剧情，地图只讲地理 |

## 13. 研究对照（借什么 / 不借什么）

| 来源 | 借 | 不借 |
| --- | --- | --- |
| LetsGal 叙事地图 | 只读自动投影、双击定位来源、分支索引的思路 | 把结构图当主编辑器；变量注册表的重型面板 |
| LetsGal 阅读器 | 当前预览/继承前文、状态来源可回溯 | 蓝图调度、实时协作、AI 入口 |
| NarraLeaf | 项目即可读文档；资源引用可追踪；模块有清晰边界 | TypeScript 优先入口；blueprint 第二语法；插件市场 |

## 14. 调研与未来方向（2026-11-25）

> 本节是研究笔记，不改变 V16/V17 已定范围。新方向进入路线图前先做小原型或单独立项；世界地图要保持“地点 + 路线 + 标签”三件套，不扩成 GIS。

### 14.1 一句话结论

世界地图的价值不是“把地点画出来”，而是把**空间变成叙事压力**：谁在这里、谁不能去、去一次要付出什么、地图上的空白代表不知道还是不允许知道。Axiforge 的下一步应优先补“地图作为阅读界面”和“地点作为叙事索引”，而不是补地形笔刷或自动生成。

### 14.2 外部参考

#### A. 世界构建：最小可用，而不是百科

- **Level Design Book** 把世界构建分成最小与全面两档：最小档只回答“谁建了这里、谁住在这里、玩家能怎样改变这里”；全面档才需要地图、时间线和大量笔记。它明确反对过早构建大量细节，建议先满足当前叙事需要。[来源](https://book.leveldesignbook.com/process/preproduction/worldbuilding)
- 同一份资料把地图拆成地形/气候图与政治/人文图，并建议：定义“绘制地图的人”，画同一地区的多个版本，允许不同角色用不同名字，允许留白——未知本身就是探索空间。[来源](https://book.leveldesignbook.com/process/preproduction/worldbuilding)
- **Emily Short** 的世界构建笔记强调：设定应该给角色制造压力与冲突，而不是只做背景百科。[来源](https://emshort.blog/category/world-building/)
- **Ursula K. Le Guin** 的制图实践不是为了“找路”，而是为了让世界变得连贯：画图帮助她确定旅行时间、地形与文明的关系；她也有“护符式地图”，地图不是导航工具，而是对已知之地的记忆。[来源](https://www.loa.org/news-and-views/maps-and-legends-the-spectacular-cartography-of-ursula-k-le-guin/)

**对 Axiforge 的启发**：地点检查器不应该只有“简介”和坐标，还应该用三个短问题约束作者：谁建的、谁在、玩家能改变什么；地图页应该允许“作者视角/角色视角/历史版本”的变体，而不是假设只有一张客观底图。

#### B. 地图作为叙事界面

- **80 Days** 的地图把物理空间和分支结构合在一起：城市一开始可见，路线逐步被发现；玩家可以软规划，但无法完全预测路线是否开放、耗时与代价。[分析](https://heterogenoustasks.wordpress.com/2014/08/24/80-days-the-map-is-the-territory/)
- 同一分析指出地图作为“人人都看得懂的选择树”能缓解分支叙事的迷失感：玩家知道自己在哪里、去过哪里、还能往哪走；地图本身制造“这次没去成”的遗憾与重玩欲望。[分析](https://heterogenoustasks.wordpress.com/2014/08/24/80-days-the-map-is-the-territory/)
- **Ren'Py** 的 screens/imagemap 证明 VN 引擎可以给地图提供 hotspot、hover、selected 等基础交互，但地图通常是作者手工搭建的界面；引擎给的是原语，不是叙事地图模型。[Ren'Py 文档](https://www.renpy.org/doc/html/screens.html)

**对 Axiforge 的启发**：V17 的地图覆盖层要有“已知/未知”而不只是“全部显示”；路线可以逐条发现；地点卡要能回答“我为什么来这里、下一步可能去哪”。但 v1 仍不做自由旅行，移动由 `@map goto` 驱动，避免地图退化成关卡选择器。

#### C. 视觉小说创作者的做法

- **Ryukishi07** 把故事比作棋局：规则固定，棋子的走法固定，变化来自局面；《寒蝉》的封闭乡村、《海猫》被台风切断的岛，把“无法离开”变成推理与关系的压力；同一设定在多局中重复，但每次换掉死者与事件。[ACen 2015 记录](https://seaoffragments.wordpress.com/2015/05/18/acen-2015-07th-expansion-panel-2-ryukishi07-his-way-of-writing-a-story/)
- 同一个访谈里，他强调角色要有“看得见的一面”和“另一面”；世界不是只为解开谜题而存在，而是让角色在压力下显出另一面。[同上](https://seaoffragments.wordpress.com/2015/05/18/acen-2015-07th-expansion-panel-2-ryukishi07-his-way-of-writing-a-story/)
- **奈须蘑菇** 谈《魔法使之夜》时强调时代/氛围本身就是设定，选择 1980 年代是为了让作品与当下保持距离；同时他把这一作明确做成单线“视觉故事”，而不是多分支攻略。[TYPE-MOON Ace 4 访谈](https://tsukikan.com/misc/type-moon-ace-4-nasu-kinoko-interview)

**对 Axiforge 的启发**：地图数据除了地点，还需要“规则/限制/时代/氛围标签”：哪些区域不能进入、哪些路线在雨夜关闭、哪个地点会让人物显出另一面。世界地图不应只服务“去哪”，还要服务“为什么不能去”和“去了会改变什么”。

#### D. 世界构建工具：互相连接，但别变成百科泥潭

- **World Anvil** 的强项是模板、条目互链、互动地图和把地点链接到文章；代价是模板数量与组织复杂度容易失控，学习曲线陡。[World Anvil vs Campfire 对比](https://loreteller.com/learn/world-anvil-vs-campfire/)
- **Campfire** 走模块化路线：人物、时间线、地图、关系图分别购买；关系图、时间线等空间化视图更接近写作者的工作方式，但模块成本和互链深度不如前者。[同上](https://loreteller.com/learn/world-anvil-vs-campfire/)
- 这类工具的共性是“世界太大之后，作者需要一个可检索、可回链的索引”；但 Axiforge 不能让作者先维护一套百科再写剧本。

**对 Axiforge 的启发**：地图应当成为**叙事索引**：地点 ↔ 场景 ↔ 角色 ↔ 音频 ↔ 条件 ↔ 关系/词条。优先做“从地点跳到已有对象”，不复制角色档案、不要求作者录入所有世界细节；用渐进披露代替模板爆炸。

#### E. 借什么 / 不借什么（速查）

| 参考 | 借 | 不借 / 警惕 |
| --- | --- | --- |
| Level Design Book 的最小世界构建 | 三个问题、地图/时间线/笔记三件套、留白 | 过早写百科；为完整而完整 |
| Le Guin 的制图 | 旅行时间与地形约束、地图像记忆/护符、多个版本 | 把地图当成唯一客观真相 |
| 80 Days | 地图即人人看得懂的选择树、路线发现、软规划 | 自由旅行/路线刷取；地图变关卡菜单 |
| Ryukishi07 | 封闭空间与固定规则、同一设定的多局变化、角色的两面 | 只做静态地点清单，不让空间施压 |
| 奈须蘑菇 | 时代/氛围即设定，单主题可以更紧 | 为分支而分支；把世界写成设定集 |
| World Anvil | 地点 → 文章/地图的互链、互动地图 | 模板爆炸、组织失控、门槛过高 |
| Campfire | 模块化地图/时间线/关系图、干净界面 | 模块拆售导致二次拼装成本 |
| Ren'Py screens/imagemap | hotspot/selected/hover 等阅读器原语 | 让作者手搭一整套地图 UI 才能用世界志 |

### 14.3 对 Axiforge 的设计原则（候选，尚非承诺）

1. **地图是叙事层，不是关卡菜单**：位置状态、路线发现、条件与场景引用优先；自由旅行/时间体力留到 v2 评估。
2. **最小世界构建**：每个地点固定三问；未填写不阻塞，但在体检里提示“这个地点还没有叙事功能”。
3. **空间即压力**：支持 Region 的规则/风险/限制标签，而不是只有颜色和简介。
4. **地图有多个真相**：同一 Page 可以有多张变体（时代、角色视角、战时/平时、作者地图/角色手绘地图）；变体不是新项目。
5. **已知与未知**：地点与路线有 `known / outline / hidden` 的阅读态；未知不是空数据，而是叙事资源。
6. **地点是对象枢纽**：Place 通过稳定 ref 连接到 Scene、Character、Audio、Condition、Codex；导入/导出时全部重映射。
7. **不复制百科**：地点卡只保存“地点自己的字段”，角色/场景/词条仍由原模块维护；避免 World Anvil 式组织膨胀。
8. **确定性、无 AI**：地点、路线和世界规则的生成/校验全部由作者输入与确定性规则完成，不接模型。
9. **可嵌入**：未来分片宿主可以把 `currentPlace`、`unlockedPlaces`、已发现路线作为输入/输出；地图不是只能活在 Axiforge 阅读器里。
10. **视觉服务叙事**：pin、路线、雾/问号、地点卡、区域色是 v1.1 的优先视觉层；不做地形笔刷和自动地图生成。

### 14.4 候选方向（按优先级）

#### 近期（V17 / V17.1，和阅读器一起做）

- **阅读器地图覆盖层**：当前地点高亮、已解锁/未解锁、已知路线；只读地点卡（简介、区域、关联角色、场景、环境声试听）。
- **路线发现**：`route.unlockCondition` 或 `route.known`；地图可显示“此路未打通”，不直接变成可点击移动。
- **舞台状态**：`currentPlace`、`unlockedPlaces`、`knownRoutes`；`@map open/close/goto/unlock`。保留“地图打开不打断台词”。
- **地点卡回链**：从地点卡跳到场景/角色/词条（只读），而不是复制内容。
- **地图页变体 v0**：同一 Page 的 `image` 允许按条件切换；先支持“当前地点所在页”与一张主图，不急于做完整多层图层。
- **地点/路线坐标编辑体验**：自动保存、拖动吸附、路线点击选中、从场景批量生成地点。

#### 中期（V18+，按真实作者反馈排期）

- **世界规则文档**：Page/Region 级的 `rules/traits`（气候、危险、势力、进出限制），供条件、默认环境声、地点卡和地图验证共用；先做标签与确定性提示，不做模拟。
- **历史/时间线**：地点的年代/事件注记；未来可接 `WorldEvent`，用于“同一个地方在不同年代的地图变体”和“角色记忆回放”。
- **多视角地图**：作者地图 / 角色手绘 / 势力地图 / 错误地图；地图的“不可靠性”作为叙事装置（借 Le Guin 的多版本、Level Design Book 的留白）。
- **地图状态层**：雨夜/战时/灾后底图、被封锁路线、隐藏地点；先做静态变体，不做实时天气模拟。
- **地点关系图**：不是空间地图，而是“谁在哪、谁能到哪、谁与谁同处”；与 RelationNovel 的关系台互补，不混成一张图。
- **世界志检索/双向引用**：地点出现在哪些 Beat、哪些条件引用它、哪些角色在此出现；反向从场景/角色查地点。
- **分片能力**：`currentPlace`/`unlockedPlaces`/路线发现作为 Fragment 的输入输出；宿主可将 NPC 位置/阵营映射到 Axiforge 的世界志。
- **导入/导出**：JSON/Markdown 世界志摘录；地图底图与图标可走 `.axsp`；暂不承诺 World Anvil/Campfire 直连。

#### 暂不做（保持 Game Maker 式克制）

- GIS、真实坐标投影、寻路、移动动画；
- 地形/建筑笔刷、程序化地图生成；
- 实时天气、时间、体力、自由旅行；
- 把地图做成完整 wiki / 模板库；
- 用模型推断地点关系、生成地点文案或地图。

### 14.5 本轮审查补漏

- **页循环**：原实现 `pageTree` 只从根开始遍历，A↔B 的循环页会整条消失；现加 `worldPageHasCycle` 体检，并把未挂到根上的页补回页树（作者能看到并修）。
- **坏文档读入**：云端/`.axsp` 的 `world` 以前按类型强转；手改或旧包可能让工作台崩。现加 `normalizeWorldDocument`，在 SQLite / HTTP / `.axsp` 三个边界统一降级，坏条目跳过、坏坐标夹回 0–1。
- **已有覆盖**：`world.test.ts` 现在覆盖 schema、规范化、循环、引用、路线；`worldDraft.test.ts` 覆盖级联删除、场景导入与页树；`.axsp`/`contractWorld` 覆盖往返与重映射。
- **仍开放**：自动保存、地点/路线点击命中与更细的拖拽反馈、地点音频选择器（当前是 ref 文本）、区域摘要编辑、`WorldEvent`/时间线。它们不阻塞 V17，但应在真实作者试用后排期。

### 14.6 下一轮调研缺口

1. 真实 VN 地图界面的可用性测试：让 3 位作者在 5 分钟内完成“找到某地点、理解它为何锁住、知道下一步去哪”。
2. 地图美术与图标资产：pin 类型、雾/问号、路线线型、可读字号；等 A5/A7 的官方包定义拍板后再做规模。
3. 多视角地图的 schema 是否要成为 V17 的一部分，还是等真实长篇需求；先用一张主图验证。
4. 与关系、词条、场景的跨模块引用在 `.axsp` 二次导入后的 id 稳定性；现有重映射已覆盖场景/角色/素材，未来需要覆盖 Place ↔ Codex。
5. 自动保存是否适合世界志：当前显式保存避免半成品写入；若接自动保存，需要与撤销/拖动事务一起设计。

### 14.7 来源

- [Level Design Book — Worldbuilding](https://book.leveldesignbook.com/process/preproduction/worldbuilding)
- [Emily Short — world-building notes](https://emshort.blog/category/world-building/)
- [Library of America — Maps and Legends: The Cartography of Ursula K. Le Guin](https://www.loa.org/news-and-views/maps-and-legends-the-spectacular-cartography-of-ursula-k-le-guin/)
- [These Heterogenous Tasks — 80 Days: The Map Is The Territory](https://heterogenoustasks.wordpress.com/2014/08/24/80-days-the-map-is-the-territory/)
- [ACen 2015 — Ryukishi07, His Way of Writing a Story](https://seaoffragments.wordpress.com/2015/05/18/acen-2015-07th-expansion-panel-2-ryukishi07-his-way-of-writing-a-story/)
- [TYPE-MOON Ace 4 — Nasu Kinoko Interview](https://tsukikan.com/misc/type-moon-ace-4-nasu-kinoko-interview)
- [Loreteller — World Anvil vs Campfire](https://loreteller.com/learn/world-anvil-vs-campfire/)
- [Ren'Py — Screens and Screen Language / Imagemap](https://www.renpy.org/doc/html/screens.html)

---

## 15. v2 方向：世界容器、地图优先、双核心（2026-11-28）

> 本节是方向调整与调研结论，**本轮只写计划，未动代码**。V16/V17 的项目级世界志是过渡形态；V21 起按本节重构。

### 15.1 一句话结论

**世界是最高层容器；剧本只是世界中的一段事件；地图是这个世界最直观、最可传播的视图。**  
Axiforge 的下一阶段不是“再给项目加一个地图页”，而是让世界成为可独立存在、可复用、可公开阅读的创作对象；剧本可以没有世界，世界也可以暂时没有剧本。

### 15.2 层级与所有权

```
World（世界）
├─ Identity：标题、简介、主题、基调、正典状态
├─ Entities：地点 / 区域 / 势力 / 文化 / 宗教 / 生态 / 角色 / 道具 / 事件 / 词条
├─ Maps：世界图 / 区域图 / 城市图 / 室内图 / 路线图 / 势力图 / 时代图 / 角色手绘图
├─ Relations：角色关系、势力关系、地点关系
├─ Stories：一个或多个剧本（项目）作为世界中的事件
├─ Timeline：时代、历史事件、故事的先后
├─ Media：底图、图标、立绘、音频、封面
└─ Publication：公开阅读、分享、嵌入
```

关键裁决：

- **实体是正典，地图是投影**：`Place` / `Faction` / `Religion` 等实体先存在，地图上的 pin 只是它在某张图上的一个视图；同一实体可以出现在多张图上。
- **世界可独立存在**：只建世界、不写剧本是合法创作路径；世界可以先公开，之后再挂故事。
- **剧本可独立存在**：只写 AXS 的作者可以完全不用世界；项目绑定世界是可选能力。
- **一个世界多个故事**：同一世界可以承载多个项目/时代/角色线；项目与世界是“事件—容器”关系，不是包含关系。
- **地图不是唯一入口**：世界还可以通过词条、关系、时间线、故事目录阅读；地图是最直观的一张脸。
- **组合式最小内核**：世界模块可以只启用“一张图 + 几个 pin”，不必先维护完整百科。

### 15.3 调研：成熟产品各自证明了什么

| 来源 | 值得借 | 明确不借 / 警惕 |
| --- | --- | --- |
| [World Anvil](https://www.worldanvil.com/) | 世界百科 + 互动地图 + 时间线 + 公开世界页；地点可回链文章；地图 pin 与图层 | 模板数量与组织复杂度容易失控；先维护百科再写故事的门槛 |
| [LegendKeeper features](https://www.legendkeeper.com/features/) | **地图优先**：地图可嵌套（world → region → town → dungeon）、pin 可分组/按标签过滤、区域绘制、文字标注、战争迷雾、公开 URL 与秘密信息、全文搜索 | 它是“世界百科 + 地图”，没有可玩的剧本运行时；移动端仍在计划中 |
| [Campfire interactive maps](https://campfirewriting.com/es/interactive-maps) | 模块化写作；pin 可链接到任意故事元素甚至其他地图；Zone、图层、比例尺、图例、Inkarnate 链接；免费层两图五地点 | 模块拆售带来二次拼装成本；世界与正文仍是并列工具，不是同一叙事运行时 |
| [Azgaar Fantasy Map Generator](https://azgaar.github.io/Fantasy-Map-Generator/) | 政治 / 文化 / 宗教 / 省份 / 生物群系 / 高度图等**图层预设**；同一地图多视角切换 | 程序化生成与 GIS 式编辑不是 Axiforge 的核心；我们不跟他比生成 |
| [Inkarnate vs Wonderdraft](https://loreteller.com/learn/inkarnate-vs-wonderdraft/) | 美术地图工具的市场已验证；Campfire 直接链接 Inkarnate | 不做笔刷、地形生成与美术资产市场；Axiforge 应支持导入/链接而不是替代它们 |
| [Kevin Lynch — The Image of the City](https://en.wikipedia.org/wiki/The_Image_of_the_City) | 城市意象五要素：**Path / Edge / District / Node / Landmark**；地图要能被记住、被描述 | 不是城市规划工具；只借“可读性”与“心理地图” |
| [Deep Maps and Spatial Narratives](https://muse.jhu.edu/book/49063) | 地点是多媒体聚合（人、建筑、物件、动植物）；地图是解释与叙事，不是中性底图；同一地方允许多个版本 | 不做学术 GIS/时空数据库；只借“地点是多层叙事对象” |
| [ArcGIS StoryMaps](https://doc.arcgis.com/en/arcgis-storymaps/gallery/) | 地图 + 多媒体 + 叙事顺序，读者可以沿着地图阅读 | 不是 GIS 产品；不引入投影、图层分析、地理数据格式 |
| [Map of Runeterra](https://map.leagueoflegends.com/) | 公开互动地图作为世界观入口：区域、地标、角色、故事的发现式阅读 | 不做 3A 级美术地图；不把世界只做成营销页面 |
| [80 Days](https://heterogenoustasks.wordpress.com/2014/08/24/80-days-the-map-is-the-territory/) | 地图即选择树：路线发现、时间压力、错过与重玩；空间直接制造叙事压力 | 不做自由旅行、体力/时间模拟；移动仍由剧本驱动 |
| [Environmental Storytelling](https://gamedesignskills.com/game-design/environmental-storytelling/) | 地点细节、物件、声音、痕迹可以承载故事；地图 pin 可以指向“可读的环境” | 不做 3D 场景/关卡编辑；只借“地点即叙事载体” |
| [Story Bible](https://penpoint.app/story-bible) | 系列写作需要可检索的设定正典、角色/地点/时间线互链 | 不让作者先填完一套百科模板；用渐进披露与按需创建 |

**市场空位**：World Anvil / LegendKeeper / Campfire 解决“世界资料怎么组织、地图怎么标注、世界怎么公开”；VN 工具解决“剧本怎么演”。**还没有一个产品把“世界正典 + 多层地图 + 可玩剧本 + 读者状态”合成同一条链**。Axiforge 的差异化不是做更大的百科，而是让地图成为**可读、可玩、可分享的叙事界面**。

### 15.4 双核心与两条入口

| 核心 | 用户 | 首屏入口 | 最小可用 | 世界的关系 |
| --- | --- | --- | --- | --- |
| 故事核心 | 视觉小说 / 互动叙事作者 | 写故事 → AXS / 剪辑 / 试玩 | 一个项目、一个 Beat、一次试玩 | 可选；后补世界 |
| 世界核心 | 世界观搭建者、小说作者、GM、设定爱好者 | 建世界 → 地图 / 词条 / 关系 | 一张地图 + 几个地点 + 一段简介 | 可以没有剧本；可先公开 |

- 首启只问一句“先写故事，还是先建世界？”，允许两者都要。
- 两个核心共用同一套实体、关系、音频、素材与分片能力；不造第二套数据。
- 世界核心的成功不是“百科条目数”，而是：**别人能不能在 30 秒内看懂这个世界，并想继续探索**。
- 故事核心的成功仍是：作者能写完、能试玩、能交付；世界不抢戏。

### 15.5 地图的两个方向

你说的两个方向，落成两条并行的产品线：

#### A. 完善一张地图（深度）

- **地图类型**：世界 / 区域 / 城市 / 地点 / 室内 / 路线 / 势力 / 时代 / 角色手绘。
- **图层**：底图、地形/生态、政治/势力、文化/语言、宗教、经济/商路、危险、路线、pin、标注、迷雾。
- **Pin 类型**：地点、区域（Zone）、角色、道具、势力、事件、路线节点、**通往另一张地图的入口**。
- **图例与可读性**：Path / Edge / District / Node / Landmark 五要素；比例尺、方向、作者/画中人、已知/未知。
- **地图状态**：作者视角 / 读者已知 / 角色认知 / 时代变体；秘密 pin 与迷雾是叙事资源，不是权限补丁。

#### B. 地图之间联合（广度）

- **嵌套地图**：世界 → 区域 → 城市 → 室内；一个 pin 可以打开子地图，子地图返回父地图。
- **同一区域的多张地图**：物理图、政治图、宗教图、战时图、角色手绘图；它们共享实体，不复制实体。
- **地图图**：世界级“地图的地图”，展示所有地图页与从属关系；作者能一眼看到世界观覆盖到哪里、哪里还是空白。
- **跨世界？** v2 不做世界合并；先保证一个世界内部的地图图与变体。

#### 设计原则

1. **地图回答四个问题**：我在哪、这里是谁的、我能去哪、我不知道什么。
2. **留白是内容**：未知区域、未发现路线、被涂掉的坐标，都是叙事资源。
3. **同一地点允许多个真相**：作者地图、势力地图、角色手绘图可以互相矛盾；矛盾本身是设定。
4. **不做 GIS/笔刷/生成**：底图可上传、可引用官方地图、可链接 Inkarnate/Wonderdraft；Axiforge 做语义层、状态层与叙事连接。
5. **地图不是关卡菜单**：路线/地点必须连接场景、角色、音频、条件、事件；否则只是一张图。
6. **可分享优先**：一张图 + 几个 pin 就能读；公开页不要求读者理解编辑器。

### 15.6 数据模型 v2（草案）

> 目标：把“项目里的 world.json”提升为独立 `World`；当前 V16/V17 的 Page/Place/Route 作为迁移输入。

```json
{
  "version": 2,
  "id": "world:echo",
  "title": "回声世界",
  "logline": "一座被潮汐与旧物记忆包围的港口城。",
  "canon": { "status": "draft", "era": "third-repair" },
  "entities": [
    {
      "id": "place:echo/shop",
      "kind": "place",
      "name": "回声修复店",
      "summary": "门边挂着黄铜铃的旧物修复店。",
      "tags": ["region:old-town", "faction:repair-guild"],
      "refs": { "scenes": ["scene:echo-shop"], "characters": ["yansha"] }
    }
  ],
  "maps": [
    {
      "id": "map:echo/world",
      "title": "交汇港 · 世界图",
      "kind": "world",
      "parentMapId": null,
      "image": "bg:echo/world-map",
      "source": "catalog",
      "layers": [
        { "id": "layer:physical", "name": "地形", "visible": true },
        { "id": "layer:political", "name": "势力", "visible": false }
      ],
      "pins": [
        {
          "id": "pin:echo/shop",
          "entityId": "place:echo/shop",
          "x": 0.42,
          "y": 0.57,
          "layerId": "layer:physical",
          "icon": "icon:shop",
          "label": "回声修复店",
          "opensMapId": "map:echo/shop-interior",
          "visibility": "author"
        }
      ],
      "routes": [],
      "regions": [],
      "legend": { "title": "交汇港", "source": "author" }
    }
  ],
  "stories": [
    { "projectId": "proj:echo-letter", "title": "旧店来信", "era": "third-repair" }
  ]
}
```

- `entityId` 是正典；pin 只是投影。实体可以没有 pin，pin 不能没有实体。
- `maps[]` 替代当前 `pages[]`；`pins[]` 替代当前 `places[]` 的坐标；`routes/regions` 保留为地图标注。
- `kind` / `layers` / `visibility` / `opensMapId` 是 v2 新增；`visibility` 面向读者状态，不是数据库权限。
- 项目侧只存 `worldId` + 绑定方式（`live` 或 `snapshot`）+ 世界版本；`.axsp` 打包世界快照，保证离线可读。
- 未来 `.axworld` 独立世界包；先做 `.axsp` 内嵌切片。

**迁移**：每个项目的 `world.json` → 一个 `World` 记录；`pages` → `maps`；`places` → `entities` + `pins`；`routes` → 地图 routes；`regions` 先保留为地图标注。迁移必须保留原 id 映射，失败可回滚，不静默丢地点。

### 15.7 界面与信息架构

**顶层导航**：`世界` 与 `剧本` 并列；世界库类似剧本库，但卡片展示封面、地图缩略图、故事数、公开状态。

**世界主页**：
- 头部：标题、logline、主题标签、公开状态；
- 主视觉：一张世界地图（可切换类型），下面是精选地点/势力/故事；
- 侧栏：地图图、词条目录、时间线、故事列表、公开阅读预览。

**世界编辑器**：`地图 / 词条 / 关系 / 时间线 / 故事 / 发布` 六个模式，默认地图。地图模式复用 V16/V17 画布，但增加图层、pin 类型、子地图入口、图例与读者预览。

**剧本编辑器**：现有视图不变；「世界」tab 改为“本故事绑定的世界”摘要，可跳转世界主页；世界侧可以把多个项目列为“这个世界里的故事”。

**首启**：两张卡——“先写故事”/“先建世界”；世界最小创建 = 标题 + 一张图 + 三个地点，不要求词条模板。

### 15.8 公开阅读与传播

- **世界公开页**：地图 + 词条 + 时间线 + 故事目录；读者无需编辑器即可探索；秘密 pin/迷雾按读者状态隐藏。
- **地图即分享单元**：一张地图可单独分享/嵌入；默认只读，不暴露作者笔记与未公开实体。
- **世界卡**：Discover/创作者页展示世界卡，世界可以独立于剧本被关注；剧本是世界的一个入口。
- **分片复用**：V19 的宿主协议可接收 `worldSnapshot` / `currentPlace` / `unlockedPlaces`，让地图能力进入别的网页/游戏。
- **传播路径**：世界卡 → 地图 → 地点/词条 → 故事/试玩；读者从“看图”自然进入“读故事”。
- **依赖**：公开世界与权限需要 V12 账户/壳层；匿名只读可先做，关注/协作后置。

### 15.9 路线：V21–V23

#### V21 · 世界容器与迁移（P0，下一步）

- 顶层世界库（无剧本也能建世界）；世界主页；项目 ↔ 世界绑定（live / snapshot）。
- 现有项目级 `world.json` 迁移；同一世界被多个项目复用；`.axsp` 世界快照。
- 不做新地图绘制能力；验收：建世界 → 建两个项目绑定同一世界 → 改地图两端可见 → 导出/导入不丢。
- 这是“层级反转”的最小落地；没有它，地图功能只会继续长在项目里。

#### V22 · 地图工作台 v2（P0）

- 地图类型 / 图层 / 图例 / pin 类型 / Zone / 子地图 / 地图图；同一实体多图投影。
- 读者地图：已知/未知、迷雾、地点卡、时代/势力/角色视角；与 `@map` 状态打通。
- 语义 pin：实体、角色、道具、势力、事件、音频、场景、子地图；pin 不复制实体。
- 验收：一个世界从世界图进城市图再进室内图；至少 3 种地图类型与 5 个图层预设；读者状态可回放。
- 不做 GIS、地形笔刷、程序化生成、实时天气/旅行模拟。
- **交互与视觉规范见 [地图系统：设计哲学与交互规范](PLAN-map-system.md)**：Scale / Lens / Variant / Nesting、内隐式创建、三工具、作者/读者切换；顶层缺口与 Gate 0/1 见同文 §14。

#### V23 · 世界发布与传播（P1，依赖 V12）

- 世界公开页、地图分享/嵌入、世界卡、秘密信息、公开阅读状态。
- 关注/收藏/协作后置；先做只读传播与故事入口。
- 验收：非作者打开世界链接，30 秒内能看懂“这是哪、谁在这里、从哪开始读”。

**顺序**：V21 → V22 → V12（账户/壳层，公开身份）→ V23；V18 继续暂缓；V20 稿本按真实反馈迭代。A5/A7 地图视觉包依附 V22/V23。

### 15.10 风险与对策

| 风险 | 对策 |
| --- | --- |
| 世界容器变成大重构，拖垮现有创作流 | V21 只做所有权与迁移，不动 AXS/剪辑/试玩；项目级世界先兼容 |
| 百科化膨胀 | 世界最小内核 = 一张图 + 几个实体；词条/时间线按需启用，不做模板爆炸 |
| 地图工具变成 GIS/画笔竞赛 | 只做语义层、状态层、叙事连接；底图导入/链接，不做地形生成 |
| 多地图/多视角数据重复 | 实体正典 + pin 投影；同一实体多图引用，不复制 |
| 迁移丢地点/引用 | 迁移脚本 + 回滚 + 契约判据；旧 id 保留映射；`.axsp` 快照 |
| 公开页剧透 | 秘密 pin/图层、读者状态、作者预览；默认只读，不暴露笔记 |
| 世界与故事争主入口 | 首启双入口；两个核心都可独立完成最小闭环；指标分开看 |
| 桌面与云端分裂 | 世界文档走现有三端存储 + `.axsp` 快照；公开阅读依赖 V12 后置 |

### 15.11 待拍板问题

1. 现有项目世界迁移时，默认是**每个项目独立世界**，还是允许同名项目自动合并？建议：独立迁移，提供手动合并，不自动猜。
2. 项目绑定世界默认 `live` 还是 `snapshot`？建议：创作期 `live`，导出 `.axsp` 时写快照。
3. 世界公开的默认范围：整个世界公开，还是逐地图/逐词条公开？建议：世界级开关 + 条目级秘密。
4. 世界核心的首屏是否直接进地图，还是先世界概览？建议：概览带地图主视觉，编辑默认地图。
5. 地图视觉包的边界：只提供官方底图/pin/图例，还是提供区域绘制？建议：V22 先做区域/路线语义，不做笔刷。
6. 是否需要协作编辑？建议：V23 前不做实时协作，避免把世界容器拖进多人权限。

### 15.12 调研来源

- [World Anvil](https://www.worldanvil.com/)；[地图功能指南](https://www.worldanvil.com/learn/map-making/maps)
- [LegendKeeper — Features](https://www.legendkeeper.com/features/)；[嵌套地图](https://www.youtube.com/watch?v=pGQPfY_kJ_c)
- [Campfire — Interactive Maps](https://campfirewriting.com/es/interactive-maps)；[Campfire 模块综述](https://selfpublishing.com/campfire-writing-review/)
- [Azgaar's Fantasy Map Generator](https://azgaar.github.io/Fantasy-Map-Generator/)；[Quick Start / Layer Presets](https://github.com/Azgaar/Fantasy-Map-Generator/wiki/Quick-Start-Tutorial)
- [Inkarnate vs Wonderdraft](https://loreteller.com/learn/inkarnate-vs-wonderdraft/)
- [Kevin Lynch — The Image of the City](https://en.wikipedia.org/wiki/The_Image_of_the_City)
- [Deep Maps and Spatial Narratives](https://muse.jhu.edu/book/49063)
- [ArcGIS StoryMaps Gallery](https://doc.arcgis.com/en/arcgis-storymaps/gallery/)
- [Map of Runeterra](https://map.leagueoflegends.com/)
- [80 Days: The Map Is The Territory](https://heterogenoustasks.wordpress.com/2014/08/24/80-days-the-map-is-the-territory/)
- [Environmental Storytelling in Video Games](https://gamedesignskills.com/game-design/environmental-storytelling/)
- [What Is a Story Bible?](https://penpoint.app/story-bible)

---

## 16. 研究复盘：真实使用者、社区与工具现状（2026-11-28）

> 本节是对 §15 的**自我审查与补强**。§15 回答了“世界/地图应该是什么”，本节回答“谁真的会迁移、为什么迁移、我们从哪里找到他们、下一步怎么验证”。本轮仍只写文档，未动代码。

### 16.1 对 §15 的自审

§15 的方向判断仍然成立：世界容器、实体正典、地图投影、双核心。但它的证据结构有明显偏差：

1. **营销页偏差**：World Anvil、LegendKeeper、Campfire 的功能表证明“他们做了什么”，不证明“用户为什么留下/离开”。
2. **功能清单偏差**：容易滑向“竞品有图层我们也要有图层”，而不是“用户在什么任务上失败”。
3. **市场过度合并**：把“小说作者、TTRPG GM、游戏叙事团队、VN 作者、世界观看客”当成一个“worldbuilding”市场；他们的工作流、付费意愿、迁移成本完全不同。
4. **缺少价格与成本**：没有比较订阅/买断/协作价格，也没有评估公开世界页的存储、审核、带宽成本。
5. **缺少社区与分发**：不知道用户聚集在哪、信任谁、通过什么内容发现工具。
6. **缺少专业约束**：游戏叙事团队的本地化、引擎交接、多人协作、版本锁定；TTRPG 的玩家秘密与跑团现场；小说作者的离线与导出。
7. **缺少验证设计**：§15 的“30 秒看懂”只是设计目标，没有可执行的原型测试与通过标准。

**修正**：把 §15 当作“方向假设”，把本节当作“证据分层 + 楔子选择 + 验证计划”。后续文档中的结论标注证据等级：`[官方]`、`[第三方]`、`[社区]`、`[推断]`。没有一手访谈前，不把社区帖子升级为“用户共识”。

### 16.2 五个真实人群

| 人群 | 真正的工作 | 现在用什么 | 主要痛点 | Axiforge 的机会 | 不该做的 |
| --- | --- | --- | --- | --- | --- |
| 小说 / 系列作者 | 写正文、维持系列设定一致、画地图辅助想象 | Scrivener、Obsidian、Notion、Campfire、World Anvil、纸质/PDF 模板 | 工具复杂、订阅贵、正文与设定分家、地图只是插图、导出/所有权焦虑 | **稿本（V20）+ 世界设定 + 可分享地图** 的同一条链；离线桌面 | 先让作者填百科模板；把地图做成写作前置门槛 |
| 世界观搭建者（可能不写小说） | 建世界、做地图、写词条、公开分享、收反馈 | World Anvil、LegendKeeper、Campfire、Obsidian、Notion、Inkarnate/Wonderdraft | 复杂度/学习曲线、地图与词条割裂、移动/离线弱、公开页不够好看 | **世界-first 入口**：一张图 + 几个 pin 就能开始；公开世界页；多地图/图层 | 逼用户先写剧本；把世界做成纯 wiki |
| TTRPG GM | 备团、管理 NPC/地点/势力、给玩家看安全信息、跑团现场查资料 | Kanka、LegendKeeper、World Anvil、Foundry VTT、Notion、OneNote | 玩家秘密/迷雾、现场检索、规则系统集成、订阅成本 | 只做**战役前的世界 bible / 玩家导读**；地图秘密与迷雾可复用 | 做 VTT、骰子、战斗规则、实时跑团工具 |
| VN / 互动小说作者 | 写分支、变量、条件、试玩、演出、路线设计 | Ren'Py、Ink、Twine、Yarn Spinner、引擎自带编辑器 | 分支与状态一多就乱；世界地图通常要手搭 UI；缺少“地图即叙事”的工具 | **AXS + 关系 + 地图 + 可玩场景** 是独特组合；80 Days 式路线叙事 | 做通用引擎 SDK；和 Unity/Unreal 比集成 |
| 游戏叙事团队 | 叙事设计、对白、任务、本地化、引擎交接、多人评审 | articy:draft、Confluence/Notion、Miro、Airtable、Ink/Yarn、Twine 原型 | 文本要变成数据；本地化/配音字数；引擎转写；多作者一致性 | 可做**前期世界 bible / 地图提案 / 可玩 vertical slice**，但必须开放导出 | 宣称替代 articy/引擎管线；做 AAA 级协作与本地化系统 |

**结论**：Axiforge 不该用“worldbuilding 工具”去覆盖五类人。最锋利的楔子是 **“有一个世界、想把它变成可读/可玩/可分享作品的人”**，而不是“所有写小说的人”或“所有 3A 叙事团队”。

### 16.3 社区原声（信号，不是结论）

> Reddit 直接抓取被反爬拦截；以下来自公开搜索摘要与社区帖子标题/片段，只作为假设来源，不作为定量证据。

- **World Anvil 的“过载”是高频信号**：r/WorldAnvil 的「So overwhelming.」「very confusing」；r/worldbuilding 的「World Anvil personally seems very daunting and an overly complicated tool」；r/FantasyWorldbuilding 的「tried WorldAnvil—way too complicated, unintuitive, and glitchy；I like lists」。这说明“功能广度”不是护城河，反而可能是迁移阻力。
- **LegendKeeper 的用户爱地图，但在等移动/离线**：r/legendkeeper 有「Mobile Support?」指出移动仍是 planned feature；「Real app?」里用户明确不信任网页离线，担心多年内容丢失；「Offline」讨论持续。说明**桌面离线 + 本地所有权**是 Axiforge 可以正面打的差异点。
- **Campfire 的模块化是优点也是摩擦**：官方定价显示免费层限制（25k 字、2 地图、5 地点、10 角色等），Standard 约 $12/月（原价 $19），另有 lifetime；模块可单买。优点是可按需付费，缺点是跨模块拼装与长期成本。说明“组合式”必须做得比 Campfire 更少、更顺，而不是更多模块。
- **Obsidian / Notion 是真实默认项**：r/worldbuilding 多次出现「Obsidian or World Anvil」「World Anvil vs Obsidian」；用户看重 Markdown、所有权、插件与免费。说明**纯百科/纯 wiki 的差异化不足**；Axiforge 必须提供他们做不到的“地图即阅读/可玩场景/结构化正典”。
- **World Anvil 的公开页是传播优点**：社区讨论里“更容易分享给他人、可设 public/private”被视为优势。说明公开世界页不是附加功能，而是世界-first 产品的核心留存/传播面。
- **专业叙事团队的工具逻辑不同**：游戏叙事工具评测强调“写出来的字、玩家看到的字、配音/本地化付费的字”是三个数；工具必须让文本进入引擎、模拟路径、处理变量条件、支持多作者。这个人群不会为“更漂亮的世界百科”迁移，只会为“减少转写/返工”迁移。Axiforge 应先服务前期世界与可玩提案，不承诺制作管线。

### 16.4 工具与价格矩阵（2026-11 公开标价，需以官网复核）

**世界/地图类**

| 工具 | 强项 | 价格形状 | 对 Axiforge 的意义 |
| --- | --- | --- | --- |
| [World Anvil](https://www.worldanvil.com/pricing) | 百科模板、互动地图、时间线、公开世界 | 免费层有内容限制；付费约 $7–$12/月起（第三方汇总，官方页 403 未直读） | 证明世界可以订阅；但复杂度是反面教材 |
| [LegendKeeper](https://www.legendkeeper.com/pricing/) | 地图优先、嵌套地图、图层/pin 分组、区域、迷雾、公开 URL、秘密 | $9/月或 $90/年；14 天试用；免费可查看/导出/参与他人项目，但不能自建 | 最接近“地图优先”的标杆；桌面离线与可玩剧本是空位 |
| [Campfire](https://campfirewriting.com/pricing) | 模块化写作、地图 pin 链接任意元素/子地图、Zone、图层、比例尺、Inkarnate | 免费层 25k 字/2 图/5 地点/10 角色；Standard 约 $12/月；lifetime 可选 | 证明“写作 + 世界”可组合；但模块成本/拼装摩擦 |
| [Kanka](https://kanka.io/pricing) | TTRPG 战役 wiki、免费层宽、地图/关系/时间线 | 免费 Kobold；付费约 $4.99/月起 | TTRPG 价格锚点；Axiforge 不做 VTT/跑团现场 |
| [Obsidian](https://obsidian.md/) / [Notion](https://www.notion.com/) | Markdown/文档自由、插件、模板、免费或低价 | Obsidian 个人免费；Notion 免费/按人 | 真实默认项；必须比“自由文档”多出地图/正典/可玩 |

**叙事/专业类**

| 工具 | 强项 | 价格形状 | 对 Axiforge 的意义 |
| --- | --- | --- | --- |
| [articy:draft](https://www.articy.com/en/pillars/writing/) | 游戏叙事数据库、分支/变量、模拟、引擎导出、本地化/配音工作流 | 商业 licence（有免费版） | 专业管线标杆；不正面替代，做前期世界/提案 |
| [Ink](https://www.inklestudios.com/ink/) / [Twine](https://twinery.org/) / [Yarn Spinner](https://yarnspinner.dev/) | 分支叙事脚本/原型/Unity 集成；免费 | 免费/开源为主 | 说明“文本—引擎”是专业刚需；Axiforge 的开放导出不能缺 |
| [Ren'Py](https://www.renpy.org/) | VN 引擎、screens/imagemap、庞大社区 | 免费/开源 | VN 作者的默认引擎；Axiforge 做创作工作台而非替代引擎 |
| [Inkarnate](https://inkarnate.com/) / [Wonderdraft](https://www.wonderdraft.net/) | 美术地图制作 | 订阅/买断 | 不做笔刷战场；做导入/链接与语义层 |
| [Azgaar](https://azgaar.github.io/Fantasy-Map-Generator/) | 程序化地图、政治/文化/宗教/生物群系图层 | 免费/开源 | 借“多图层/多视角”概念；不借生成/GIS |

### 16.5 楔子：先打谁，不跟谁打

**建议楔子（按优先级）**

1. **世界-first 的互动叙事作者 / VN 作者**：已经有一个强设定或地图，想让读者“走进世界”，但不想先学 Ren'Py/Unity。  
   供给：世界主页 + 可分享地图 + 一个可玩场景/分片。  
   差异：World Anvil/LegendKeeper 没有可玩运行时；Ren'Py 没有世界地图/正典。
2. **小说/系列作者中的“世界型作者”**：有长篇稿本与设定，苦于正文/设定/地图分家。  
   供给：V20 稿本 + 世界容器 + 地图；Markdown/`.axsp` 导出，离线。  
   差异：Campfire 模块贵/拼装；Scrivener 无地图/正典；World Anvil 太重。
3. **TTRPG GM 的“玩家导读/世界页”**：只做战役前世界 bible 和可分享玩家地图，不做 VTT。  
   供给：世界公开页、秘密 pin/迷雾、地点/势力/角色卡。  
   差异：比 Kanka/LegendKeeper 更适合“公开世界作品”，但不做跑团工具。
4. **游戏叙事团队的前期世界提案**：不替代 articy，只做世界 bible/地图/可玩 vertical slice，导出 Markdown/JSON。  
   这是影响力/专业信誉楔子，不是收入主战场。

**明确不竞争**

- 不做通用 wiki/百科模板市场（World Anvil、Notion）。
- 不做 VTT/跑团实时工具（Foundry、Roll20、Kanka 的现场功能）。
- 不做 3A 叙事管线/本地化/引擎导出（articy、Ink/Yarn 生态）。
- 不做地形笔刷/程序化地图生成（Inkarnate、Wonderdraft、Azgaar）。
- 不做“AI 生成世界/地图”；反 AI 仍是硬约束。

**定价假设（待验证，不是承诺）**

- 桌面创作端：一次性买断或本地 licence（对齐 Campfire lifetime / Wonderdraft 心智）。
- 世界公开阅读：免费；这是传播面，不设付费墙。
- 云端协作/大容量/公开托管：订阅；等 V12 后验证。
- 不用“按模块拆售”作为第一层；Axiforge 的组合式应是产品内部能力，不是账单摩擦。

### 16.6 社区扩散：去哪里、发什么、别做什么

| 渠道 | 人群 | 适合发什么 | 风险/纪律 |
| --- | --- | --- | --- |
| r/worldbuilding、r/FantasyWorldbuilding | 世界搭建者、幻想作者 | 地图 timelapse、世界页拆解、方法帖、可读世界链接 | 不 spam 链接；先参与讨论；遵守 self-promo 规则 |
| r/fantasywriters、r/writers、r/litrpg | 小说/系列作者 | 稿本+世界工作流、Markdown 导入、系列 bible | 不把“写作工具”说成“自动写小说” |
| r/DMAcademy、r/dndnext、r/osr | TTRPG GM | 玩家导读、地图秘密/迷雾、战役世界页 | 不做 VTT 比较；不碰规则争议 |
| r/legendkeeper、r/WorldAnvil、r/CampfireTechnology | 竞品现有用户 | 迁移/共存：Markdown/图片导入、公开世界页、离线 | 不挖苦竞品；尊重社区规则；先做“补充工具” |
| LegendKeeper / World Anvil / Campfire / Articy Discord | 深度用户 | 集成/导入、地图工作流、公开页示例 | 先问再发；不私信拉人 |
| itch.io VN、Lemma Soft、r/vndevs | VN/IF 作者 | 可玩世界 demo、地图驱动分支、开发日志 | 不伪装成引擎；不贬低 Ren'Py |
| NarraScope、IFComp、GDC Narrative Summit | 互动叙事/游戏叙事专业圈 | 技术分享、世界地图/可玩分片案例、工具论文 | 先投稿/参与，不硬广 |
| YouTube / Bilibili 地图/世界构建创作者 | 视觉型世界作者 | 地图制作过程、世界页 tour、导入 Inkarnate/Wonderdraft | 不买假评测；不承诺 AI 生成 |
| 地图工具社区（Inkarnate/Wonderdraft/Azgaar） | 地图作者 | “做好图之后，把它变成可读/可玩世界”的下一步 | 不竞争画图；做导入/链接 |

**传播资产**：一张 30 秒可读的世界页、一个地图→地点→故事的三步 demo、一个 Markdown/`.axsp` 导出示例、一个“地图不是插图”的对比图。**社区扩散的前提是产品本身可作为“作品”被分享**，不是先做增长。

### 16.7 研究 v2：方法与实验

**证据分层**

- A 级：官方文档/定价/变更日志、公开发布的游戏/作品、可复现的产品试用。
- B 级：从业者长访谈、GDC/NarraScope 演讲、专业工具评测（如 Storyflow 的三字数框架）。
- C 级：Reddit/Discord/论坛帖子、YouTube 评论（只作信号，不作共识）。
- D 级：竞品营销页、SEO 对比文（只作假设，需交叉验证）。

**访谈（V21 前做 8–12 人）**

- 每类 2–3 人：小说/系列作者、世界搭建者、TTRPG GM、VN/IF 作者、游戏叙事设计师。
- 30–45 分钟；让对方展示**当前真实工作流**，不要只问“你会不会用地图”。
- 问题：最近一次世界/地图卡住是什么时候？现在放在哪？为什么不用 World Anvil/LegendKeeper/Campfire？如果明天要公开世界，你会分享什么？你愿意为“地图+世界页+可玩场景”付什么价格？
- 产出：任务失败点、迁移阻力、替代方案、付费锚点、原话。

**原型测试（V21/V22 前）**

1. **世界-first 首启**：5 位世界作者，5 分钟内完成“建世界 → 一张图 → 3 个地点 → 公开预览”；测完成率与卡点。
2. **公开世界页**：5 位读者，30 秒内回答“这是哪、谁在这里、从哪开始读”；测理解率。
3. **地图类型/图层**：5 位世界作者，给同一区域做“物理/政治/势力”三视图；测是否理解“同一实体多图投影”。
4. **VN 地图场景**：3 位 VN 作者，把一段路线写成 `@map goto` + 场景；测地图是否真的帮助叙事，而不是装饰。
5. **迁移/导出**：让 3 位现有工具用户导入 Markdown/图片，导出 Markdown/`.axsp`；测“能否带走”。

**社区倾听（4 周）**

- 每周固定浏览 6 个社区（r/worldbuilding、r/fantasywriters、r/DMAcademy、r/vndevs、LegendKeeper/World Anvil/Campfire Discord），只记录不发言；标签化痛点（复杂/价格/离线/分享/地图/正文分家/协作）。
- 产出：Top 10 任务失败点 + 10 条原话；不把单帖当需求。

**决策门槛**

- V21 开工前：至少 8 次访谈 + 3 次世界-first 原型；若“世界容器”不能显著降低首图时间或分享意愿，暂停 V22 大投入。
- V22 开工前：公开页理解率 ≥ 4/5；地图多视图测试 ≥ 4/5 能解释“同一实体多图”。
- 若专业团队反馈“只愿意用于前期，不愿导入”，则 V22 不做引擎管线，只做开放导出。

**指标（世界核心）**

- 激活：首个世界 → 首图 → 3 个 pin 的完成率与时间。
- 分享：世界页分享率、读者→创作者转化、地图单独分享率。
- 复用：一个世界被 ≥2 个项目使用的比例。
- 留存：世界创建者 4 周后仍有编辑/分享行为的比例。
- 专业：导出 Markdown/JSON 的使用率、导入后继续创作的比例。

### 16.8 对 V21–V23 的修正

- **V21 仍先做世界容器**，但增加“研究门槛”：8–12 次访谈 + 世界-first 原型；不通过就不进 V22 大投入。
- **V21 必须带开放导出**：世界/地图至少 Markdown + JSON；这是小说作者与专业团队的安全带，也是反锁定承诺。
- **V22 不做“更多图层”作为目标**，先做“同一实体多图 + 子地图 + 读者状态”；图层数量是结果，不是指标。
- **V23 公开页**先做匿名只读 + 世界卡；关注/协作/付费后置，依赖 V12。
- **不把 TTRPG 现场/AAA 管线列入路线**；它们只作为专业反馈来源与导出场景。

### 16.9 本节来源

- [World Anvil — Pricing](https://www.worldanvil.com/pricing)（官方页 403，价格用第三方汇总交叉核对：[BookBird](https://bookbird.io/software/world-anvil/)）
- [LegendKeeper — Pricing](https://www.legendkeeper.com/pricing/)；[Features](https://www.legendkeeper.com/features/)
- [Campfire — Pricing](https://campfirewriting.com/pricing)；[Interactive Maps](https://campfirewriting.com/es/interactive-maps)
- [Kanka — Pricing](https://kanka.io/pricing)
- [Obsidian](https://obsidian.md/)；[Notion](https://www.notion.com/)
- [articy:draft — Narrative Design](https://www.articy.com/en/pillars/writing/)
- [Storyflow — The 11 Best Tools for Game Narrative Teams (2026)](https://storyflow.so/blog/best-tools-game-narrative-teams-2026)
- [Ink](https://www.inklestudios.com/ink/)；[Twine](https://twinery.org/)；[Yarn Spinner](https://yarnspinner.dev/)；[Ren'Py](https://www.renpy.org/)
- [Inkarnate](https://inkarnate.com/)；[Wonderdraft](https://www.wonderdraft.net/)；[Azgaar](https://azgaar.github.io/Fantasy-Map-Generator/)
- 社区信号（仅作 C 级证据）：[r/WorldAnvil「So overwhelming」](https://www.reddit.com/r/WorldAnvil/comments/18ae6cz/so_overwhelming/)、[r/WorldAnvil「very confusing」](https://www.reddit.com/r/WorldAnvil/comments/oo4vuq/world_anvil_is_very_confusing/)、[r/FantasyWorldbuilding「what tools get wrong」](https://www.reddit.com/r/FantasyWorldbuilding/comments/1spkwdg/writers_what_do_current_worldbuilding_tools_get/)、[r/legendkeeper「Mobile Support?」](https://www.reddit.com/r/legendkeeper/comments/1v5rqac/mobile_support/)、[r/legendkeeper「Real app?」](https://www.reddit.com/r/legendkeeper/comments/1qhhal9/real_app/)
- 社区渠道：[r/fantasywriters](https://www.reddit.com/r/fantasywriters/)、[r/worldbuilding](https://www.reddit.com/r/worldbuilding/)、[r/DMAcademy](https://www.reddit.com/r/DMAcademy/)、[r/vndevs](https://www.reddit.com/r/vndevs/)、[Lemma Soft Forums](https://lemmasoft.renai.us/)、[NarraScope](https://narrascope.org/schedule/)、[IFComp](https://iftechfoundation.org/programs/)
