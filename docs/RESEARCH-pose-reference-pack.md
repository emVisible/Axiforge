# 3D 中性素体、三渲二与姿势提示词包：调研与落地边界

> 状态：研究记录（2026-12-01），不是实现承诺，不改变当前 V22 排期。
> 关联：[资产系统](PLAN-visual-audio-assets.md)、[ADR-033 呈现层](ADR/033-narrative-presentation-modalities.md)、ADR-031 反 AI 工作台。
> 结论先行：这个方向有真实需求，但市场已经拥挤；Axiforge 的机会不在“再做一个姿势库”，而在**把 3D 中性素体作为源数据，离线产出 2D 三渲二、AI 参考图和可复现的提示词配方**。

## 0. 结论

1. **需求存在，但不是空白市场。** 姿势参考工具已有免费与付费用户；面向 AI 的姿势图库也已经出现，并且做到 280 套姿势、5 个候选机位、线稿/白模/深度/法线多层次交付。[Shisei](https://github.com/wquguru/shisei) 与 [PoseMy.Art](https://posemy.art/pricing/) 分别证明“免费参考库”和“付费姿势工具”都有受众。
2. **Axiforge 应该做“参考包 / Reference Lab”，不是工作台 AI。** 3D 素体、姿势、机位、2D 渲染和提示词都是离线资产；工作台只负责浏览、预览、下载/复制，不调用 AI，也不把 3D 引擎塞进核心。
3. **三渲二可以做得干净，但“很好”不是换一个 shader 就自动发生。** 线宽、阴影色阶、轮廓、脸/手/头发的造型，以及镜头和姿态控制才是质量上限；中性素体尤其容易变成“灰色人体模型”。需要风格化素体和明确的美术规范。
4. **2D 与 3D 应该共用同一套姿势/机位数据，而不是两套内容。** 3D 是源，2D 和 AI 参考图是离线产物；第一版不需要运行时 3D。
5. **先做小样，不直接做完整官方包。** 建议 1 个风格化中性素体 × 6 个姿势 × 3 个机位 × 3 种输出，找 3–5 位真实创作者验证时间、可用性和偏好，再决定是否进入 A5/A8 资产包。

### 0.1 本轮已补的首个底座

- [中性素体基础包 v0.1](../content/reference/neutral-base-v0.1/README.md)：6 个基础姿势规格、3 个正交机位、风格/调色板、提示词配方、四视图概念图。
- 已补 A-Pose 技术小样：`source/neutral-base-a.blend`（Blender Studio CC0 `GEO-body_male_stylized` 衍生）+ 3 个 clay/描边渲染；Blender 4.4.1 本机可用。
- 绑定验证结果：Rigify 自动权重能生成 159 个顶点组，但抬臂测试肩部明显塌陷，不合格；没有把绑定小样放进成品。Blender Studio 也明确这套拓扑不优先为绑定优化。
- 明确未完成：没有可发布绑定/姿势预设、没有服装几何、没有深度/法线/OpenPose；三渲二颜色稿在 EEVEE Next 的 Shader to RGB 下过曝，已删除坏图。AI 四视图仍只是视觉方向，不是 3D 源。
- 下一步不是继续生成更多 AI 图，而是先决定体型（male/female/A-B）、换 rig-ready 网格或做正式权重、完成一个姿势的 toon 色稿，再扩 6×3。

## 1. 证据口径

本文把证据分成三档，避免把营销页和社区吐槽当成产品事实：

- **A：官方文档、同行评审论文、厂商公开技术演讲。**
- **B：产品公开页面、项目仓库与作者文章；能核对功能、价格、许可证，但效果仍可能来自作者自述。**
- **C：Reddit、App Store 评价等社区反馈；用于发现痛点和语言，不作为市场规模的证明。**

“三渲二”在本文指用 3D 几何/材质/渲染得到接近 2D 手绘的线、色块和阴影；不把 AI 生成的“伪三渲二参考图”当成真实 3D 一致性。

## 2. 市场与竞品：已经有人在解决“姿势”，但还没解决“可复现的角色参考包”

### 2.1 PoseMy.Art：付费姿势工具，证明有人愿意为“快速摆姿势”付费

PoseMy.Art 的公开定价页给出一组很有用的市场信号：

- 免费版：基础模型、反向动力学、可调相机、方向光、导出 OpenPose。
- Pro：约 $15/月、$69/年、限时终身 $99.99–$149；列出 6300+ 姿势、5600+ 预制场景、2400+ 动画、手部库、动漫/动物/写实模型、道具库、导出 `.obj`。
- 页面明确写着“不用 AI”，并给出漫画作者、 hobby artist 等用户证言；官方 FAQ 还写明应用**离线不可用**。

这说明两件事：姿势/场景/手部确实是付费点；而 Axiforge 的“本地优先、离线可用”是差异化，不是附属卖点。证言是厂商自述（B），不能当成独立用户研究。

### 2.2 Shisei：AI 参考图库已经存在，而且把“缺失”做成了产品事实

[Shisei](https://github.com/wquguru/shisei) 是一个面向 AI 绘图的 CC0 姿势参考库。作者文章的核对口径（B，含仓库数据）是：

- 288 条姿势记录，280 条至少有一个可用线稿视角；5 个候选机位，共 1,212 个通过质检的线稿视角。
- 另有 89 张照片风格图，以及 944 组白模/深度/法线配套图。
- 线稿、照片、白模、深度、法线分别面向“普通参考 / 构图 / 体块 / Depth 条件 / Normal 条件”。线稿不是 OpenPose 骨骼文件，不能直接互换。
- 白模/深度/法线来自图像生成或估计（文章列出 Qwen-Image-Edit、Depth Anything、Marigold），**不是标定过的 3D 扫描或统一人体网格**；缺失机位保留为空，不用坏图补位。
- 图片 CC0、代码 Apache-2.0，但姿势目录来源有单独的 NOTICE；许可证分层不能混成一句话。

这组数据对 Axiforge 很关键：它证明“给 AI 一张姿势参考图，比反复描述动作更直接”是真实工作流；同时暴露了 AI 参考库的短板——**没有可编辑骨架、没有严格多视角几何一致性、复杂遮挡和手部会被生成模型继承和放大**。

### 2.3 VRoid Studio：快速做动漫角色，不等于高质量中性素体

VRoid Studio 的卖点是免费、快速、动漫风格、可摆姿势和 Photo Booth。官方 posing 文档说明了姿势保存/上传能力（A/B）。但 2025 年 CHI 的 VTuber 研究论文引用了用户的原话：“All VRoid avatars look the same since the customization options for the body, face, eyes, nose, and mouth are limited”，并指出快速手部动作追踪等限制（A，论文；具体体验仍需自己验证）。

对 Axiforge 的启示：

- 免费、开箱可用的 3D 角色会快速吸引人，但“素体”如果只是通用 VRoid，很容易看起来像同一批人。
- 风格化中性素体需要自己的比例、轮廓、手/脚/头形和线条策略，不能只靠预设。
- VRoid 官方指南允许对官方 mesh/texture/preset 做商业使用（A，需按官方条款复核），但 VRM 文件本身还带 avatar 使用许可；许可证必须逐层登记。

### 2.4 Clip Studio / Magic Poser：姿势工具的真实摩擦是“关节、速度和收费”

社区反馈（C，只见搜索摘要和商店评论，未做独立访谈）：

- Clip Studio 的 3D 素材被部分用户认为“关节在极端姿势下会断”“自定义摆姿势麻烦”“高模在低端 GPU 上卡”。
- Magic Poser 有用户抱怨订阅/定价；App Store 评价摘要既有“Pro 一次性 $9.99 很值”，也有“对定价失望”的强烈反馈。

这些不是统计结论，但给出了体验底线：**姿势要快、关节要干净、不要用付费墙打断创作**。Axiforge 不应把“完整姿势库”做成另一个需要长期订阅的独立工具。

### 2.5 Guilty Gear Xrd：高端三渲二是美术 + 技术 R&D，不是通用 shader

Arc System Works 的 GDC 2015 演讲把 Guilty Gear Xrd 描述为“在完整 3D 框架里重建经典 2D 格斗游戏，同时保留 2D 魅力”，并明确谈到艺术决策与编程 R&D（A）。这支持一个保守结论：

- 高端“像手绘”的效果需要定制网格/法线、轮廓、镜头、动画和手修；
- 中性素体 + 通用 toon shader 可以做出干净资产，但不能自动达到 Guilty Gear、Genshin 级别的角色表现；
- 如果目标是“给创作者一个可用的参考包”，不必追求游戏级演出；如果目标是“官方角色级三渲二”，需要单独的美术与技术 Gate。

## 3. 技术可行性：三条路线，不要混成一条

### 路线 A：真实 3D 素体 + 离线 NPR 渲染

- 基础：一个有骨架、可摆姿势的 GLB/VRM 中性素体；姿势和机位存为数据。
- 渲染：Blender headless（Eevee/Cycles）或等价离线管线；色阶/阴影色带、边缘光、反向外壳或 Freestyle/Line Art 描边；透明 4K PNG。
- 优点：几何一致，多机位可复现；可导出 `.glb` 给 3D 用户；线稿/深度/法线可以从真实几何产生。
- 代价：素体、绑定、权重、服装/手部、线条和材质都要维护；风格化中性素体也需要美术设计，不是免费。
- 官方文档依据：Blender Freestyle 是基于边缘/Z 深度的 NPR 线条渲染引擎，可做线稿但不会替你做艺术判断（A）。

### 路线 B：AI 生成姿势参考图库（Shisei 路线）

- 优点：出图快、风格吸引人、成本可能低于完整 3D 资产；可直接给不装 3D 工具的插画师使用。
- 缺点：没有真实骨架；多视角只是图像对齐，不是严格 3D 一致；机位可能缺失；手、遮挡、解剖错误会被下游模型继承；许可证与生成工具条款要分开处理。
- 适合：快速扩展“姿势数量”，不适合作为“精确 3D 素体”的替代。

### 路线 C：混合路线（建议 Axiforge 采用）

1. **3D 中性素体是源数据**：姿势、机位、比例、灯光只维护一份。
2. **离线渲染 2D 资产**：清洁三渲二 PNG（颜色/线稿）与 AI 参考图（深度/法线/OpenPose），从同一姿势/机位生成。
3. **提示词配方是独立文本资产**：按姿势/机位/光照/负面词拆分，标注模型相关性，不承诺“官方画风”。
4. **AI 不在工作台里运行**：创作者把参考图/提示词带到外部工具；Axiforge 不收集、不上传、不代生成。
5. **3D 文件是可下载源**，不是第一版运行时依赖；未来若做 3D 舞台，按 ADR-033 的懒加载 renderer 处理。

### 3.1 质量边界要提前说清

- **素体不是角色**：中性素体解决比例/姿势/镜头，不解决“这个角色为什么好看”。如果要风格化，必须做一版有轮廓、有手/脚/头发处理的美术素体，而不是默认灰色 mannequin。
- **三渲二不是一键**：线宽随镜头、遮挡、材质变化；阴影阈值、边缘光、脸部（如果做脸）都要单独调。中性素体可以做得“干净”，但不应承诺“Genshin 级”。
- **多视角不等于身份一致**：Shisei 的作者明确指出，多个机位能统一制作意图，但角色长相、身体比例、服装连续性仍取决于模型与身份参考机制；不能承诺自动生成完全一致的角色转面图。
- **手部是高风险区**：VRoid 研究提到快速手部动作的限制；Clip Studio 社区也反复提到关节/手部问题。第一版必须把“手部姿势”单列，不可用坏手图充数。

## 4. 用户实际会怎么用

### 4.1 参考图到 AI 出图（已存在的工作流）

Shisei 总结的流程是：

1. 选姿势与可用机位，下载需要的图。
2. 上传给支持参考图的绘图工具，明确“保留动作/机位”，把身份、服装、背景交给其他条件。
3. 检查裁切、长宽比、参考强度；线稿 ≠ OpenPose，深度/法线要匹配模型与节点。
4. 检查手指、关节、肢体数量、重心、遮挡；先改一个输入再判断问题来源。
5. 保存姿势 ID、机位、格式、提示词、模型版本和参数，方便复现。

这说明 Axiforge 的“提示词包”不能只是一段漂亮文案；它需要有**输入条件、机位、负面词、模型边界和复现记录**。

### 4.2 Axiforge 中的建议流程

- **入口**：资产库新增「参考姿势 / Reference Lab」页，和声音库、角色素材并列；不放进世界/地图，也不塞进角色创建器的第一阶段。
- **选择**：素体版本 → 姿势 → 机位 → 输出类型（清洁三渲二 / 线稿 / 深度 / 法线 / OpenPose / `.glb`）。
- **预览**：先给缩略图/对照表，不要求用户装 Blender；需要 3D 预览时再按 ADR-033 懒加载，不在首屏加 Three.js。
- **带走**：下载 2D/3D 文件；复制提示词配方；导出 manifest（姿势 ID、机位、许可证、版本）。
- **回到项目**：2D 输出可以作为角色/场景参考或素材；3D 文件用于外部 Blender/引擎。第一版不做“自动变成运行时角色”。
- **不假装**：不提供“一键官方画风”，不把 AI 输出标成官方正典；可选晏纱皮肤明确标为非正典参考。

## 5. 放在 Axiforge 的哪个模块

**结论：属于资产系统里的“参考包/创作工具”，不属于世界容器，也不属于运行时 3D 舞台。**

- **资产层**：新增 `ReferencePack` / `PosePreset` / `CameraPreset` / `RenderVariant` / `PromptRecipe` 的静态 manifest；官方包只读，输出文件由创作者自己保存。
- **UI 层**：资产库的「参考」页；不进入 AXS 语法，不改变剧本 IR；不需要新运行时状态。
- **角色层**：角色卡继续管正式立绘/表情；参考包不写进角色正典字段，避免把“参考素材”变成“角色资产”的伪数据。
- **3D 层**：若未来做 3D 舞台，仍按 ADR-033 的 `StageRenderer` 边界；参考包先只提供 `.glb` 下载，不把 Three.js 变成核心依赖。
- **A5/A8**：A5 官方核心包定义仍暂停；这个方向应作为 **A5 之后的 A8 候选**（或 A5 的“Reference Pack”子类），先验证包粒度、启用方式和是否随应用分发，再扩素材规模。

数据形状（研究建议，不是已定 schema）：

```text
ReferencePack
  id, title, version, license, attribution
  baseBody: { file, rig, proportions, tags }
  poses: [{ id, name, thumb, bones/params }]
  cameras: [{ id, lens, angle, framing }]
  renders: [{ poseId, cameraId, kind: color|line|depth|normal|openpose, file }]
  recipes: [{ poseId, cameraId, prompt, negative, modelNotes }]
```

这可以让 2D、3D、AI 三种用户共享同一套选择，而不是维护三份内容。

## 6. 风险与不做的部分

- **免费替代很强**：Shisei 免费 CC0、PoseMy 免费层与低价终身；Axiforge 不能只靠“有姿势”收费，必须有官方世界/角色/叙事上下文或更好的工作流。
- **AI 一致性不保证**：ControlNet OpenPose/Depth 仍可能改脸、改比例；社区讨论里常见的结论是需要身份参考、局部重绘和多轮修正，而不是一次成功（C）。[相关讨论](https://www.reddit.com/r/StableDiffusion/comments/13ifnln/character_consistency_seems_to_deteriorate_when/)
- **许可证复杂**：图片、代码、3D 模型、VRM avatar 许可、生成工具条款是不同层；官方包必须逐项登记，不把 CC0 扩大成“所有生成结果都无限制”。
- **包体积/性能**：3D 文件、4K 图、多格式地图会让包迅速膨胀；第一版应按需下载、分层打包，不把全部资产塞进首屏。
- **内容边界**：姿势库容易滑向成人/ suggestive 内容；若做，需要分级、默认模糊与独立开关，不能只靠命名分类。
- **不要做**：工作台内 AI 生成、3D 游戏引擎、自由飞行/物理/战斗、自动“角色一致性保证”、未经审核的 AI 图像批量充数。

## 7. Gate 0R：先验证，不先做完整包

**小样**：1 个风格化中性素体 × 6 个姿势 × 3 个机位 × 2 条输出路线（真实 3D NPR / AI 生成参考图），另出深度、法线、OpenPose、提示词配方。

**参与者**：3–5 位真实创作者（至少 2 位插画/漫画，1 位 AI 绘图用户，1 位 3D 初学者）。不做“朋友点赞”，只记录任务与产物。

**任务与指标**：

1. 从打开参考库到拿到可用参考图/3D 文件 ≤ 10 分钟。
2. 同一姿势的三个机位能被参与者认成同一姿势；手部/遮挡可接受。
3. 用参考图在外部 AI 工具生成一张图，姿势遵循度可被参与者接受；记录需要几次修正。
4. 与纯文字提示相比，参与者是否更愿意复用该参考包。
5. 包体积、下载/解压时间、许可证是否看得懂。
6. 至少 4/5 参与者在“会再次使用”上给肯定，且没有 P0 阻碍。

**Kill criteria**：参与者更愿意直接用文字/现成免费图库；3D 素体明显比 Shisei/PoseMy 免费层更差；三渲二输出仍需大量手修导致时间不省；许可证无法解释清楚。任一成立就停，不扩成官方包。

## 8. 建议

- **做，但排在 A5 包定义之后，作为 A8 研究候选**；不打断当前 V22 读者状态/地图主线。
- 第一版只做**离线参考包**：3D 源 + 2D 三渲二 + AI 参考图 + 提示词配方；不做运行时 3D、不做工作台 AI。
- 素体先做**风格化中性体**，不做晏纱本体；可选晏纱皮肤只作为非正典参考，不能替换现有 2D 视觉主档。
- 用 6×3 小样验证，不先承诺“Genshin/Guilty Gear 级”；高端三渲二另立美术 Gate。
- 如果小样通过，再决定是否进入 A5/A8、是否随应用分发、是否收费/免费。

## 9. 来源

- [Shisei: An Open Pose Reference Library for AI Art](https://blog.mushroom.cv/blog/shisei-ai-pose-reference-library/)（B；数量、格式、许可证与边界；2026-11-04）
- [Shisei GitHub repository](https://github.com/wquguru/shisei)（B；README、目录、许可证）
- [PoseMy.Art Pricing](https://posemy.art/pricing/)（B；订阅/终身价格、功能、离线限制、官方用户证言）
- [PoseMy.Art](https://posemy.art/)（B；产品定位）
- [VRoid Studio Guidelines](https://vroid.com/en/studio/guidelines)（A；官方使用条款；抓取时被 403，引用其公开条款摘要）
- [VRoid Studio posing FAQ](https://vroid.pixiv.help/hc/en-us/articles/21044295117721-How-to-use-the-posing-feature)（A；姿势/保存/上传能力）
- [VTuber's Atelier: The Design Space, Challenges, and Opportunities for VTubing](https://arxiv.org/html/2503.00842v1)（A；VRoid 定制与手部限制的用户原话）
- [GuiltyGearXrd's Art Style: The X Factor Between 2D and 3D](https://www.gdcvault.com/play/1022031/GuiltyGearXrd-s-Art-Style-The)（A；GDC 2015 技术演讲摘要）
- [Blender Freestyle Manual](https://docs.blender.org/manual/en/latest/render/freestyle/index.html)（A；边缘/Z 深度 NPR 线条渲染）
- [ComfyUI Pose ControlNet tutorial](https://docs.comfy.org/tutorials/controlnet/pose-controlnet-2-pass)（B；OpenPose 与两段式工作流）
- [ControlNet: A Complete Guide](https://stable-diffusion-art.com/controlnet/)（B；OpenPose/Depth/Normal 的条件用途）
- [Character consistency with ControlNet discussion](https://www.reddit.com/r/StableDiffusion/comments/13ifnln/character_consistency_seems_to_deteriorate_when/)（C；身份/脸部漂移的社区反馈）
- [Clip Studio 3D references discussion](https://www.reddit.com/r/ClipStudio/comments/1jxlvc0/how_good_is_clip_studios_3d_models_for_using_as/)（C；关节/摆姿势/性能反馈）
- [Magic Poser App Store reviews](https://apps.apple.com/au/app/1141755970?see-all=reviews&platform=iphone)（C；定价与使用体验的商店评价摘要）
- [Wacom: The best free pose reference resources for artists in 2026](https://community.wacom.com/en-us/the-best-free-pose-reference-resources/)（B；姿势资源生态）
- [Shisei generation notes](https://github.com/wquguru/shisei/blob/main/docs/GENERATION.md)（B；白模/深度/法线的生成方式与限制）
- [Shisei image license](https://github.com/wquguru/shisei/blob/main/LICENSE-images)（B；图片 CC0 与边界）
