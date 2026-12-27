# E01 多 Agent，一个面板 · 录制源说明 / E01 All agents, one panel · capture source

## 中文

录制环境为 `aiti-demos` 本地静态导出（真实工作台 UI + 真实扩展宿主 + 录制好的 mock 数据，无后端、无模型调用）。`scene.json` 的 `setup.launch` 运行 `scripts/site-env.mjs` 在 `127.0.0.1:30247` 起零依赖静态服务（`ready` 探测后开录，`setup.cleanup: "default"` 结束时停止）。

### 演示流程

1. 打开工作台，点工具栏「应用中心」。
2. 打开「全部会话」（`action:session-manager:sessions`；英文演示站的卡片 key 为 `panel:session-manager:panel`）：显示共 24 个已注册会话（运行中 2 / 最近完成 22，带标签、预览、勾选与分页），以及来源目录：Pi 24、Claude Code 77、Qoder 26、QoderCN 88、Codex CLI 29、Gemini CLI 1、OpenCode 101、Cursor CLI 11、Cursor IDE 2、Trae 0、DSH 22、iFlow 1、Kimi 2343、Antigravity 25、OpenClaw 0、Copilot CLI 2、Zed 1、Devin 4、ZCode 523、Grok (xAI) 36、Junie 1、Hermes 28、Oh My Pi (omp) 1165、CodeBuddy Code 74 等；高亮 Claude Code 来源条目。演示站中的「加载」按钮仅走 mock（不会改变列表计数），所以分镜不依赖加载后的数字变化，只展示来源目录与真实计数。
3. 关闭弹窗，再次应用中心 →「Agent 管理」（`action:aiti-agent-manager:aiti-agent-manager-panel`）：统一登录态 / 账号档；点「Backends」页签展示后端清单（ACP: claude-code/codex/gemini/cursor/opencode、New pi subprocess (--mode rpc)、Oh My Pi (omp) — pi fork、ZCode CLI、Claude Code、Codex CLI、Cursor Agent、Qoder CLI、CodeBuddy Code 等，每项带「检查」）。
4. 应用中心 →「自定义 Agent」（`action:aiti-custom-agent:aiti-custom-agent-panel`）：Claude (docker) 已注册、Codex (GPU box) 未注册（探活失败或停用）、Aider (local) 已停用，展示驱动（cli/generic）、命令行参数与状态。
5. 侧栏「新建」打开「新会话面板」（`[data-ext-float-key="aiti-session-draft:draft-pad"]`，默认后端 `Pi（内置）`）：点后端按钮展开选择器，列出内置 Pi、ACP 家族（ACP: claude-code / codex / gemini / cursor / opencode）、New pi subprocess (--mode rpc)、Oh My Pi (omp.sh) — pi fork、ZCode CLI、Claude Code、Codex CLI、Cursor Agent、Qoder CLI、CodeBuddy Code、Attached agent (socket)、Echo Agent、ACP: goose（未安装）等，带「筛选后端…」输入框与「重新扫描后端」按钮；选择 `ACP: claude-code` 后按钮切换为 `ACP: claude-code` 并显示「重启不中断」，关闭面板回到工作台。
6. 应用中心 →「子代理」（`action:aiti-subagents:aiti-subagents`）：打开左侧「子代理舰队 (1)」侧栏区块，显示 Welcome to Pi Web 的 1 running / 2 subagents —— `code-reviewer`（3 turns · 18k tok）与 `doc-writer`（5 turns · 23k tok）的耗时与状态。

### 环境要求与重录

- 一份 `aiti-demos` 静态构建产物：默认 `~/workspace/aiti-demos/out`（录制时工作台版本 `web 0.25.0-aiti.3` / pi 1.12.0），可用 `AITI_DEMOS_OUT`（指向 `out/`）或 `AITI_DEMOS_DIR`（仓库根，取 `<dir>/out`）覆盖。209 MB 导出不随视频源包分发，见 E04 的同款说明。
- `aiti-video-studio` CLI/面板、Chromium、ffmpeg/ffprobe、edge-tts 网络；无需模型 key、账号或凭据。
- 字幕：`subtitleMode: "burned"`，scene 使用 `subtitle.style: "minimal"`（底部细描边字幕，避免遮挡页面下缘）；页面加固脚本禁用动画并隐藏 12 秒后弹出的「发现新模型」toast。
- 审阅打印的脚本清单与 hash 后，对每个语言目录批准一次项目脚本信任并录制：

