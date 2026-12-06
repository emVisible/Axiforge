# 视觉与音频资产系统：调研与升级方案

> 目标：把“官方资产”从几组示例图/几段预混音乐，升级成一套**可组合的视觉小说工具箱**。
> 原则：默认素雅、轻柔；特殊题材按包启用；所有官方资产可被 AXS 与剪辑台直接消费。
> 追补 2026-11-25：创作侧栏「声音」资源库入口已落地；角色表情音、场景与道具声音绑定见 §5.3。

---

## 1. 结论先行

当前官方资产能证明管线可用，但不足以支撑“任意题材的视觉小说”：

- 视觉：只有 1 个角色的 9 张立绘、4 张场景图、3 张道具图；**没有中景/前景/背景分层、CG、天气/氛围叠层、UI 套件、转场素材**。
- 音频：只有 3 个预混循环 + 1 个铃声；**没有按情绪分类的 BGM、环境声层、UI/脚步/门/天气等常用音效、stinger、循环点与响度元数据**。
- 编辑：素材库只覆盖角色/场景/道具/预混音频组；剪辑台没有视觉素材面板、音频波形、分层音轨与组内混音。
- 语法：AXS 仍以路径为主，没有稳定的资产 ID、分层/环境声/混音语义。
- 交付：图片与音频已能随 `.axsp` 往返，但缺少许可证、归属、循环点、响度等资产元数据。

升级方向：**资产目录（Catalog）+ 分层合成（Compositor）+ 混音图（Audio Graph）+ AXS 资产语义 + 剪辑台素材面板**。先做通用核心包，再做题材包与风格包。

---

## 2. 当前资产盘点（2026-11-24）

| 类别 | 现有 | 体积 | 缺口 |
| --- | --- | --- | --- |
| 角色立绘 | 晏纱 9 张（neutral + 7 表情 + full_body）+ 符号 | 6.7MB | 只有一套服装/姿态；无分层表情、无动作、无 CG |
| 场景 | 4 张（门外/店内/柜台/站台） | 2.0MB | 无昼/夜/天气变体；无背景/中景/前景分层；无视差 |
| 道具 | 票根/录音带/铃与钥匙 | 1.5MB | 无图标套件、无状态变体、无 UI 风格统一 |
| 音频 | 雨夜/旧店/旧录音带/铃声 | 1.4MB | 无题材 BGM 库、环境层、UI/物体/天气音效、stinger、循环点/响度/许可证 |
| UI/效果 | 侧栏、对话框、转场/粒子/黑边 | — | 无独立 UI 套件、无 CG/遮罩/图层素材、无主题皮肤 |
| 元数据 | 角色/场景/道具/音频目录 | — | 无统一 ID/标签/情绪/许可证/归属/循环点 |

**结论**：当前的“官方包”是单一作品（交汇港/晏纱）的演示包，不是通用创作底座。

---

## 3. 对标调研：五部作品与两类引擎

> 只归纳设计模式，不复制任何作品的受版权保护素材、旋律或画面。

### 3.1 Steins;Gate

- 大量**静态画面 + 选择性动画/效果**，把预算集中在关键演出；电话触发（phone trigger）让 UI 本身成为叙事动作。
- 发散值仪表等**重复出现的视觉母题**，把数值/状态变成可记忆的界面符号。
- 启示：官方包需要 **UI 母题套件**（通知、仪表、手机式触发、CRT/噪点）与“少而准”的效果，而不是全屏花哨动画。

### 3.2 Zero Escape（999 / VLR）

- 叙事段与密室逃脱段双相结构；环境音、机械声、房间底噪承担大量氛围。
- 分支/流程图与多结局让“时间线”成为核心界面。
- 启示：需要 **环境声床 + 机械/物体音效 + 房间 tone**，以及能把分支/时间线可视化的 UI 素材。

### 3.3 Danganronpa

