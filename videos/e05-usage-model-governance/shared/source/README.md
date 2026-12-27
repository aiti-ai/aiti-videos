# E05 用量、统计与模型治理 · 录制源说明 / E05 Usage, stats & model governance · capture source

## 中文

录制环境为 `aiti-demos` 本地静态导出（真实工作台 UI + 录制好的 mock 数据，无后端、无模型调用）。`scene.json` 的 `setup.launch` 运行 `scripts/site-env.mjs` 在 `127.0.0.1:30248` 起零依赖静态服务（`ready` 探测后开录，`setup.cleanup: "default"` 结束时停止）。

### 演示流程

1. 打开工作台并高亮顶部「会话信息」按钮（tokens / 费用 / 上下文占比），点开 `.session-info-popover`：Token 输入 2,681 / 输出 536 / 缓存读 16,473 / 总计 19,690 / 费用 $0.0377 / 上下文 3.7% / 272k / 平均缓存命中率 86%（数字来自录制 fixture，随版本可能小幅变化，脚本只断言字段存在）。
2. 向下滚动会话信息面板到 **剩余额度**：OpenAI Codex 当前会话（Weekly 59% · 5h 77% · Credits Unlimited）、DeepSeek ¥86.4、Kimi Coding monthly 26%、OpenCode Go 已耗尽（daily 12% · 限流）、OpenRouter Monthly limit $6.40 / $20、Volcano Ark Plan 5h 720000 / 2000000 · 64% 已用、Z.AI Coding CN 1w 4200000 / 10000000 · 58% 已用。按 Esc 关闭。
3. 应用中心 → **AI 用量报表**（`aiti-ai-usage`）：**总览**页给出今天 / 近 7 天 / 近 30 天 / 全部的 KPI 卡（tokens、费用、消息数、请求数等）、按天堆叠趋势图与 Top 模型；**模型**页列出每个 agent/provider/model 的调用、tokens、费用与占比；**维度**页以「工作区 × Provider」交叉热力表展示分布，再切 **桑基** 查看流量走向；**趋势**页按 provider/模型/agent 画折线并可切到表格；按 Esc 关闭。
4. 应用中心 → **模型可用性**（`panel:aiti-model-check:panel`）：状态页显示共 5 个已配置模型 —— demo (2 可用) / demo-lite (1 限流) / demo-plan (1 未探测) / demo-vision (1 异常)；切到 **余额** 页（demo 66.66 CNY、demo-lite 38% monthly quota、demo-plan 待查、demo-vision Out of credit）；切到 **历史** 页（5 条探测：HTTP 200 / 500 / 429，含耗时与说明）。
5. 关闭右栏，应用中心 → **模型管理**（`widget:aiti-model-wizard:aiti-model-wizard-open`，`.amw-shell`）：显示「发现 3 个新模型」（demo-large-v2 / demo-vision / demo-lite-mini，支持全选/反选/启用/忽略）、已配置 provider demo（2 模型 + key）、连接配置与多 Key 轮转（多把 key 自动轮转分摊限流）；按「取消」关闭。

### 范围说明（mock 边界）

静态演示站已由 aiti-demos `mock/ai-usage.ts` 补齐 `aiti-ai-usage` 用量报表接口（`/api/extensions/aiti-ai-usage/*` 的静态 mock）：总览、模型、Keys、维度、趋势、输入、会话与目录账单均返回同一份合成数据（约 290 条消息事件派生，日期相对当前时间）。因此本片直接录用量报表的真实界面；「用量与统计」同时包含真实可交互的会话信息面板（tokens/费用/上下文/缓存）与剩余额度区块；「模型治理」以模型可用性（状态/余额/历史）与模型管理（模型目录/新模型发现/多 Key 轮转）呈现。

### 环境要求与重录

- 一份 `aiti-demos` 静态构建产物：默认 `~/workspace/aiti-demos/out`（录制时 `web 0.25.0-aiti.3` / pi 1.12.0，含 2026-12-27 新增的 `ai-usage` mock；可用 `AITI_DEMOS_OUT` / `AITI_DEMOS_DIR` 覆盖）。209 MB 导出不随视频源包分发。
- `aiti-video-studio` 面板/CLI、Chromium、ffmpeg/ffprobe、edge-tts 网络；无需模型 key、账号或凭据。
- 字幕 `subtitleMode: "burned"`，scene 用 `subtitle.style: "minimal"`；页面加固脚本禁用动画并隐藏 12 秒后弹出的「发现新模型」绿色 toast。
- 审阅打印的脚本清单与 hash 后，对每个语言目录执行一次 trust 再录制：

