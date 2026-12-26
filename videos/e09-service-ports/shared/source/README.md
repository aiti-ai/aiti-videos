# E09 服务端口管理 · 录制源说明 / E09 service ports · capture source

## 中文

录制环境是 Docker 中隔离的 pi-web 实例（复用 `aiti/piweb-test:latest` 镜像），服务是内置的五子棋 Vue demo（`examples/aiti-vue-demo`），运行在容器内的本地端口 5288。这里用 Docker 模拟一台内网电脑：云端容器、本地容器、本地内网主机上的服务都可以用同一套方式公开到公网。录制端通过 `127.0.0.1:30241` 访问 pi-web；5288 故意不映射到宿主，所以 AI 回复里的地址在公开之前无法从外部打开。

### 演示流程

1. 免费模型 `openrouter/free`（Free Models Router）在五子棋项目里启动 `npm run dev`，只回复一个纯文本链接 `http://127.0.0.1:5288/`。
2. msg-smart 拦截这个本地/回环链接；点「打开链接」显示浏览器无法访问仅内网可达的地址。卡片里的 `公开` 动作由 service-tunnels 通过 `msg-url-action` provider 提供：点击后打开浮动 URL 公开对话框，内部复用「服务端口」面板的 `AuthExposeSection` 布局（同一套表单、方案预设、上游选项与结果展示）。
3. 对话框打开时，旁白介绍公开方式（tunnel、本地 proxy、both、路由器端口映射 `portmap`、IPv6）与隧道 provider（cloudflared、localtunnel、serveo、bore、ngrok、SSH、devtunnel），并说明同一端口可同时开多条通道。
4. 先用 SSH 隧道演示：`host.docker.internal`、用户名 `user`、远程端口 `28080`、绑定地址 `127.0.0.1`、认证 `none`（确认弹窗）。打过补丁的 service-tunnels 库会同时返回 `http://host.docker.internal:28080/` 和 `http://127.0.0.1:28080/`；点击回环 URL 经宿主 sshd 打开五子棋棋盘。
5. 回到 AI 会话，点输入框底部的服务端口按钮打开「服务端口」面板，发现 5288 端口。用 `localtunnel` + `portal` 认证再次公开同一端口（one-factor 用户名密码登录，demo 用户；确认弹窗）。公网 `https://<随机>.loca.lt` URL 跳转到 portal 登录页，登录后打开五子棋棋盘。
6. 应用中心 → 服务端口打开同一面板，能看到 5288 上两条活动通道（ssh 与 localtunnel）。

### 环境要求

- 宿主已配置受限 SSH 隧道账号（`user`，仅密钥登录，只允许回环 `-R`）。演示用密钥会拷到容器内 `/home/node/.ssh/id_ed25519`（可用 `E09_SSH_KEY` 覆盖，默认外部文件 `~/.config/aiti-videos/e09-ssh-tunnel-id_ed25519`）。
- 需要一份最新的 `aiti-ai` 检出（含已构建的 service-tunnels 扩展 dist；包含共享 URL 公开对话框与「公开」文案）和一份支持 `bindHost` + 回环备用 URL 的 `service-tunnels` 库（基于 0.8.x rebase）会挂载到容器中。默认指向 `~/workspace/aiti-ai-worktrees/e09-service-ports` 与 `~/workspace/service-tunnels-worktrees/ssh-bindhost`，可用 `E09_AITI_WORKTREE`、`E09_ST_LIB` 覆盖。宿主共享 node_modules（`~/.pi/web/node_modules`、`~/workspace/aiti-ai/node_modules`、`~/workspace/service-tunnels/node_modules`）只读挂载。
- 首次启动时演示容器在自己的层里安装 `nginx` 与 `localtunnel`（`lt`）；不会改动宿主配置或 sshd。
- `demo-env.mjs <start|reset|stop>` 负责创建/启动/停止容器（`E09_*` 环境变量覆盖名称、端口与路径）。`reset` 会清空 `/tmp/e09-demo` 与容器日志并复用已安装的容器层，保证每次录制状态确定；`start` 可重复执行（配置写入是幂等的），scene 的 `setup.launch` 也直接用它冷启动。
- `shared/scripts/` 下的辅助脚本：`type-prompt.mjs` 填输入框提示词，`fill-ssh.mjs` 确定性填写共享 URL 公开表单，`open-popup.mjs` 打开结果 URL 并把录制切到弹窗页，`login-portal.mjs` 读取外部文件并键入 portal 凭据，`wait-board.mjs` 在 localtunnel 丢模块请求时重载重试，`allow-tunnel.mjs` 设置 localtunnel 提醒页绕过头。