- 高对比波普 UI、审判小游戏、强烈 stinger 与日常段形成剧烈反差。
- 音乐体量大、情绪跨度大，但服务的是“日常 → 学级裁判”的结构。
- 启示：**题材包**应有独立 UI 皮肤、stinger、节奏型 BGM；默认包保持素雅，强风格包按需启用。

### 3.4 Saya no Uta

- 以“感知扭曲”为核心的恐怖：画面滤镜、异质色彩、令人不安的声音纹理。
- 恐怖来自持续的不适感，而不是 jump scare 堆叠。
- 启示：需要 **可叠加的感知滤镜包**（色调、颗粒、扭曲、低频 drone、granular texture），并配套内容提示与开关。

### 3.5 Doki Doki Literature Club

- 用“看似普通的校园 VN”建立预期，再通过 UI 异常、文件/元叙事与声音符号反转。
- 声音与界面本身就是叙事符号系统。
- 启示：提供**可控的 UI 故障/元叙事效果包**（glitch、文字错位、界面闪烁、声音断裂），但必须沙箱化、可关闭，不能破坏真实应用文件。

### 3.6 引擎与行业做法

- Ren'Py：Layered Images 支持分层角色/背景；Audio 支持音乐通道、循环、淡入淡出；Transitions 是独立的对象/库。
- Naninovel：分层背景（多 sprite 合成）、音频按 Music/SFX/Voice 分类，音乐默认循环。
- 游戏音频实践：**总线（BGM/Ambience/SE/Voice）+ ducking + 自适应分层**是标准做法。
- 许可证：官方包必须自有版权、CC0 或明确可再分发；免费库（OpenGameArt/Pixabay 等）需逐项登记许可证与归属。

---

## 4. 设计原则

1. **默认素雅，风格可选**：核心包以钢琴、弦乐、环境铺底、轻柔 UI 声为主；恐怖/动作/审判等强风格放题材包。
2. **组合优先于单文件**：音乐、环境、音效是层；背景是层；角色是层；效果也是层。创作者组合，而不是被一个预混文件锁死。
3. **素材是数据，不是路径**：稳定 ID + 元数据；路径只是解析结果。旧路径继续可用。
4. **AXS 与剪辑台同一套资产观**：文本能写 ID，剪辑能拖素材；两者互相投影。
5. **不复制他人作品**：只借鉴结构/节奏/交互模式；官方资产必须原创、委托或 CC0，并登记许可证。
6. **可离线、可打包、可降级**：官方包随应用分发；缺失素材显示占位与原因，不静默失败。

---

## 5. 资产分类体系

### 5.1 视觉资产

| 大类 | 子类 | 典型变体 |
| --- | --- | --- |
| 角色 | 立绘（半身/全身）、表情、姿态、服装、分层部件 | 昼/夜、雨/湿、受伤、便服/制服 |
| 背景 | 底图、中景、前景、天空/天气层、视差层 | 昼/黄昏/夜/雨/雪/雾 |
| 事件图 | CG、差分 CG、结局图、章节封面 | 角色在场/不在场、色调变体 |
| 道具 | 物品图、图标、状态变体 | 完好/损坏、开启/关闭 |
| 氛围叠层 | 雨、雪、樱、雾、尘、光斑、漏光、颗粒、暗角、速度线 | 强度/方向/透明度 |
| UI | 对话框、姓名牌、选项、回顾、存档、设置、通知、HUD | 主题皮肤（素雅/悬疑/科幻/恐怖） |
| 转场/效果 | fade/dissolve/wipe/iris/glitch/快门/遮罩 | 时长、方向、强度 |
| 字体/排版 | 正文、标题、姓名、数字/仪表 | 中文/日文/英文覆盖 |

### 5.2 音频资产

