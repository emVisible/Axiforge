# 可嵌入分片与宿主接入

分片（Fragment）是一段自带入口与出口的叙事，可以完整播放，也可以嵌进别的网页或游戏。它不要求宿主也是一部视觉小说：宿主只认事件与出口，不读分片内部的 Beat。

当前工作台提供官方示例「旧店来信」：3 个出口、关系输入输出、一次约 3 分钟的试玩。

## 在沙盒里试

侧栏「更多 → 分片」打开 `/studio/fragment-sandbox`。

- `stage`：分片自己绘制背景、立绘、对话与选项；
- `overlay`：宿主提供画面，分片只出对话层；
- `headless`：分片完全不绘制，只输出事件流。

沙盒顶部可切换三种模式、重新开始、导入/导出分片包。「分片体检」会报告包体字节、预算、声明资产缺失与契约问题。演示分片可导出为 `.axiforge-fragment.json`，再原样导入；导入不会执行包内代码，也不发网络请求。

「宿主协议示例」打开 `/studio/fragment-host`：它用真实 iframe 承载分片，所有推进都经 `postMessage`，并演示检查点在刷新后的恢复。

## 宿主接入（Web）

分片页面通过 `postMessage` 接收命令，并发送事件；DOM `axiforge:fragment` 事件带同一份 payload。

消息信封：

```json
{
  "channel": "axiforge-fragment",
  "protocol": 1,
  "direction": "host-to-fragment",
  "fragmentId": "fragment:echo/letter",
  "command": { "type": "advance" }
}
```

宿主 → 分片：

| 命令 | 说明 |
| --- | --- |
| `start(options?)` | 幂等启动；`options` 可带 `mode` / `locale` / `volume` / `reducedMotion` |
| `resume(checkpoint, options?)` | 从 `state` 事件里的检查点恢复 |
| `advance()` | 越过当前台词或等待 |
| `choose(index)` | 选择当前选项 |
| `setMode(mode)` | 切换 `stage` / `overlay` / `headless` |
| `setEnvironment(environment)` | 运行中更新 locale / volume / reducedMotion |
| `close()` | 宿主关闭分片 |

分片 → 宿主：

| 事件 | 说明 |
| --- | --- |
| `ready` | 分片 id、版本、可用模式与能力 |
| `state` | 暂停点快照 + 不透明检查点；exit 前不发 |
| `line` | `lineId`、`beatId`、`characterId`、说话人、文本、语音 |
| `choice` | 选项与禁用状态 |
| `wait` | 需要宿主等待的毫秒数 |
| `exit` | 出口 id、effects 与最终快照 |
| `error` | 契约、检查点或环境错误 |

最小宿主：

```html
<iframe src="/fragment-embed" title="分片嵌入"></iframe>
```

```js
const frame = document.querySelector("iframe");
const fragmentId = "fragment:echo/letter";
const origin = location.origin;

frame.addEventListener("load", () => {
  const send = (command) =>
    frame.contentWindow.postMessage(
      { channel: "axiforge-fragment", protocol: 1, direction: "host-to-fragment", fragmentId, command },
      origin,
    );
  send({ type: "start", options: { locale: "zh-CN", reducedMotion: false } });
});

window.addEventListener("message", (event) => {
  if (event.origin !== origin) return;
  const data = event.data;
  if (data?.channel !== "axiforge-fragment" || data.direction !== "fragment-to-host") return;
  if (data.fragmentId !== fragmentId) return;
  if (data.event.type === "state") {
    localStorage.setItem("fragment-checkpoint", JSON.stringify(data.event.checkpoint));
  }
  if (data.event.type === "exit") {
    localStorage.removeItem("fragment-checkpoint");
    console.log("exit", data.event.exitId, data.event.effects);
  }
});
```

注意：

- 只接受来自预期 `iframe.contentWindow` 与预期 origin 的消息；不要用 `"*"` 作为目标 origin。
- 宿主负责打字机、自动播放、历史与存档；分片只给 `lineId` 与文本。
- `state.checkpoint` 是给宿主保存的不透明 JSON，只在同一分片版本内恢复；exit 后应清掉。
- `exit.effects` 由宿主决定是否写回自己的存档；分片不会直接改宿主状态。
- 分片默认不加载网络资源；素材 URL 由宿主或包内解析。

## 桌面版与后续

示例的 iframe 路由是 `/fragment-embed`，宿主页是 `/studio/fragment-host`。当前分片包是 JSON；`.axsp-fragment` zip、资产打包与独立宿主 SDK 还在后续计划里。桌面 WebView 的下载路径尚未逐台走查，浏览器路径已由 E2E 覆盖。
