# Axiforge 文档地图

本目录按文档生命周期组织：当前决策与执行资料留在本层，已完成或被取代的规划统一归档。**不要从归档材料创建当前任务。**

## 接手顺序

1. [核心体验推进计划](./PLAN-core-experience.md)：**唯一进度真相源**与下一版执行入口。
2. [桌面重构交接](./HANDOFF.md)：当前工作区状态、已验证结果、保护边界和下一步。
3. [产品方向](./PLAN-product-direction.md)：RelationNovel 定位、竞品笔记、模块契约、反 AI 硬约束。
4. [内核设计](./KERNEL_DESIGN.md)：Draft/Transaction/Journal、投影与 StorageProvider 契约。
5. [架构决策索引](./ADR/README.md)：已采纳决策；工作台不接 AI 以 ADR-031 为准。
6. [用户文档](./user/README.md)：面向 Axiforge 使用者的桌面工程与 AXS 说明。
7. [桌面重构执行计划](./REFACTOR.md)：桌面化历史宪章与工程门禁，不再充当产品路线。

## 路线与方向（2026-11-28 更新）

**当前状态**：V1–V14 中除 V12 外全部完成，A1–A4 完成；V15 RelationNovel 已完成第一版；V16/V17 世界志项目级第一版已完成；**V19 可嵌入分片 v1 已完成**；**V20 稿本第一版与长篇迭代已落地**；**世界/地图方向已调整**：世界将上升为顶层容器、地图作为核心视图；V21 Gate 1 数据层与 Gate 2 最小切片已落地：`axiforge-world` 世界包、本地世界库、项目↔世界绑定、`/studio/worlds` 世界库/世界主页/项目卡世界徽标与最小地图编辑（含底图导入）；官方默认世界「交汇港」、只读/Fork/seed 与 70 Beat / 7 章长篇「潮汐档案」已落地；2D/3D 呈现层已入 [ADR-033](ADR/033-narrative-presentation-modalities.md)（未排期）；Gate 0S 自我 dogfood 已完成，V22 子图/透镜/图层/读者预览/迷雾视觉与读者发现状态持久化/地图图/1000 pin 预算（平移缩放 + 按视口渲染 + 超预算聚合）/作者侧建图与从 pin 开子图已落地，`.axsp` 世界快照与公开端过滤待定；物品事件音已由 `@item` 接入运行时；A5 包定义暂停；V18 边玩边改暂缓。

- [核心体验路线](./PLAN-core-experience.md)：V1–V23 版本计划与进度台账（唯一进度真相源）。
- [产品方向](./PLAN-product-direction.md)：RelationNovel 定位、竞品笔记、模块契约、反 AI 硬约束。
- [关系型叙事](./PLAN-relation-novel.md)：RelationNovel 的数据、关系台、关系页与验收。
- [AXS 日常语法](./PLAN-axs-everyday.md)：写作面零 `@`、斜杠命令与格式化回规范 AXS。
- [边玩边改](./PLAN-live-authoring.md)：暂停编辑、舞台选中与状态重折叠。
- [世界与地图](./PLAN-world-map.md)：世界容器、地图类型/图层、公开阅读与 V21–V23；含真实人群与社区调研。
- [交汇港：官方世界与长篇示例](./PLAN-official-world.md)：默认官方世界、25–35 分钟长篇、地图/场景/角色素材清单与导入偏好。
- [地图系统设计哲学](./PLAN-map-system.md)：Scale/Lens/Variant/Nesting、内隐式创建、三工具与作者/读者切换。
- [可嵌入分片](./PLAN-embeddable-fragment.md)：Fragment 契约、三种呈现模式与 Web 宿主桥。
- [创作者体验](./PLAN-creator-experience.md)：二三律、首启路径、可测指标与反模式。
- [视觉/音频资产](./PLAN-visual-audio-assets.md)：资产专项 A1–A7 与调研。
- [3D 中性素体 / 三渲二 / 姿势提示词包研究](./RESEARCH-pose-reference-pack.md)：竞品、技术路线、模块归属与 Gate 0R 验证门槛（研究，不排期）。

## 当前参考

- [Web 退役恢复手册](./WEB_SUNSET_RESTORE.md)：执行删除前的恢复锚点与退场纪律。
- [设计资料](./design/)：基线与设计证据；应以各自目录中的说明为准。
- [角色设定：晏纱](./design/character-yansha.md)：默认角色、看板娘、出图提示词与 AXS 接入。

## 归档

[`archive/`](./archive/) 保存已完成、已被后续决策取代或冻结的计划/路线图：v1–v4 重构、旧布局计划、平台与子产品规划、旧功能盘点。归档文档保留历史语境，不是现行规范；若与当前执行文档冲突，以 ADR 和 `REFACTOR.md` 为准。