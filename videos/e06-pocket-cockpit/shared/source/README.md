# E06 口袋里的驾驶舱 · 录制源说明 / E06 Your agents, in your pocket · capture source

## 中文

录制目标不是 1280×720 全屏桌面页，而是一个本地**手机画框包裹页** `site/index.html`（1280×720 深色品牌画布 + 390×844 手机视口，缩放 0.72 居中展示）。`shared/scripts/site-env.mjs` 在 `127.0.0.1:30249` 同时提供：

- `/phone.html`：本语言目录的 `site/index.html`（深色背景、左侧标题与四条要点、右侧手机框，内嵌同源 `<iframe id="phone" src="/">`）；
- 其余所有路径：`aiti-demos` 本地静态导出（默认 `~/workspace/aiti-demos/out`，`AITI_DEMOS_OUT` / `AITI_DEMOS_DIR` 可覆盖），因此 iframe 与页面资产、mock API 运行时同源。

包裹页的内联脚本在 iframe 每次加载后注入去动画样式、取消动画并隐藏 12 秒后弹出的「发现新模型」绿色 toast。209 MB 的 `aiti-demos/out` 不随视频源包分发。

### 演示流程（iframe 内为 390×844 移动布局）

1. 打开 `/phone.html`：手机框内直接是 pi-web 移动布局（顶部精简工具条：侧栏、新建、会话信息、应用中心等；底部输入框）。
2. 点应用中心 → 搜索「设备」（英文 `pair`）→ 打开 **设备配对 / Device pairing**：面板显示「连同一桥即互发」说明与 3 条预置历史消息；设备列表 3 / 4 台在线。
3. 打开设备列表抽屉：全部页面 / 全部代理 / 全部设备，工作台（Chrome 131 · Linux）、Pixel 9 · Chrome（Android 15）、zcode · 文档重构（agent 会话）在线；用脚本点击 `.apair-side-mask` 关闭抽屉。
4. 在设备配对面板底部输入框输入固定演示消息「手机已上线，进度随时同步。」并点发送：新 mock 通过 `mock/install.ts` 注入页面身份（`window.__aitiBridgeIdentity`），`mock/feature-mocks.ts` 记录 `POST /api/extensions/aiti-devtools/mcp/bridge/pair/message` 并在 `GET .../bridge/pair/inbox` 返回；发送后气泡出现在 `.apair-msg.mine .apair-bub`，脚本 `waitFor` 该气泡文本并 `verify` 面板含消息文本且无「页面身份未就绪」提示。inbox 为页面内存：同页重开面板仍保留，整页刷新清空。
5. **文件互传**：静态演示站录制时无原生文件选择器入镜，脚本用 iframe 内 `evaluate` 在 `[data-ext-float-key="aiti-pair:pair"]` 内定位隐藏的 `input[type=file]`（`multiple`），构造 `new File([内容], "交接说明.md", { type: "text/markdown" })`（英文版 `handoff-notes.md`）经 `DataTransfer` 赋给 `input.files` 并派发 `change`（`{ bubbles: true }`）。客户端对每个文件走 `POST .../bridge/pair/file/init` → `POST .../chunk/pair-handoff.txt?n=...`（Blob 分片）→ `POST .../complete/pair-handoff.txt`；过程中 `.apair-prog` 进度条显示 `⬆ 交接说明.md`（约 600ms 后隐藏），完成后文件气泡出现在 `.apair-msg.mine .apair-file`（`.fn` 文件名、`.fs` 大小与目标如 `1KB · 全部页面`、`.fb` 下载按钮）。脚本 `waitFor` `.apair-msg.mine .apair-file .fn` 文本等于文件名且可见，并 `verify`：恰好一个本页文件气泡、`.fn` 等于文件名、`.fs` 含 `1KB` 与目标（`全部页面` / `All pages`）、`.fb` 的 `data-fid` 为 `pair-handoff.txt`、面板与进度文案无 `⚠`、页面无「页面身份未就绪」提示。`.fb` 的下载链接指向静态 fixture（点击可真实下载，返回 `fixtures/pair-handoff.txt` 的固定演示内容；片中不点击下载）。
6. 点「手机扫码接入」（英文 `Open on phone`）：打开 `service-tunnels:mobile` 的手机访问面板（服务入口/当前页/已公开、扫码打开 `?pair=1`、复制链接/下载二维码、机器人通道）。脚本用 `evaluate` 在 iframe 内找到二维码图片（`data:image` 的 `<img>`），隐藏图片并用不透明深色圆角方块（标注 QR）覆盖，避免二维码入镜；随后校验覆盖层存在与面板文案。
7. 主页面 `localStorage.setItem("demo-show-session-card","1")`（同源共享），让静态演示站在安全会话发消息时通过 `interaction_request` 弹出真实工具授权卡；iframe `goto` 到 `http://127.0.0.1:30249/?session=019d8a4c-cc3d-73ea-f560-7b8c9d0e1f2c`（安全会话「把它弄坏了，怎么回得去？」/「I broke it — what is the way back?」的 mock 固定 id，来自 aiti-demos `mock/sessions/ids.ts`）。
8. 在底部输入框发送「帮我把默认模型改回去。」/「Restore the default model for me.」，出现 **工具授权 / 工具授权卡（Edit，允许修改 `~/.pi/agent/settings.json`）**，按钮「拒绝 / 允许」；点「允许」后，新 mock 的 `respond_interaction`（`mock/agent.ts`）发出 `interaction_expired` 并流式回复「已把默认模型改回上一个版本；工作台现在可以正常启动了。」，运行态回到 idle；脚本用 `waitFor` 等「允许」按钮消失，并 `verify` 卡片不存在、无可见允许按钮且回复文本出现（点「拒绝」同样消除卡片并给另一条回复）。