```bash
node <studio>/cli/main.mjs trust zh-CN --yes
node <studio>/cli/main.mjs trust en-US --yes
node <studio>/cli/main.mjs record zh-CN --json
node <studio>/cli/main.mjs record en-US --json
```

## English

Recorded on the `aiti-demos` local static export (real workbench UI + recorded mock data; no backend, no model calls). `scene.json` `setup.launch` runs `scripts/site-env.mjs` on `127.0.0.1:30248` (zero-dependency static server with a `ready` probe; stopped at run end via `setup.cleanup: "default"`).

### Demo flow

1. Open the workbench and highlight the top **Session info** button (tokens / cost / context share); open `.session-info-popover`: tokens input 2,681 / output 536 / cache read 16,473 / total 19,690 / cost $0.0377 / context 3.7% / 272k / avg cache hit rate 86% (recorded fixture numbers may drift slightly across builds; assertions only check the fields exist).
2. Scroll the Session info panel down to **Remaining quota**: OpenAI Codex current session (Weekly 59% · 5h 77% · Credits Unlimited), DeepSeek ¥86.4, Kimi Coding monthly 26%, OpenCode Go exhausted (daily 12% · rate limited), OpenRouter Monthly limit $6.40 / $20, Volcano Ark Plan 5h 720000 / 2000000 · 64% used, Z.AI Coding CN 1w 4200000 / 10000000 · 58% used. Close with Esc.
3. App Center → **AI Usage Report** (`aiti-ai-usage`): **Overview** shows Today / 7 days / 30 days / All-time KPI cards (tokens, cost, messages, requests), a stacked daily trend chart and Top models; **Models** lists calls, tokens, cost and share per agent/provider/model; **Pivot** builds a workspace × provider heatmap and switches to **Sankey** to see flow; **Trend** plots provider/model/agent lines and switches to a table; close with Esc.
4. App Center → **Model availability** (`panel:aiti-model-check:panel`): Status tab lists 5 configured models — demo (2 available) / demo-lite (1 limited) / demo-plan (1 unprobed) / demo-vision (1 Error); switch to **Balance** (demo 66.66 CNY, demo-lite 38% monthly quota, demo-plan 待查/Not queried yet, demo-vision Out of credit); switch to **History** (5 probes: HTTP 200 / 500 / 429 with latency and detail).
5. Close the right panel; App Center → **Model management** (`widget:aiti-model-wizard:aiti-model-wizard-open`, `.amw-shell`): "Found 3 new models" (demo-large-v2 / demo-vision / demo-lite-mini — select all/invert/clear/enable/edit/ignore), configured provider demo (2 models + key), connection settings and Multi-key rotation (multiple keys auto-rotate to spread rate limits); close with Cancel.

### Scope note (mock boundaries)

The static demo now ships `mock/ai-usage.ts` in aiti-demos, which serves the `aiti-ai-usage` report endpoints (`/api/extensions/aiti-ai-usage/*`) from one synthetic dataset: overview, Models, Keys, Pivot, Trend, Input, Sessions and Catalog all return coherent mock data (~290 synthetic message events, dates anchored to the current time). This clip therefore records the real report UI. "Usage and stats" also includes the interactive Session info panel (tokens/cost/context/cache) and the Remaining quota block; "model governance" is shown through Model availability (Status/Balance/History) and Model management (model catalog, new model discovery, multi-key rotation).

### Prerequisites and re-record

- An `aiti-demos` static build (recorded against `web 0.25.0-aiti.3` / pi 1.12.0, with the 2026-12-27 `ai-usage` mock; override `~/workspace/aiti-demos/out` via `AITI_DEMOS_OUT` or `AITI_DEMOS_DIR`). The 209 MB export is not vendored in the source bundle.
- `aiti-video-studio` panel/CLI, Chromium, ffmpeg/ffprobe, edge-tts network. No model key, account or credential is needed.
- `subtitleMode: "burned"`, scene uses `subtitle.style: "minimal"`; page hardening disables animations and hides the delayed "new models discovered" green toast.
- After reviewing the printed script list/hash, approve trust once per locale then record:

```bash
node <studio>/cli/main.mjs trust zh-CN --yes
node <studio>/cli/main.mjs trust en-US --yes
node <studio>/cli/main.mjs record zh-CN --json
node <studio>/cli/main.mjs record en-US --json
```
