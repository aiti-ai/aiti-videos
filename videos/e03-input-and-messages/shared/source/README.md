# E03 输入与消息工作流 · 录制源说明 / E03 input & message workflow · capture source

## 中文

录制环境是一个隔离的 pi-web Docker 实例（复用 `aitiai/pi-web:v0.25.0-aiti.1-core` 镜像，不重建镜像），使用干净的 agent 目录、数据目录和演示工作区；`scene.json` 的 `setup.launch` 以声明式方式准备环境并启动容器，录制结束按 `setup.cleanup: "default"` 停止。

### 配置与凭据契约

- `scripts/env-prepare.mjs --profile e03 --phase pre` 以一次性步骤（`wait:true`）重建 `~/.cache/aiti-videos/e03-input-and-messages/`（`agent/`、`data/`、`workspace/`）。模型配置来自仓库外的 pi models 文件（默认 `~/.pi/agent/models.json`，可用 `AITI_MODELS_FILE` 覆盖），只复制 `AITI_PROVIDER`（默认 `opencode-go`）一个 provider 到隔离 `agent/models.json`（权限 0600），并写 `settings.json` 默认模型 `AITI_MODEL`（默认 `deepseek-v4.1-flash`）；全程不打印 key。可用 `AITI_PROVIDER` / `AITI_MODEL` / `AITI_THINKING_LEVEL` 覆盖模型选择；录制记录使用 `opencode-go/deepseek-v4.1-flash`。
- 隔离 `data/disabled-extensions.json` 关闭与输入演示无关的扩展（`demo`、`demo-lazy`、`aiti-ai-speek`、`aiti-git-trace`、`aiti-ctx-meter`、`aiti-sysmon`、`aiti-proc-tree`、`aiti-crash-fatal`），保留 `aiti-draft-keeper`、`aiti-ai-input`、`aiti-queue-keeper`、`aiti-msg-smart` 等输入与消息扩展；不修改宿主任何配置。
- 演示工作区 `/tmp/e03-demo-workspace` 由脚本写入 5 个干净文件（`README.md`、`notes.md`、`docs/input-guide.md`、`src/main.js`、`src/lib/format.js`），同时作为 `@` 文件补全的候选源。

### 演示流程

1. 打开新会话（`sessionStorage` 的 `pi-web:tab-open-session` 指向 `/tmp/e03-demo-workspace`），等待模型就绪；发一条真实消息建立会话。
2. **草稿不丢**：在输入框写一半草稿，刷新页面后输入框原样恢复（`aiti-draft-keeper`）。
3. **斜杠 / @ 补全**：`/` 打开统一命令菜单（Commands · 10）；`@` 打开工作区文件候选（`[data-input-overlay="1"]`）。
4. **两级补全灰字**：输入会话历史里写过的一句前缀，本地层（L0，零模型）立即给出灰色续写与「↦历史」来源；Tab 接受整句。不依赖 L1 模型续写的语言稳定性。
5. **输入即命令**：输入 `模型`（英文 `model`）弹出 Suggestions 候选，点击「选择模型」/「Select model」原地打开 `.model-selector` 模型选择器。
6. **消息可点**：让模型写出「一句用途说明 + 三行 debounce 代码块」后，点段落弹出 msg-smart 操作条（复制/引用/填充/新会话/分享，`data-msg-smart-key`），点引用把整段带 `>` 标记写回输入框；点代码行触发高亮复制，再点气泡展开操作条并只引用这一行。
7. **队列面板**：让 AI 用 bash 运行 `sleep 20`，运行中在输入框回车排队两条 follow-up，队列面板显示「已排队 · 2 / Queued · 2」与排序、取回、插队、删除等操作。

成片为 1280×720@30fps 硬字幕（`subtitleMode: "burned"`），scene 使用 `subtitle.style: "minimal"`（底部细描边字幕而非 bottom-bar 实底条），避免字幕条遮挡页面底部输入框。`top-bar` 样式在当前 ffmpeg/libass 下 `Alignment=8` 会渲染成中部偏左，本片未使用；如后续要修需改 video-studio 的 `subtitleStyleFor("top-bar")` 对齐映射。

### 环境要求与重录

- 宿主已安装 Docker，镜像 `aitiai/pi-web:v0.25.0-aiti.1-core` 已存在（不重建镜像），需要宿主端口 `127.0.0.1:30245` 空闲。
- `aiti-video-studio` CLI/面板、Chromium、ffmpeg/ffprobe、edge-tts 网络；真实模型请求会消耗所选 provider 的额度（隔离 agent 只带该 provider 配置）。
- 审阅脚本清单与 hash 后，对每个语言目录批准一次项目脚本信任并录制：

```bash
node <studio>/cli/main.mjs trust zh-CN --yes
node <studio>/cli/main.mjs trust en-US --yes
node <studio>/cli/main.mjs record zh-CN --json
node <studio>/cli/main.mjs record en-US --json
```