### 凭据与隐私

任何凭据都不存放在 `scene.json`、脚本、字幕或结果中。录制辅助脚本读取外部 JSON 文件 `~/.config/aiti-videos/e09-service-ports.json`（权限 0600，可用 `E09_SECRETS_FILE` 覆盖），其中包含：

- `portalUser` / `portalPassword`：演示 portal 账号，由 `demo-env.mjs` 通过 `user-add` 写入。
- `openrouter`：免费模型的 provider 配置（baseUrl、api、apiKey、model）。

`scripts/login-portal.mjs` 用键盘事件输入凭据，只记录长度，并用不透明视觉层盖住密码输入框；scene 中也配置了 `#pw` 脱敏规则。录制浏览器通过 `scripts/allow-tunnel.mjs` 设置文档化的 `bypass-tunnel-reminder: true` 请求头跳过 localtunnel 提示页。页面 hardening 的 evaluate 步骤隐藏 Next dev 工具面板，并持续把渲染文本中的 `/home/...` 路径替换为 `/opt`，避免宿主家目录出现在画面里。

### 重录

1. 准备好上面的环境要求（Docker 镜像、代码检出、宿主 SSH 账号、外部凭据 JSON、SSH 密钥）。可选：执行 `node shared/scripts/demo-env.mjs reset` 重置为干净状态（scene 的 `setup.launch` 也会通过 `scripts/demo-env.mjs start` 直接冷启动，无需先 reset）。
2. 查看打印出的脚本列表与 hash 后，为每个语言目录批准一次项目脚本信任：
   `node <studio>/cli/main.mjs trust <本仓>/videos/e09-service-ports/zh-CN --yes`
   （`en-US` 同样执行一次）。这会在 `scene.json` 旁写入不提交的 `project.json`；修改 `scripts/` 或 `shared/scripts/` 后信任会失效，需要重新批准。信任是人工批准步骤，不随归档分发，也不会由 record 自动开启。
3. 每个语言目录用一条命令录制：
   `node <studio>/cli/main.mjs record <本仓>/videos/e09-service-ports/<lang> --json`
   （若 edge-tts 报无音频或免费模型/隧道超时则重试），录制完成后把 `scene.json`、`out/final.mp4`、`final.srt`、`final.vtt`、`chapters.txt`、`poster.jpg` 与 `auth/state.json` 归档回本仓。

## English

Recorded against an isolated pi-web instance in Docker (the existing `aiti/piweb-test:latest` image, no per-version rebuild), with the built-in gomoku Vue demo (`examples/aiti-vue-demo`) as the service on container-local port 5288. Docker stands in for an intranet machine: services on cloud containers, local containers and local LAN hosts can all be exposed the same way. The recorder reaches pi-web at `127.0.0.1:30241`; 5288 is intentionally not published to the host, so the URL in the AI reply is unreachable until exposed.

### Demo flow

1. Free model `openrouter/free` (Free Models Router) runs `npm run dev` in the gomoku project and replies with a plain link `http://127.0.0.1:5288/`.
2. msg-smart intercepts the link (local/loopback). Clicking Open link shows the browser cannot reach an intranet-only address. The card's 公开 (Expose) action is provided by service-tunnels via the `msg-url-action` topic: it opens a floating URL expose dialog that reuses the Ports-tab `AuthExposeSection` layout (same form, presets, upstream options and results).
3. While the dialog is open, narration introduces expose modes (tunnel, local proxy, both, router port-mapping `portmap`, IPv6) and tunnel providers (cloudflared, localtunnel, serveo, bore, ngrok, SSH, devtunnel), and notes that one port can run several channels at once.
4. The SSH tunnel is demonstrated first: `host.docker.internal`, username `user`, remote port `28080`, bind address `127.0.0.1`, auth `none` (confirm dialog). The patched service-tunnels library returns both `http://host.docker.internal:28080/` and `http://127.0.0.1:28080/`; the loopback URL opens the gomoku board through host sshd.
5. Back in the AI session, the composer's service-ports button opens the Services panel, which discovers port 5288. The same port is exposed again with `localtunnel` + `portal` auth (one-factor username/password sign-in, demo user; confirm dialog). The public `https://<random>.loca.lt` URL redirects to the portal login page; signing in reaches the gomoku board.
6. App Center → Service ports opens the same panel listing both active channels (ssh and localtunnel) on port 5288.

