# 序 · 雨夜
@bg /media/scenes/harbor-platform-rain.jpg
@bgm group:rain-night loop
\三年前的雨夜，交汇港的站台上只有一个人。
\你没有回头。身后的铃声，被雨声吞掉了。
-> 开始

# 开始
@bg /media/scenes/echo-shop-exterior.jpg
@se /media/audio/bell.mp3
\雨停后的旧城区泛着潮光，门边的黄铜铃还挂着水汽。
\你推了推「回声」的门，铃铛轻轻响了一声。
晏纱: 欢迎光临……是要修东西吗？
> 走进店里 -> 店内
> 站在门口先看看 -> 门外

# 门外
\你把伞收好。柜台后的灯替你亮着。
-> 店内

# 店内
@bg /media/scenes/echo-shop-interior.jpg
@bgm group:shop-warm loop
@transition dissolve 500
@show 晏纱 neutral center
晏纱: 旧物能修好，但不一定修得回原样。你想好了再说。
> 把三年前的票根递给她 -> 票根
> 先看看柜台上的旧物 -> 柜台

# 票根
@bg /media/scenes/echo-shop-counter.jpg
@bgm group:memory-static loop
@fx flash 280
晏纱: 这张票根……三年前的港口。
晏纱: 你还留着它。
\她从票夹旁取出一盘受潮的录音带，磁带边缘已经泛白。
> 请她修复这盘录音带 -> 修复
> 说改天再来 -> 道别

# 柜台
@bg /media/scenes/echo-shop-counter.jpg
\柜台上摆着修到一半的收音机；一把旧钥匙和黄铜铃收在票夹旁。
晏纱: 铃铛和钥匙不卖。它们是这家店起火那天，我抢出来的东西。
> 把票根递给她 -> 票根
> 问铃铛为什么留着 -> 铃铛

# 铃铛
@bg /media/scenes/echo-shop-interior.jpg
@se /media/audio/bell.mp3
@camera shake 4
晏纱: 因为听见它响，我就知道，还有人会推门进来。
@hide 晏纱
\她把铃铛放回柜台，声音很轻。
-> 票根

# 修复 [ending: 回声再启]
@bg /media/scenes/echo-shop-interior.jpg
@transition iris 700
@camera zoom 1.06
@fx letterbox
@show 晏纱 neutral center
晏纱: 修好它要一点时间。你可以在店里等。
\唱针落下，三年前的雨声从录音带里重新响起来。
晏纱: ……这一次，我会替你收着。

# 道别 [ending: 未完的约定]
@bg /media/scenes/echo-shop-exterior.jpg
@bgm group:rain-night loop
@hide 晏纱
\你推门离开，黄铜铃在身后轻轻响了一声。
\有些旧物，可以下次再修。
