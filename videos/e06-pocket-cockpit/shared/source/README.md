# E06 口袋里的驾驶舱 · 录制源说明 / E06 Your agents, in your pocket · capture source

## 中文

录制目标不是 1280×720 全屏桌面页，而是一个本地**手机画框包裹页** `site/index.html`（1280×720 深色品牌画布 + 390×844 手机视口，缩放 0.72 居中展示）。`shared/scripts/site-env.mjs` 在 `127.0.0.1:30249` 同时提供：

- `/phone.html`：本语言目录的 `site/index.html`（深色背景、左侧标题与四条要点、右侧手机框，内嵌同源 `<iframe id="phone" src="/">`）；
- 其余所有路径：`aiti-demos` 本地静态导出（默认 `~/workspace/aiti-demos/out`，`AITI_DEMOS_OUT` / `AITI_DEMOS_DIR` 可覆盖），因此 iframe 与页面资产、mock API 运行时同源。

包裹页的内联脚本在 iframe 每次加载后注入去动画样式、取消动画并隐藏 12 秒后弹出的「发现新模型」绿色 toast。209 MB 的 `aiti-demos/out` 不随视频源包分发。

### 演示流程（iframe 内为 390×844 移动布局）

1. 打开 `/phone.html`：手机框内直接是 pi-web 移动布局（顶部精简工具条：侧栏、新建、会话信息、应用中心等；底部输入框）。
2. 点应用中心 → 搜索「设备」（英文 `pair`）→ 打开 **设备配对 / Device pairing**：面板显示 3 / 4 台在线与连接说明（消息零服务端留存、离线不排队）。
3. 打开设备列表抽屉：全部页面 / 全部代理 / 全部设备，工作台（Chrome 131 · Linux）、Pixel 9 · Chrome（Android 15）、zcode · 文档重构（agent 会话）在线；用脚本点击 `.apair-side-mask` 关闭抽屉（静态演示站没有真实 bridge 连接，不点击「发送」，避免出现未就绪提示）。
4. 点「手机扫码接入」（英文 `Open on phone`）：打开 `service-tunnels:mobile` 的手机访问面板（服务入口/当前页/已公开、扫码打开 `?pair=1`、复制链接/下载二维码、机器人通道）。脚本用 `evaluate` 在 iframe 内找到二维码图片（`data:image` 的 `<img>`），隐藏图片并用不透明深色圆角方块（标注 QR）覆盖，避免二维码入镜；随后校验覆盖层存在与面板文案。
5. 主页面 `localStorage.setItem("demo-show-session-card","1")`（同源共享），让静态演示站在安全会话发消息时通过 `interaction_request` 弹出真实工具授权卡；iframe `goto` 到 `http://127.0.0.1:30249/?session=019d8a4c-cc3d-73ea-f560-7b8c9d0e1f2c`（安全会话「把它弄坏了，怎么回得去？」/「I broke it — what is the way back?」的 mock 固定 id，来自 aiti-demos `mock/sessions/ids.ts`）。
6. 在底部输入框发送「帮我把默认模型改回去。」/「Restore the default model for me.」，出现 **工具授权 / 工具授权卡（Edit，允许修改 `~/.pi/agent/settings.json`）**，按钮「拒绝 / 允许」；点「允许」完成远程批准动作（静态演示站的 mock 不会移除该卡片，因此片中不宣称卡片消失，只展示卡片与点击）。

### 范围与边界

- 静态演示站的 `aiti-pair` 设备互连面板中，bridge-client 未连接（发消息会提示「页面身份未就绪」），因此片中只展示设备列表与在线状态，不演示发送/文件互传动作。
- 二维码内容为演示本地地址；视频内仍按隐私规则用不透明块覆盖（本片录制时用 iframe 内 `evaluate` 插入不透明圆角块）。2026-12-27 起 video-studio 的 `scene.redact` / `step.redact` 已支持同源 iframe（`9fc40025b0`），后续重录可直接用 scene redact 规则替换该 evaluate 覆盖。
- 移动布局的控件/文案来自 aiti-demos 录制版本（录制时 `web 0.25.0-aiti.3` / pi 1.12.0）；若升级后会话 id 或文案变化，更新 `zh-CN/en-US/scene.json` 的 `safetySessionUrl` 与断言字符串。
- 字幕 `subtitleMode: "burned"`，scene 使用 `subtitle.style: "minimal"`（画布左侧有静态要点，底部字幕不与手机画面冲突）。

### 环境要求与重录

- `Docker` 不必需；需要本机 `aiti-demos/out`（默认 `~/workspace/aiti-demos/out`）与 `aiti-video-studio` CLI/面板、Chromium、ffmpeg/ffprobe、edge-tts 网络；无需模型 key、账号或凭据。
- 审阅打印的脚本清单与 hash 后，对每个语言目录批准一次项目脚本信任并录制：