### Environment prerequisites

- The host has the restricted SSH tunnel account (`user`, key-only, loopback-only `-R`). The demo key is placed in the container at `/home/node/.ssh/id_ed25519` (overridable with `E09_SSH_KEY`, default external file `~/.config/aiti-videos/e09-ssh-tunnel-id_ed25519`).
- A current `aiti-ai` checkout (with built service-tunnels extension dist; includes the shared URL expose dialog and 公开 wording) and a `service-tunnels` library with `bindHost` + loopback alt URL support (rebased on 0.8.x) are mounted into the container. Defaults point at `~/workspace/aiti-ai-worktrees/e09-service-ports` and `~/workspace/service-tunnels-worktrees/ssh-bindhost`; override with `E09_AITI_WORKTREE` and `E09_ST_LIB`. Host shared node_modules (`~/.pi/web/node_modules`, `~/workspace/aiti-ai/node_modules`, `~/workspace/service-tunnels/node_modules`) are mounted read-only.
- On first start, the demo container installs `nginx` and `localtunnel` (`lt`) inside its own layer; no host configuration or sshd change is made.
- `demo-env.mjs <start|reset|stop>` creates/starts/stops the container (`E09_*` env vars override names, ports and paths). `reset` wipes `/tmp/e09-demo` and container logs while reusing the installed container layer for a deterministic take; `start` is idempotent and is what scene `setup.launch` uses for cold starts.
- Helper scripts in `shared/scripts/`: `type-prompt.mjs` fills the composer prompt; `fill-ssh.mjs` fills the shared URL expose form deterministically; `open-popup.mjs` opens result URLs and switches recording to the popup page; `login-portal.mjs` types portal credentials read from the external file; `wait-board.mjs` reloads and retries when localtunnel drops module requests; `allow-tunnel.mjs` sets the tunnel reminder bypass header.

### Credentials and privacy

No credential is stored in `scene.json`, scripts, subtitles or results. The capture helper reads the external JSON file `~/.config/aiti-videos/e09-service-ports.json` (mode 0600, overridable with `E09_SECRETS_FILE`) containing:

- `portalUser` / `portalPassword`: demo portal account seeded by `demo-env.mjs` via `user-add`.
- `openrouter`: provider config for the free model (baseUrl, api, apiKey, model).

`scripts/login-portal.mjs` types credentials with keyboard events, logs only lengths, and covers the password field with an opaque visual layer; the scene also has a `#pw` redaction rule. The recording browser skips the localtunnel interstitial using the documented `bypass-tunnel-reminder: true` header set by `scripts/allow-tunnel.mjs`. The page-hardening evaluate step hides the Next dev-tools portal and continuously rewrites `/home/...` paths in rendered text to `/opt`, so no host home path appears in frames.

### Re-record

1. Prepare the environment prerequisites above (Docker image, checkouts, host SSH account, external secrets JSON, SSH key). Optionally reset the Docker environment to a clean state: `node shared/scripts/demo-env.mjs reset` (scene `setup.launch` also starts it cold via `scripts/demo-env.mjs start`; no prior reset is required).
2. After reviewing the printed script list and hash, approve project scripts trust once per locale directory:
   `node <studio>/cli/main.mjs trust <this-repo>/videos/e09-service-ports/zh-CN --yes`
   (run the same for `en-US`). This writes an uncommitted `project.json` next to `scene.json`; any edit to `scripts/` or `shared/scripts/` invalidates trust and requires re-approval. Trust is a deliberate human approval step, is never archived, and is not auto-enabled by record.
3. Record each locale with one command:
   `node <studio>/cli/main.mjs record <this-repo>/videos/e09-service-ports/<lang> --json`
   (retry if edge-tts reports no audio or the free model/tunnel times out), then archive `scene.json`, `out/final.mp4`, `final.srt`, `final.vtt`, `chapters.txt`, `poster.jpg` and `auth/state.json` into this repository.