| 总线 | 子类 | 用途 |
| --- | --- | --- |
| BGM | 日常、平静、温柔、悬疑、紧张、悲伤、浪漫、恐怖、科幻、动作、结局 | 场景情绪底座，默认循环 |
| Ambience | 雨、风、海浪、城市、室内底噪、森林、人群、机械房 | 可叠加的持续环境层 |
| SE | UI（点击/确认/取消/翻页）、门/脚步/衣物/物件、天气、魔法/科技、恐怖纹理 | 一次性或短循环 |
| Stinger | 揭示、转折、危险、结局提示 | 短促强化 |
| Voice | 角色语音、旁白 | 独立通道，可 ducking |

### 5.3 声音资源库与资产绑定（2026-11-25 追加）

声音不是只属于“背景音乐”的一个下拉框。角色、场景、道具都可以有**默认声音语义**，但绑定必须是可选的，且只保存引用，不复制音频：

- **声音资源库**：统一列出官方循环组合、独立环境声、一次性音效、语音与本机音频；可试听、搜索、上传、删除自己的音频。创作侧栏「声音」入口先落这一层。
- **角色**：可绑定默认语音、进入/退场音、以及“表情 → 一次性音效”的可选映射（例如害羞时的轻吸气）。没有绑定就保持安静，不用一条默认音填满所有表情。
- **场景**：可绑定默认 ambience / BGM；场景状态可以覆盖默认值（雨停 / 夜雨、白天 / 夜晚）。这属于默认值，剧本里的 `@ambience` / `@bgm` 仍可覆盖。
- **道具**：可绑定拾取 / 使用 / 查看 / 放下事件音；没有通用音时保持静音是合法的作者选择。
- **声音库资源**：官方组合/环境/音效有稳定 id；本机音频要进入项目可携带的素材层，而不是只留在浏览器 `localStorage`。`.axsp` 导出时按现有素材 ref 收集规则打包。
- **绑定不是新逻辑语言**：绑定提供默认音，显式 AXS 指令优先；条件分支仍用现有 flag/memory/relationship。
- **成本与效果**：每个绑定都要有“无”选项；不强制每个表情、每个场景都配声。体检可提示“这个角色有 12 个表情但没有声音”作为信息，而不是错误。

**2026-12-01 已落地物品事件音 v0.1 + 运行时触发**：道具资产增加可选 `sound_bindings`，事件固定为 `pickup / use / inspect / drop`；值只保存音频 ref（官方 `audio-se:*` 或本机音频路径），不复制字节。道具详情可编辑/试听，Memory/SQLite/HTTP/后端 schema 已贯通。AXS 新增 `@item <事件> <道具名或 id>`：引擎把它作为演出指令透传，播放器按 `ItemRef.soundBindings` 取默认音；无绑定、道具未挂进工程或素材缺失时静默，不改背包/变量。桌面离线编译已补上绑定透传（此前只到资产记录、不进 IR）。下一步再做角色/场景同类绑定，不先扩完整 schema。

数据方向：继续优先在资产记录里增加可选 `soundBindings`（角色 `characterData`、场景/道具的正式字段或独立绑定表），而不是把音频引用塞进 `effects` / `tags`。物品这一格已冻结为 `sound_bindings`；角色/场景仍等使用反馈。

### 5.4 统一资产元数据

```json
{
  "id": "bgm:calm/rain_light",
  "kind": "audio.bgm",
  "name": "细雨·轻钢琴",
  "pack": "core-audio-v1",
  "version": "1.0.0",
  "tags": ["calm", "rain", "piano", "loop"],
  "moods": ["平静", "温柔"],
  "genres": ["日常", "恋爱", "治愈"],
  "license": "original",
  "attribution": "Axiforge Official",
  "files": { "default": "/media/audio/bgm/rain_light.ogg" },
  "audio": { "durationSec": 42, "loopStart": 0, "loopEnd": 42, "lufs": -18, "bpm": 72 },
  "visual": { "width": 1920, "height": 1080, "anchor": "center", "layer": "back" }
}
```

图片/音频/效果/UI 共用同一套 ID、标签、许可证、归属与版本字段。

---