### 范围与边界

- 静态演示站的 `aiti-pair` 设备互连面板：新 mock 支持文本发送（`mock/install.ts` 注入 demo 页面身份、`mock/feature-mocks.ts` 记录内存 inbox 与发送消息），因此片中演示发送一条消息并看到气泡；inbox 仅存于当前页面内存（reload 清空）。
- 文件互传：新 mock 支持上传流程——每次上传返回固定 `fileId: pair-handoff.txt`；`chunk` 只累计字节数（多块可累计，不保存内容）；`complete` 校验累计字节等于声明大小后写入同一内存 inbox（不保存上传字节）。下载链接 `.fb` 由 `scripts/build-seo.mjs` 把 `fixtures/pair-handoff.txt` 复制到 `out/api/extensions/aiti-devtools/mcp/bridge/pair/file/pair-handoff.txt` 支撑，点击可真实下载，返回固定演示文件内容而非上传字节；片中不点击下载。inbox 仅页面内存、整页刷新清空；单个文件 >0 字节已测，多块上传（>1MB，拆分 2+ chunk）已用 Playwright 验证：气泡正常出现、无 `⚠`/页面身份错误、轮询后不重复。
- 远程批准：新 mock 的 `respond_interaction` 已处理「允许 / 拒绝」：点击后卡片消失并流式给出简短后续回复、运行态收口；片中已演示点「允许」后卡片消失与回复出现。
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
2. App Center → search `pair` (Chinese `设备`) → **Device pairing**: the panel shows the "Same bridge = direct delivery" note and 3 seeded inbox messages; the device list has 3/4 online.
3. Open the device drawer: All pages / All agents / All devices; Workbench (Chrome 131 · Linux), Pixel 9 · Chrome (Android 15) and zcode · docs refactor (agent session) are online. The script closes the drawer by dispatching a click on `.apair-side-mask`.
4. In the pairing panel composer type the fixed demo message "The phone is online — progress syncs live." and press Send: the new mock seeds the page identity via `mock/install.ts` (`window.__aitiBridgeIdentity`), `mock/feature-mocks.ts` records `POST /api/extensions/aiti-devtools/mcp/bridge/pair/message` and returns it from `GET .../bridge/pair/inbox`. The sent bubble appears in `.apair-msg.mine .apair-bub`; the script `waitFor`s that bubble text and `verify`s the panel contains the message with no "page identity not ready" notice. The inbox lives in page memory: reopening the panel keeps messages, a full reload clears them.
5. **File transfer**: the static demo has no native file picker on screen, so an iframe `evaluate` step finds the hidden `input[type=file]` (`multiple`) inside `[data-ext-float-key="aiti-pair:pair"]`, builds `new File([content], "handoff-notes.md", { type: "text/markdown" })` (Chinese build `交接说明.md`), assigns it through `DataTransfer` to `input.files` and dispatches `change` (`{ bubbles: true }`). The client runs `POST .../bridge/pair/file/init` → `POST .../chunk/pair-handoff.txt?n=...` (Blob slices) → `POST .../complete/pair-handoff.txt` per file; `.apair-prog` shows `⬆ handoff-notes.md` and hides after about 600ms, then the file bubble lands in `.apair-msg.mine .apair-file` (`.fn` filename, `.fs` size and target such as `1KB · All pages`, `.fb` download button). The script `waitFor`s `.apair-msg.mine .apair-file .fn` visible with the filename and `verify`s exactly one own file bubble, `.fn` equals the filename, `.fs` contains `1KB` and the target (`All pages` / `全部页面`), `.fb` has `data-fid` `pair-handoff.txt`, and neither the panel/progress text nor the page shows `⚠` or "page identity not ready". The `.fb` download link points at the static fixture (a real click downloads `fixtures/pair-handoff.txt` content; the clip does not click it).
6. Tap **Open on phone** (Chinese 「手机扫码接入」): the `service-tunnels:mobile` panel opens (Service entry / Current page / Exposed, scan to open `?pair=1`, Copy link / Download QR, Bot Channels). An `evaluate` step inside the iframe finds the QR `<img>` (a `data:image` URL), hides it and covers the same area with an opaque dark rounded tile labelled QR; the following verify checks the cover exists plus the panel copy.
7. The main page sets `localStorage.setItem("demo-show-session-card","1")` (shared same-origin) so a message in the safety session triggers the mock `interaction_request` tool-authorization card. The iframe `goto`s `http://127.0.0.1:30249/?session=019d8a4c-cc3d-73ea-f560-7b8c9d0e1f2c` (the fixed mock session id for "I broke it — what is the way back?" / 「把它弄坏了，怎么回得去？」 from aiti-demos `mock/sessions/ids.ts`).
8. Send "Restore the default model for me." / 「帮我把默认模型改回去。」 in the bottom composer; the **Tool authorization** card appears (Edit, allow editing `~/.pi/agent/settings.json`) with Deny / Allow buttons. After tapping **允许**, the new mock `respond_interaction` (`mock/agent.ts`) emits `interaction_expired` and streams the follow-up reply "Restored the previous default model; the workbench can start normally now.", then settles back to idle; the script `waitFor`s the Allow button to disappear and `verify`s the card is gone, no Allow button is visible and the reply text appears (Deny dismisses the card the same way with a different reply).