```bash
node <studio>/cli/main.mjs trust zh-CN --yes
node <studio>/cli/main.mjs trust en-US --yes
node <studio>/cli/main.mjs record zh-CN --json
node <studio>/cli/main.mjs record en-US --json
```

## English

The target is not a full-screen 1280×720 desktop page but a local **phone-frame wrapper** `site/index.html` (1280×720 dark brand canvas + 390×844 phone viewport scaled 0.72). `shared/scripts/site-env.mjs` serves, on `127.0.0.1:30249`:

- `/phone.html`: this locale's `site/index.html` (dark background, left title with four bullets, right phone frame with same-origin `<iframe id="phone" src="/">`);
- every other path: the external `aiti-demos` static export (default `~/workspace/aiti-demos/out`, override `AITI_DEMOS_OUT` / `AITI_DEMOS_DIR`), so the iframe shares origin with assets and the mock API runtime.

The wrapper inline script injects a no-animation style, cancels animations and hides the delayed "new models discovered" green toast inside the iframe after every load. The 209 MB demo export is not vendored in the source bundle.

### Demo flow (390×844 mobile layout inside the iframe)

1. Open `/phone.html`: the phone frame shows the pi-web mobile layout (compact top toolbar with sidebar, new session, session info, App Center; bottom composer).
2. App Center → search `pair` (Chinese `设备`) → **Device pairing**: the panel shows 3/4 online and delivery notes (zero server retention, offline targets do not queue).
3. Open the device drawer: All pages / All agents / All devices; Workbench (Chrome 131 · Linux), Pixel 9 · Chrome (Android 15) and zcode · docs refactor (agent session) are online. The script closes the drawer by dispatching a click on `.apair-side-mask` (the static demo has no real bridge connection, so Send is not exercised — it would show a not-ready warning).
4. Tap **Open on phone** (Chinese 「手机扫码接入」): the `service-tunnels:mobile` panel opens (Service entry / Current page / Exposed, scan to open `?pair=1`, Copy link / Download QR, Bot Channels). An `evaluate` step inside the iframe finds the QR `<img>` (a `data:image` URL), hides it and covers the same area with an opaque dark rounded tile labelled QR; the following verify checks the cover exists plus the panel copy.
5. The main page sets `localStorage.setItem("demo-show-session-card","1")` (shared same-origin) so a message in the safety session triggers the mock `interaction_request` tool-authorization card. The iframe `goto`s `http://127.0.0.1:30249/?session=019d8a4c-cc3d-73ea-f560-7b8c9d0e1f2c` (the fixed mock session id for "I broke it — what is the way back?" / 「把它弄坏了，怎么回得去？」 from aiti-demos `mock/sessions/ids.ts`).
6. Send "Restore the default model for me." / 「帮我把默认模型改回去。」 in the bottom composer; the **Tool authorization** card appears (Edit, allow editing `~/.pi/agent/settings.json`) with Deny / Allow buttons; tapping **允许** performs the remote-approval action (the static demo mock does not remove the card, so the clip never claims the card disappears; it only shows the card and the click).

### Scope notes

- In the static demo the `aiti-pair` bridge client is not connected (sending would show a "page identity not ready" notice), so the clip only shows the device list and online state — no send/file-transfer action.
- The QR encodes a local demo URL; it is still covered by an opaque tile in the video (implemented via an iframe `evaluate` step at recording time). Since 2026-12-27 video-studio `scene.redact` / `step.redact` also apply to same-origin iframes (`9fc40025b0`), so a future re-record can replace that evaluate cover with a scene redact rule.
- Mobile controls/copy come from the recorded aiti-demos build (recorded on `web 0.25.0-aiti.3` / pi 1.12.0); if a future build changes the session id or copy, update the iframe `goto` URL and assertion strings in `zh-CN/en-US/scene.json`.
- `subtitleMode: "burned"`; scene uses `subtitle.style: "minimal"` (the left canvas carries static bullets and the bottom captions do not overlap the phone).

### Prerequisites and re-record

- No Docker needed; requires a local `aiti-demos/out` build (default `~/workspace/aiti-demos/out`) plus `aiti-video-studio` CLI/panel, Chromium, ffmpeg/ffprobe, edge-tts network. No model key, account or credential is needed.
- After reviewing the printed script list/hash, approve project script trust once per locale and record:

```bash
node <studio>/cli/main.mjs trust zh-CN --yes
node <studio>/cli/main.mjs trust en-US --yes
node <studio>/cli/main.mjs record zh-CN --json
node <studio>/cli/main.mjs record en-US --json
```
