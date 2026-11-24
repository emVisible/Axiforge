# 测试剧本：雨夜站台

这是一份**能直接跑**的 AXS 剧本，用途不是好看，是**把语法逐条走一遍**。它覆盖了 AXS 目前支持的每一类写法：标题注解、对白与表情、旁白与转义、选项与跳转、全部演出指令、五个状态族、七个条件运算符、`&&` 组合、三类字面量、同名 Beat 消歧。

用法：

1. 新建一个剧本；
2. 进「剧本」模式，全选删空，把下面整段粘进去（代码块右上角有复制按钮）；
3. 按 `⌘S` 保存；
4. 点「试玩」，按下面「三条验收路线」各走一遍。

**这份剧本在解析器上是 0 error、0 warning**。如果你粘进去看到诊断，说明复制时漏行或混进了全角字符。

---

## 覆盖清单

| 语法点 | 出现在 |
|---|---|
| `#` 一级标题 / `##` 二级标题 | 第一拍 / 「旧账」 |
| `@stage(...)` | 站台、检票口、唱片店、街道 |
| `[key: ...]` | 每一拍 |
| `[ending: ...]` | 「天亮之前」「独自回家」 |
| `[if: ...]` | 「检票口」「旧账」 |
| 对白 / 带表情对白 | 全篇 |
| 旁白 / 全角冒号旁白 / `\` 强制旁白 | 站台、唱片店、街道 |
| 注释 `//` | 文件头 |
| 选项（带目标 / 不带目标） | 站台、检票口、唱片店 |
| 无条件跳转 | 推伞、沉默、收票等 |
| 同名 Beat 与 `回响-2` | 唱片店的两个分支 |
| `@bg` `@bgm` `@se` `@voice` | 全篇 |
| `@wait` | 站台、唱片店、天亮之前 |
| `@transition` 四种 | fade / dissolve / wipe / cut 各至少一次 |
| `@fx` 五种 | rain / sakura / flash / snow / none |
| `@camera` 四种 | zoom / pan / shake / reset |
| `@show` 三种位置 / `@hide` / `@move` | 全篇 |
| `@flag` `@memory` `@state` `@relation` `@codex` | 全篇 |
| `==` `!=` `>` `<` `>=` `<=` `contains` | 「检票口」「旧账」 |
| `&&` 组合 | 「旧账」 |
| 布尔 / 数字 / 字符串 / 裸词 / null | 全篇 |

---

## 剧本本体

```axs
// ============================================================
// 晏纱 · 雨夜站台（AXS 全语法测试剧本）
// 覆盖：标题注解 / 对白 / 旁白 / 选项 / 跳转 / 全部演出指令 /
//       五个状态族 / 七个运算符 / && 组合 / 五类字面量 / 同名 Beat
// 直接整段复制进「剧本」模式即可试玩。
// ============================================================

# 站台 @stage(雨夜站台) [key: platform]
@bg platform_rain
@bgm rain_loop loop
@fx rain
@transition fade 600
@wait 400
末班车还有七分钟。雨把站台的灯拉成一条一条的，像谁把光揉皱了又摊开。
@show 晏纱 calm center
晏纱: 你来了。
晏纱(smile): 我还以为，你不会来。
她把伞往你这边偏了一点，自己的肩膀露在雨里，深色的外套上很快洇出一片更深的颜色。
> 把伞推回去 -> 推伞
> 什么都不说 -> 沉默
> 转身走进雨里 -> 离开

# 推伞 [key: push_umbrella]
@flag stayed = true
@memory warmth = 1
@state 晏纱.mood = shy
@show 晏纱 shy left
@camera zoom 1.12
伞柄在你手心里转了一下，两个人的距离被迫缩短了半步。
晏纱(shy): ……你干嘛。
你: 你肩膀湿了。
@camera reset
@move 晏纱 center
她没再说话，但伞没有偏回去。雨声忽然显得很大。
-> 检票口

# 沉默 [key: silence]
@flag stayed = true
@memory warmth = 0
@state 晏纱.mood = calm
@camera zoom 1.05
你们并排站着，谁也没看谁。雨水顺着站台的边缘连成一道帘子。
晏纱: 你还是老样子。
@camera reset
-> 检票口

# 离开 [key: leave]
@flag stayed = false
@memory warmth = -1
@se footsteps_wet
@voice yansha_breath
你没有回头。身后的伞声响了一下，又停了，像一句没说完的话被咽回去。
@hide 晏纱
@fx none
@transition cut
-> 独自回家

# 检票口 @stage(雨夜站台) [key: gate] [if: flag.stayed == true]
@bg gate_night
@bgm platform_hum
@transition wipe 500
闸机亮着红灯。她把票递过来，指尖是凉的，指甲边缘有一点洗不掉的墨。
@show 晏纱 calm right
晏纱: 你的那张，我替你收了三年。
@flag has_ticket = true
@relation 晏纱.玩家.trust = high
@codex 晏纱.trust = high
@memory years = 3
> 收下 -> 收票
> 问她为什么 -> 追问

# 收票
@state 晏纱.mood = relieved
@show 晏纱 smile left
那张票被折过很多次，折痕正好落在日期上。
晏纱(smile): 那就别再弄丢了。
-> 旧账

## 旧账 @stage(唱片店) [key: old_score] [if: memory.years >= 3 && memory.years > 2 && memory.years < 100 && memory.warmth <= 10 && flag.has_ticket != false && codex.晏纱.trust contains high]
@bg shop_warm
@camera pan
她忽然提起三年前的很多细节：那天的雨、末班车、你落在座位上的伞。
晏纱: 你记性真差。
@memory talked_old_days = true
-> 唱片店

# 追问
@state 晏纱.mood = nervous
@show 晏纱 nervous center
晏纱: 因为我觉得，你总有一天会回来。
@memory asked_why = true
@codex 晏纱.patience = high
她说完就低下头，鞋尖在地砖缝上蹭了两下。
-> 唱片店

# 唱片店 @stage(旧唱片店) [key: shop]
@bg shop_warm
@bgm vinyl_crackle loop
@fx sakura
@transition dissolve 900
@wait 300
店里的暖气把雨气烘成一层薄雾。她在翻一只没有封套的唱片，指尖沿着边缘慢慢摸过去。
@show 晏纱 calm left
@move 晏纱 right
晏纱: 这张，你走的那年放的。
旁白：她说的「那年」，其实已经是三年前了。
\注意: 上面这句是整行旁白，不是说话人。
> 放来听听 -> 回响
> 说太晚了 -> 回响-2

# 回响
@se needle_drop
@voice vinyl_hiss
@fx flash 240
唱针落下去，先是沙沙声，然后是一段很慢的钢琴。
@memory heard_song = true
@flag song_played = true
@camera shake
@camera reset
晏纱: 你看，它还记得。
-> 天亮之前

# 回响
@bgm none
@fx none
@transition cut
唱片没有放。她把封套合上，放回架子里，动作很轻。
@state 晏纱.mood = disappointed
@memory heard_song = false
-> 天亮之前

# 天亮之前 @stage(街道) [key: dawn] [ending: 天亮之前]
@bg street_dawn
@bgm dawn_theme
@fx snow
@transition fade 1200
@wait 600
雨停的时候天已经快亮了。她把伞收起来，抖掉上面的水，水珠在路灯下亮了一下就不见了。
@show 晏纱 calm center
晏纱: 下次别迟到了。
@camera zoom 1.08
你: 嗯。
@camera reset
@fx none
@transition fade 800
@hide 晏纱
你们在路口分开。她走了几步，回头看了一眼，又很快转回去。
@flag nothing = null
@memory note = "记得带伞"
@codex 晏纱.last_seen = 天亮之前

# 独自回家 @stage(街道) [key: alone] [ending: 末班车]
@bg street_night
@bgm night_walk
@fx none
@transition fade 900
@memory warmth = -1
@flag stayed = false
雨还在下。你走到家的时候，鞋里全是水，袜子在脚趾间发出难听的声音。
手机在口袋里亮了一下，是她发来的四个字：到家说一声。
你盯着那四个字看了很久，最后把手机扣在桌上。
```

