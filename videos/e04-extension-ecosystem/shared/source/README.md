# E04 扩展生态与应用中心 · 录制源说明 / E04 extension ecosystem & App Center · capture source

## 中文

本视频录制的是 `aiti-demos` 静态演示站（真实工作台 UI + 真实扩展宿主 + 录制好的 mock 数据，无后端、无模型调用）。录制端打开 `http://127.0.0.1:30246/`，`scene.json` 的 `setup.launch` 会自动运行 `scripts/site-env.mjs` 起一个零依赖静态服务并做 `ready` 探测；录制结束后按 `setup.cleanup: "default"` 自动停止。

### 演示流程

1. 打开工作台，点工具栏「应用中心」：应用中心面板列出近百个应用入口与带计数的分类标签（宿主、会话与项目、代码与 Git、模型与 AI 等）。
2. 点「模型与 AI」分类筛选（11 个应用），再切回「全部」。
3. 搜索「端口」→ 打开「服务端口」：面板停靠在右栏，列出本机端口 5173 / 3010 / 8768 / 5900 与进程信息。
4. 点面板右上角「位置（浮窗/左栏/右栏）」切到「浮窗」：面板变成可拖动/可缩放的浮窗，角落出现全屏、位置、扩展管理（扳手）、AI 助手（星标）按钮。
5. 点 AI 助手：打开 AI Helper 技能面板（按扩展分组的 skills，来源为当前扩展）；关闭它。
6. 点角落扳手：打开扩展管理（87 个扩展，含扩展/能力/冲突标签与在线注册表入口），搜索「视频」定位视频工作室。

### 环境要求

- 一份 `aiti-demos` 静态构建产物：默认 `~/workspace/aiti-demos/out`（`npm run build` 生成，2026-12-27 录制时工作台版本为 `web 0.25.0-aiti.2` / pi 1.12.0）。可用环境变量 `AITI_DEMOS_OUT`（指向 `out/` 目录）或 `AITI_DEMOS_DIR`（指向仓库根，脚本取 `<dir>/out`）覆盖。
- 209 MB 的演示站在视频源素材包里**不随包分发**（超出源包体积约定）；请在本机准备 aiti-demos 构建产物或直接指向 `https://demo.aiti.pw/` 的同版本导出（离线录制需要本地 `out/`）。
- `aiti-video-studio` CLI/面板、Chromium、ffmpeg/ffprobe、edge-tts 网络。无需模型 key、账号或任何凭据。

### 重录

在 `videos/e04-extension-ecosystem/` 下（源码 zip 解压后位于 `source/`）：

```bash
node <studio>/cli/main.mjs trust zh-CN --yes   # 审阅打印的脚本清单与 hash 后批准
node <studio>/cli/main.mjs trust en-US --yes
node <studio>/cli/main.mjs record zh-CN --json
node <studio>/cli/main.mjs record en-US --json
```

`en-US` 场景使用英文界面（target locale/browserLanguage = en-US），步骤结构与中文一致，旁白与断言本地化；该语言演示站的应用计数为 96（中文 99），脚本断言不写死该数字。

## English

This video records the `aiti-demos` static showcase (the real workbench UI + real extension host + recorded mock data; no backend, no model calls). The recorder opens `http://127.0.0.1:30246/`; `scene.json` declares `scripts/site-env.mjs` in `setup.launch`, which serves the export over loopback and answers the `ready` probe; the service is stopped at run end (`setup.cleanup: "default"`).

### Demo flow

1. Open the workbench and click **App Center**: the panel lists nearly a hundred apps with counted category tabs (Host, Sessions & Projects, Code & Git, Models & AI, …).
2. Pick **Models & AI** (11 apps), then switch back to **All**.
3. Search for **ports** → open **Service ports**: the panel docks on the right and lists local ports 5173 / 3010 / 8768 / 5900 with process info.
4. Open the panel's position menu and switch to **Float**: it becomes a draggable, resizable window with fullscreen, dock position, extension manager (wrench) and AI helper (sparkles) controls in the corner.
5. Click the AI helper: the AI Helper skill panel opens grouped by extension with the current extension as its source; close it.
6. Click the wrench: the extension manager opens (87 extensions with Extensions / Capabilities / Conflicts tabs and the online registry entry), then search **video** to locate Video Studio.

### Environment prerequisites

- An `aiti-demos` static build: defaults to `~/workspace/aiti-demos/out` (`npm run build`; recorded on 2026-12-27 against workbench `web 0.25.0-aiti.2` / pi 1.12.0). Override with `AITI_DEMOS_OUT` (path to `out/`) or `AITI_DEMOS_DIR` (repository root; `<dir>/out` is used).
- The 209 MB showcase export is **not vendored** into the video source bundle; prepare the aiti-demos build locally (or an offline export of the same version as `https://demo.aiti.pw/`).
- `aiti-video-studio` CLI/panel, Chromium, ffmpeg/ffprobe, edge-tts network. No model key, account or credential is needed.

### Re-record

From `videos/e04-extension-ecosystem/` (or `source/` inside the extracted source zip):

```bash
node <studio>/cli/main.mjs trust zh-CN --yes   # review the printed script list/hash first
node <studio>/cli/main.mjs trust en-US --yes
node <studio>/cli/main.mjs record zh-CN --json
node <studio>/cli/main.mjs record en-US --json
```

The `en-US` scene runs the English UI (`target.locale/browserLanguage = en-US`) with the same step structure and localized narration/assertions; the English App Center shows 96 apps (99 in Chinese), and assertions avoid hard-coding that count.
