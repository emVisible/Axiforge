# Axiforge 文档地图

本目录按文档生命周期组织：当前决策与执行资料留在本层，已完成或被取代的规划统一归档。**不要从归档材料创建当前任务。**

## 接手顺序

1. [桌面重构交接](./HANDOFF.md)：当前工作区状态、已验证结果、保护边界和下一步。
2. [桌面重构执行计划](./REFACTOR.md)：当前唯一工程执行清单与验收门禁。
3. [内核设计](./KERNEL_DESIGN.md)：Draft/Transaction/Journal、投影与 StorageProvider 契约。
4. [架构决策索引](./ADR/README.md)：已采纳决策；具体未决产品选择以 ADR-029 为准。
5. [用户文档](./user/README.md)：面向 Axiforge 使用者的桌面工程与 AXS 说明。

## 当前参考

- [Web 退役恢复手册](./WEB_SUNSET_RESTORE.md)：执行删除前的恢复锚点与退场纪律。
- [设计资料](./design/)：基线与设计证据；应以各自目录中的说明为准。
- [角色设定：晏纱](./design/character-yansha.md)：默认角色、看板娘、出图提示词与 AXS 接入。

## 归档

[`archive/`](./archive/) 保存已完成、已被后续决策取代或冻结的计划/路线图：v1–v4 重构、旧布局计划、平台与子产品规划、旧功能盘点。归档文档保留历史语境，不是现行规范；若与当前执行文档冲突，以 ADR 和 `REFACTOR.md` 为准。