---

## 三条验收路线

### 路线 A：推伞 → 收票 → 旧账 → 放唱片 → 天亮

- 第二拍应看到立绘从中间移到左边（`@show ... left`），镜头轻微推近（zoom 1.12），对白后立绘回中（`@move ... center`）。
- 检票口应能进（`flag.stayed == true`）；收票后进「旧账」——这一拍的条件同时用到 `>=` `>` `<` `<=` `!=` `contains`，全部满足才会进，进不去说明条件求值有问题。
- 「旧账」里 `@camera pan` 是无操作（已知边界），画面不会平移。
- 唱片店有樱花粒子（`@fx sakura`）；选「放来听听」后闪白（`@fx flash 240`）+ 镜头抖动（`@camera shake`）。
- 结局是「天亮之前」，有雪粒子，最后立绘消失。

### 路线 B：沉默 → 追问 → 不放唱片 → 天亮

- 同一拍里 `warmth` 被写成 0（不是 1），`旧账` 的条件仍然满足（`<= 10`、`!= false`），应当能进。
- 「追问」写入 `codex.晏纱.patience`；`旧账` 的 `contains high` 读的是 `trust`，不读 `patience`，所以不受影响。
- 选「说太晚了」走到第二个同名「回响」（`回响-2`）：音乐被停掉（`@bgm none`）、粒子关闭（`@fx none`），没有闪白。
- 结局同上。

### 路线 C：转身离开 → 独自回家

- 「检票口」带 `[if: flag.stayed == true]`，`stayed` 是 false，这一拍**不应进入**——主线会直接走到「独自回家」。
- 这一路线只验证条件门与第二个结局。

---

## 对照检查点

| 你看的地方 | 应该看到 |
|---|---|
| 剧本面板顶部 | `12 个 Beat`（含两个同名「回响」）、边数 ≥ 12、**0 条提示** |
| 桥段列表 | 两行都叫「回响」，行号不同 |
| 结构视图 | 「检票口」节点有一条来自三条站台分支的汇聚边；「回响」是两个独立节点 |
| 试玩 · 站台 | 雨粒在动、背景是站台、立绘居中 |
| 试玩 · 离开 | 立绘消失、雨停（`@fx none`）、硬切（`transition cut`） |
| 试玩 · 天亮之前 | 结局标签「天亮之前」，读档面板不再提示「继续」 |
| 试玩 · 独自回家 | 结局标签「末班车」 |

---

## 改它

这份剧本刻意把每一类写法都放在**能被单独观察**的位置。想验证某个语法点，只改那一拍，不用管其余部分。例如：

- 把 `[if: flag.stayed == true]` 改成 `[if: flag.stayed != true]`，路线 A 就会进不去检票口——用来验证条件门真的在拦。
- 把 `@show 晏纱 calm right` 改成 `@show 晏纱 calm middle`，位置会落回中间——用来验证位置的兜底。
- 把 `回响-2` 改成 `回响`，会多出一条 warning（同名裸引用）——用来验证诊断。

---

## 下一步

- 语法细节：[语法参考](./axs-syntax.md)
- 指令参数：[演出指令参考](./axs-directives.md)
- 条件语义：[状态与条件](./axs-state.md)