```bash
node <studio>/cli/main.mjs trust zh-CN --yes
node <studio>/cli/main.mjs trust en-US --yes
node <studio>/cli/main.mjs record zh-CN --json
node <studio>/cli/main.mjs record en-US --json
```

## English

Recorded on the `aiti-demos` local static export (real workbench UI + real extension host + recorded mock data; no backend, no model calls). `scene.json` `setup.launch` runs `scripts/site-env.mjs` on `127.0.0.1:30247` (zero-dependency static server with a `ready` probe; stopped at run end via `setup.cleanup: "default"`).

### Demo flow

1. Open the workbench and click **App Center**.
2. Open **All Sessions** (`action:session-manager:sessions` in the Chinese demo; `panel:session-manager:panel` in the English demo): 24 registered sessions (2 running / 22 recently completed, with tags, previews, checkboxes and pagination) plus the source catalog: Pi 24, Claude Code 77, Qoder 26, QoderCN 88, Codex CLI 29, Gemini CLI 1, OpenCode 101, Cursor CLI 11, Cursor IDE 2, Trae 0, DSH 22, iFlow 1, Kimi 2343, Antigravity 25, OpenClaw 0, Copilot CLI 2, Zed 1, Devin 4, ZCode 523, Grok (xAI) 36, Junie 1, Hermes 28, Oh My Pi (omp) 1165, CodeBuddy Code 74, and more; highlight the Claude Code source chip. The demo's **Load** buttons are mock-only (they do not change the list counts), so the storyboard shows the source catalog and counts rather than relying on post-load numbers.
3. Close the dialog, reopen App Center → **Agent manager** (`action:aiti-agent-manager:aiti-agent-manager-panel`): unified sign-in / account profiles; switch to the **Backends** tab to list ACP claude-code/codex/gemini/cursor/opencode, New pi subprocess (--mode rpc), Oh My Pi (omp) fork, ZCode CLI, Claude Code, Codex CLI, Cursor Agent, Qoder CLI, CodeBuddy Code, etc., each with a Check button.
4. App Center → **Custom Agents** (`action:aiti-custom-agent:aiti-custom-agent-panel`): Claude (docker) registered, Codex (GPU box) not registered (probe failed or disabled), Aider (local) disabled — driver, command args and state in one table.
5. Click **New** in the sidebar to open the **New Session Pad** (`[data-ext-float-key="aiti-session-draft:draft-pad"]`, default backend `Pi (built-in)`): open the backend picker to list built-in Pi, ACP family (ACP: claude-code / codex / gemini / cursor / opencode), New pi subprocess (--mode rpc), Oh My Pi (omp.sh) — pi fork, ZCode CLI, Claude Code, Codex CLI, Cursor Agent, Qoder CLI, CodeBuddy Code, Attached agent (socket), Echo Agent, ACP: goose (not installed) and more, with a filter input and a rescan button; selecting `ACP: claude-code` switches the button to `ACP: claude-code` with a **Survive restarts** badge, then close the pad back to the workbench.
6. App Center → **Subagents** (`action:aiti-subagents:aiti-subagents`): opens the left sidebar **Subagent fleet (1)** block showing Welcome to Pi Web with 1 running / 2 subagents — `code-reviewer` (3 turns · 18k tok) and `doc-writer` (5 turns · 23k tok) with status and timings.

### Prerequisites and re-record

- An `aiti-demos` static build (recorded against workbench `web 0.25.0-aiti.3` / pi 1.12.0); defaults to `~/workspace/aiti-demos/out`, override with `AITI_DEMOS_OUT` or `AITI_DEMOS_DIR`. The 209 MB export is not vendored in the source bundle.
- `aiti-video-studio` CLI/panel, Chromium, ffmpeg/ffprobe, edge-tts network. No model key, account or credential is needed.
- Subtitles: `subtitleMode: "burned"`, scene uses `subtitle.style: "minimal"`; page hardening disables animations and hides the delayed "3 new models discovered" toast.
- After reviewing the printed script list/hash, approve project script trust once per locale and record:

```bash
node <studio>/cli/main.mjs trust zh-CN --yes
node <studio>/cli/main.mjs trust en-US --yes
node <studio>/cli/main.mjs record zh-CN --json
node <studio>/cli/main.mjs record en-US --json
```