## 6. 架构升级

### 6.1 资产目录与解析器

- 新增 `content/asset-catalog/`（官方索引）+ 运行时 `assetResolver`：
  - 先按稳定 ID 查目录 → 再按旧路径/本地 ref 兜底；
  - 官方资产指向随包 `/media/...`；用户资产指向 `assets/<sha>` 或 `/uploads/...`；
  - 支持包（pack）、版本、标签、情绪、许可证检索。
- 角色/场景/道具/音频/UI/效果统一进目录；现有 `manifest.json` 与 `audioCatalog` 被目录层吸收或薄包装。

### 6.2 视觉合成器

- 明确层：`back`（天空/远景）、`mid`（建筑/室内）、`front`（前景遮挡）、`character`、`cg`、`overlay`（天气/纹理/UI 特效）、`hud`、`dialogue`。
- 每层支持锚点、视差、透明度、混合模式、遮罩、相机分组；CG 可作为覆盖层或替换层。
- 转场与效果是**可配置资产**（预设 + 参数），不是散落的 CSS。

### 6.3 音频图

- 总线：`master → bgm / ambience / se / voice`，每总线独立音量与静音。
- BGM 单主轨交叉淡入淡出；Ambience 支持多层叠加；SE 一次性/短循环；Voice 独立。
- 规则：语音播放时自动 duck BGM/Ambience（可配置 dB 与恢复时间）；转场/选项可触发 stinger。
- 循环点、响度归一、预加载、格式降级（OGG/MP3）、失败可见。

### 6.4 AXS 扩展（向后兼容）

- 资产引用：`@bg bg:port/night`、`@bgm bgm:calm/rain_light`、`@se se:ui/confirm`；旧路径继续解析。
- 分层：`@bg <id> layer=front`、`@cg <id>`、`@overlay rain intensity=0.6`。
- 音轨：`@ambience amb:rain volume=0.5`、`@bgm <id> fade=800 loop`、`@duck voice bgm -6 300`。
- 效果：`@fx flash_black 200`、`@fx glitch 500`、`@transition iris 600`；效果可堆叠/带参数。
- 补全：ID、标签、角色名、Beat 标题、效果参数统一补全；诊断说人话。

### 6.5 剪辑台

- 左侧素材库加“视觉 / 音频 / 效果”三个面：
  - 视觉：背景、CG、叠层、UI、转场；
  - 音频：BGM、环境、音效、stinger；
  - 效果：可拖到片段或时间轴。
- 轨道扩展：背景/角色/CG/叠层/音频（BGM/Ambience/SE）分层；支持拖拽插入、组插入、淡入淡出、循环点、波形（后续）。
- 预览：素材试听/试看；从当前片段试玩；与 AXS 双向同步。

### 6.6 交付与许可证

- 官方包按 pack 分发（核心包随应用；题材包可选安装/下载）。
- `.axsp` 收集实际引用的视觉/音频字节并重映射（当前已支持音频）。
- 目录记录许可证/归属/来源；禁止打包无再分发权的素材；免费库素材逐项登记。
- 资源体积预算与格式策略：背景 WebP/JPEG，透明 PNG/WebP，音频 OGG/MP3，循环点标准化。

---

## 7. 官方内容路线

### Pack 0 · Core Essentials（先做）

- 视觉：素雅 UI 套件（对话框/姓名牌/选项/存档/回顾）、10 个通用背景（室内/街道/自然）含昼/夜/雨变体、8 个氛围叠层、4 个转场预设、1 套通用道具图标。
- 音频：8 首素雅 BGM（日常/平静/温柔/悬疑/紧张/悲伤/回忆/结局）、6 个环境循环、30 个 SFX（UI/门/脚步/物件/天气）、6 个 stinger。
- 目标：任何题材都能先搭出“不寒酸”的 15 分钟短篇。

### Pack 1 · 交汇港 / 晏纱官方风格包（现有内容扩展）