`shared/scripts/actions.mjs` 提供确定性 UI 动作（刷新页面、清空输入框、点击最后一个段落/代码行、展开 msg-smart 操作条、点击引用键、点击 Suggestions 候选）；`setup.launch` 声明的 pre 步骤与 Docker 服务由 runner 自动启动和清理。每次录制都会重置 `~/.cache/aiti-videos/e03-input-and-messages/data`，因此会话与队列状态不会跨次残留。

## English

Recorded against an isolated pi-web Docker instance (reusing the existing `aitiai/pi-web:v0.25.0-aiti.1-core` image — no rebuild), with a clean agent dir, data dir and demo workspace. `scene.json` `setup.launch` prepares the environment declaratively and starts the container; `setup.cleanup: "default"` stops it at run end.

### Configuration and credentials contract

- `scripts/env-prepare.mjs --profile e03 --phase pre` runs as a one-shot `wait:true` step and recreates `~/.cache/aiti-videos/e03-input-and-messages/` (`agent/`, `data/`, `workspace/`). Models come from an external pi models file (default `~/.pi/agent/models.json`, override `AITI_MODELS_FILE`); only the `AITI_PROVIDER` provider (default `opencode-go`) is copied into the isolated `agent/models.json` (mode 0600) and `settings.json` sets the default model `AITI_MODEL` (default `deepseek-v4.1-flash`). Keys are never printed. Override `AITI_PROVIDER` / `AITI_MODEL` / `AITI_THINKING_LEVEL` if needed; the recording used `opencode-go/deepseek-v4.1-flash`.
- Isolated `data/disabled-extensions.json` disables only extensions unrelated to the input demo (`demo`, `demo-lazy`, `aiti-ai-speek`, `aiti-git-trace`, `aiti-ctx-meter`, `aiti-sysmon`, `aiti-proc-tree`, `aiti-crash-fatal`) and keeps `aiti-draft-keeper`, `aiti-ai-input`, `aiti-queue-keeper`, `aiti-msg-smart`; host configuration is untouched.
- The demo workspace `/tmp/e03-demo-workspace` is seeded with five clean files (`README.md`, `notes.md`, `docs/input-guide.md`, `src/main.js`, `src/lib/format.js`) and is the source for `@` file suggestions.

### Demo flow

1. Open a new session (`sessionStorage` `pi-web:tab-open-session` → `/tmp/e03-demo-workspace`) and wait for the model; send one real message to create the session.
2. **Drafts survive**: type half a draft, reload, and the composer restores it verbatim (`aiti-draft-keeper`).
3. **Slash / @ completion**: `/` opens the unified command menu; `@` opens workspace file suggestions (`[data-input-overlay="1"]`).
4. **Two-level ghost completion**: type the prefix of the sentence sent earlier in this session; the local layer (L0, no model) immediately shows the grey continuation with a `↦历史` source chip; Tab accepts the whole sentence. This avoids relying on L1 model output language stability.
5. **Commands from the composer**: type `模型` (English `model`), pick the 「选择模型」/「Select model」 suggestion and the `.model-selector` opens in place.
6. **Clickable messages**: ask for one sentence plus a three-line debounce code block; clicking the paragraph opens the msg-smart bar (copy / quote / fill / new session / share, `data-msg-smart-key`), and Quote sends it back with a `>` marker; clicking a code line highlights and copies it, then reopening the bubble allows quoting just that line.
7. **Queue panel**: ask the AI to run `sleep 20` via bash; while it runs, press Enter to queue two follow-ups; the panel shows `已排队 · 2 / Queued · 2` with reorder, retrieve, steer and delete actions.

The clip is 1280×720@30fps with burned subtitles (`subtitleMode: "burned"`); the scene uses `subtitle.style: "minimal"` (thin outlined bottom captions instead of a solid bottom bar) so captions never cover the composer at the bottom of the page. The `top-bar` style renders `Alignment=8` in the middle-left under the current ffmpeg/libass, so it is not used here; fixing it later means updating `subtitleStyleFor("top-bar")` in video-studio.

### Prerequisites and re-record

- Docker on the host with `aitiai/pi-web:v0.25.0-aiti.1-core` already present (no rebuild); host port `127.0.0.1:30245` must be free.
- `aiti-video-studio` CLI/panel, Chromium, ffmpeg/ffprobe, edge-tts network; real model calls consume the selected provider's quota (the isolated agent only contains that provider).
- Review the printed script list/hash, approve project script trust once per locale, then record:

```bash
node <studio>/cli/main.mjs trust zh-CN --yes
node <studio>/cli/main.mjs trust en-US --yes
node <studio>/cli/main.mjs record zh-CN --json
node <studio>/cli/main.mjs record en-US --json
```

`shared/scripts/actions.mjs` provides deterministic UI helpers (reload, clear composer, click last assistant paragraph/code line, open the msg-smart action bar, click a msg-smart key, click a Suggestions row). The pre step and Docker service declared in `setup.launch` are started and cleaned up by the runner. Every run resets `~/.cache/aiti-videos/e03-input-and-messages/data`, so sessions and queue state never leak between takes.
