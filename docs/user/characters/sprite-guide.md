# 立绘与表情差分

这一页是角色素材的验收标准：怎样的一组图放进应用后，切换表情时不会“换人、换衣服、人物忽大忽小”。

## 文件规格

| 项 | 要求 |
| --- | --- |
| 格式 | PNG，**真透明 RGBA**（不是白底或棋盘格贴图） |
| 画布 | 半身：2:3 竖版，推荐 1024×1536；全身：同宽画布，双脚完整 |
| 锚点 | 同一组图头顶点、腰线位置一致；换图时不跳位 |
| 数量 | 一张 `neutral` 母版 + 每个表情一张独立 PNG |
| 命名 | 用表情 key 命名：`neutral` `calm` `smile` `shy` `nervous` `relieved` `disappointed` `sad` |
| 附加 | 可选一张 `full_body` 全身母版；不要拼贴图或九宫格 |

“透明”指 alpha 通道为 0，不是把背景画成灰白格子。检查方法：把图叠在深色与浅色背景上各看一次，边缘不应有绿色/白色描边。

## 一致性清单

出图或选图时逐项核对：

- [ ] 同一张脸、同一发型、同一套服装；
- [ ] 侧边半扎的位置与缎带颜色没变；
- [ ] 裙长、腰线、鞋袜一致；
- [ ] 人物在画布中的大小与位置一致；
- [ ] 只改表情：眼形、嘴角、眉与脸颊，不改姿势与构图；
- [ ] 背景完全透明，没有地面阴影块；
- [ ] 没有文字、水印、多余手指。

## 生成流程（推荐）

1. 先做**半身 neutral 母版**，锁定脸、发型、服装与画布；
2. 以这张图为唯一参考图，逐张生成表情差分；
3. 生成时把构图写死：同一画布、同一机位、同一光照；
4. 用纯色背景出图（绿幕最容易抠），再用脚本抠像：按绿色程度判 alpha，边缘羽化并去掉绿色溢色；
5. 把完全透明的像素 RGB 清零，避免某些渲染器在透明处透出绿色；
6. 全身图单独生成，确认双脚完整、不被画布裁掉。

只改表情时，提示词里反复强调“same character, same outfit, same framing, same lighting”；负面提示词至少包含：换装、换发型、多人、Q 版、不同构图、文字、水印、亮金金属、厚底鞋、透视、暴露。

## 在应用里使用

- 角色编辑页的「立绘 / 表情差分」逐张上传；卡片按原比例完整显示，点开可看大图。
- `sprites.neutral` 是默认立绘；缺主图时头像会回退到 `neutral`，再回退到任意一张差分。
- **头像取材**：详情页「调整头像」→ 选源立绘 → 横向/纵向焦点 → 缩放。三个人像卡、详情页、发现页与官方目录共用同一套裁切参数。

## 官方晏纱的一套现成素材

随应用分发的官方角色使用下面这组文件（同画布 1024×1536）：

```text
/media/characters/yansha/full_body.png
/media/characters/yansha/neutral.png
/media/characters/yansha/calm.png
/media/characters/yansha/smile.png
/media/characters/yansha/shy.png
/media/characters/yansha/nervous.png
/media/characters/yansha/relieved.png
/media/characters/yansha/disappointed.png
/media/characters/yansha/sad.png
/media/characters/yansha/yansha_symbol.png   # 淡紫丝线 A 品牌符号，非应用图标
```

想在官方形象上改，先在「我的角色」Fork，再替换自己的立绘；不要直接改官方条目。

## 常见问题

- **上传后头像还是空**：检查是否只传了差分、没传 `neutral`；或头像来源选错了图。
- **立绘边缘有绿边**：抠像阈值太松或没做去溢色；重新导出。
- **切表情时人物跳动**：画布大小或锚点不一致，统一到同一尺寸与头顶点。
- **透明背景变成黑色/白色**：导出时丢了 alpha 通道，重新以 RGBA 保存。