- 晏纱多姿态/服装/表情分层；4 张场景的中景/前景/夜晚/雨变体；事件 CG；交汇港 UI 皮肤与铃/雨/唱片音效扩展。

### 题材包（按需）

- 日常/校园、悬疑/推理、科幻/近未来、恐怖/心理、奇幻/历史、动作/审判。
- 每包包含：UI 皮肤、BGM 组、环境层、专用 SFX/stinger、氛围叠层与转场预设。
- 恐怖/元叙事包提供内容提示与“安全模式”；不修改真实应用文件。

---

## 8. 版本计划（资产专项 A1–A7）

| 版本 | 主题 | 核心交付 | 验收 |
| --- | --- | --- | --- |
| ✅ A1 | 资产目录与浏览器 | 统一 ID/标签/许可证；视觉/音频/效果素材面板；搜索/试听/试看 | 已完成：目录从 29 项起、分类/搜索/预览/插入；E68 覆盖；当前目录已随 A2–A4 扩到 40 项 |
| ✅ A2 | 视觉合成器 v1 | 背景/中景/前景/角色/CG/叠层；视差与锚点；预设转场 | 已完成：back/mid/front/cg 四层全链路（AXS/编译/播放器/预览/图层下拉）；内容包补夜间巷口、雨夜站台事件 CG、中景低雾、前景雨幕/浮尘（目录 36 项）；截图 `docs/screenshots/a2-layered-stage.png`、`a2-cg-layer.png`、`a2-asset-library-layers.png` |
| ✅ A3 | 音频包与混音 v1 | BGM/Ambience/SE 总线；淡入淡出/ducking；循环点/响度 | 已完成：音乐/环境/音效/语音四总线，剪辑台「总线混音」按作品存、播放器同源；新增原创「雨夜·轻钢琴」组（雨声 + 钢琴）与黄铜铃配合成场；语音让音乐到 35%、环境到 70%；`audioMix`/`audioCatalog` 判据 + E67；截图 `docs/screenshots/a3-audio-mixer.png` |
| ✅ A4 | AXS 资产语义 | ID 引用、分层/ambience/duck/效果参数；旧路径兼容；补全 | 已完成：`@bg bg:echo/exterior` / `@bg overlay:fog` / `@bgm audio-group:<id>` / `@se audio-se:<id>` 在舞台折叠时解析；省略 `layer` 用素材自带图层；新增 `@ambience` 独立环境声层（`volume=` 参数，`none` 停止）；素材库插入写入同一套目录 id；AXS 补全加入目录 id；旧 `/media`、`assets/`、`group:` 路径原样兼容。判据：`assetRefs`/`stage` 单测、AXS 往返、后端编译测试、E68；截图 `docs/screenshots/a4-asset-ids.png` |
| ⏸ A5 | 官方核心包 v1 | Core Essentials 视觉/音频/UI；许可证与归属台账 | 待重定义：官方包如何组成、如何展现（见 [产品方向 §8](PLAN-product-direction.md)）；三个问题拍板前不扩官方素材规模 |
| A6 | 题材/风格包与 QA | 悬疑/科幻/恐怖/校园包；UI 皮肤；内容提示 | 依赖 A5 的包结构；每个题材包可独立组合出代表场景；资产审核与体积达标 |
| A7 | 地图与世界志视觉包（候选） | 底图、地标图标、锁定雾、路线样式；随 V16/V17 | 依赖 A5；一张世界图 + 一张区域图可直接组合出「回声港」示例 |
| 研究候选 | 3D 中性素体 / 三渲二 / 姿势提示词包 | 3D 源 + 2D 输出 + AI 参考图 + 提示词配方 | 先 Gate 0R 小样，不排期；见 [研究记录](RESEARCH-pose-reference-pack.md) |

---

## 9. 验收指标