### Scope notes

- The static demo now supports text send in the `aiti-pair` panel: `mock/install.ts` seeds the demo page identity and `mock/feature-mocks.ts` keeps the in-memory inbox and sent messages, so the clip sends one message and shows its bubble. The inbox lives only in page memory (cleared on reload).
- File transfer: the mock supports the upload flow — every upload returns the fixed `fileId: pair-handoff.txt`; `chunk` only accumulates received bytes (multi-chunk uploads accumulate, bytes are not stored); `complete` checks that the accumulated bytes equal the declared size and then appends a file entry to the same in-memory inbox (uploaded bytes are not kept). The `.fb` download link is backed by `scripts/build-seo.mjs`, which copies `fixtures/pair-handoff.txt` to `out/api/extensions/aiti-devtools/mcp/bridge/pair/file/pair-handoff.txt`; a real click downloads that fixed demo content instead of the uploaded bytes, and the clip does not click it. The inbox is page-memory only and clears on a full reload; single files >0 bytes are covered, and multi-chunk upload (>1MB split into 2+ chunks) was verified with Playwright: bubble appears, no `⚠`/page-identity error, and no duplicate after polling.
- Remote approval: the mock `respond_interaction` handles Allow and Deny — tapping either dismisses the card, streams a short follow-up reply and settles the run to idle; the clip shows Allow dismissing the card and the agent's reply.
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