- **创作效率**：从空工程到可试玩场景 ≤ 10 分钟；插入背景/音频 ≤ 3 次操作。
- **覆盖度**：核心包覆盖 6 种常见题材的基础画面/情绪；每题材至少 1 套 UI + 3 首 BGM + 10 个 SFX。
- **质量**：循环无爆音；BGM 响度统一（约 −18 LUFS）；透明图无绿边；分层锚点一致；移动端不溢出。
- **性能**：首屏不预载全部包；媒体按需加载；单包体积预算明确；离线可用。
- **合规**：每个官方资产有 license/attribution；包内无第三方不可再分发素材。

---

## 10. 风险与对策

| 风险 | 对策 |
| --- | --- |
| 资产范围失控 | 先 Core Essentials，再做题材包；每包有明确清单与验收 |
| 风格不统一 | 统一色彩/线宽/分辨率/命名；官方包做风格指南与审核 |
| 音频版权 | 只用原创/委托/CC0；逐项登记许可证与来源 |
| 包体积膨胀 | 格式压缩、按需加载、可选包、体积预算 |
| AXS 破坏兼容 | 新语义为增量；旧路径/旧语法继续通过；格式化幂等 |
| 效果过度 | 默认素雅；强风格效果 opt-in；内容提示与安全模式 |

---

## 11. 立即执行建议

1. 完成 V13 的逐层混音（把预混组拆成可调层）与波形。
2. 做 A1 资产目录与浏览器；先把现有 21 个媒体文件纳入统一 metadata。
3. 生成 Core Essentials 的第一批：10 背景变体、UI 套件、8 BGM、6 环境、30 SFX。
4. 在剪辑台接 A2/A3：背景分层、音频总线、ducking。
5. 最后做题材包与许可证台账。

---

## 12. 调研来源

- [Steins;Gate (visual novel) — Science Adventure Wiki](https://scienceadventure.wiki.gg/wiki/Steins;Gate_(visual_novel))
- [Zero Escape: Virtue's Last Reward — Wikipedia](https://en.wikipedia.org/wiki/Zero_Escape:_Virtue%27s_Last_Reward)
- [Music of the Danganronpa series — Wikipedia](https://en.wikipedia.org/wiki/Music_of_the_Danganronpa_series)
- [Saya no Uta: The Song of Saya — Wikipedia](https://en.wikipedia.org/wiki/Saya_no_Uta:_The_Song_of_Saya)
- [The Semiotics of Psychological Horror in Doki Doki Literature Club](https://www.monmouth.edu/parentdocuments/wp-content/uploads/sites/805/2024/04/Mautone-NJCEA-paper.pdf)
- [Ren'Py Layered Images](https://www.renpy.org/doc/html/layeredimage.html)
- [Ren'Py Audio](https://www.renpy.org/doc/html/audio.html)
- [Ren'Py Transitions](https://www.renpy.org/doc/html/transitions.html)
- [Naninovel Backgrounds (layered backgrounds)](https://naninovel.com/guide/backgrounds)
- [Naninovel Audio](https://naninovel.com/guide/audio)
- [Design With Music In Mind: Adaptive Audio for Game Designers](https://www.gamedeveloper.com/audio/design-with-music-in-mind-a-guide-to-adaptive-audio-for-game-designers)
- [Game Audio: Middleware, Mixing and Adaptive Music](https://www.softsapien.com/blog/game-audio-middleware-mixing-adaptive-music/)
- [Types of Game Sound — Champlain](https://www.champlain.edu/blog/stories/types-of-game-sound-design/)
- [Hana 声效设计 Devblog（分类：SFX / Ambience / Foley 等）](https://playhana.com/zh-Hans/devblog/sound-design)
- [OpenGameArt CC0 Sound Effects](https://opengameart.org/content/cc0-sound-effects)
- [Pixabay CC0 Sound Effects](https://pixabay.com/sound-effects/search/cc0/)
- [Recommended Free Assets for Visual Novels — RouteVN](https://routevn.com/en/blog/recommended-free-assets-for-visual-novels/)