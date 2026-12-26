# IM channels phone demo — recording environment

The isolated pi-web + managed cc-connect environment is initialized
automatically by the scene through `setup.launch`:

- `setup.launch` runs `scripts/env-prepare.mjs --profile im --phase pre` (`wait:true`)
  to reset the cache root `~/.cache/aiti-videos/im-channels-phone-demo`: clean agent
  with the fixed demo session fixture (`scripts/fixtures/demo-session.jsonl`, id
  `01a2af66-7807-7584-809a-a566cf047c56`, title `演示工作区`), clean workspace,
  clean WeChat-only config template (display `full`, no DingTalk), and
  `instances.json` pointing the managed cc-connect instance at the cache dir.
- A declarative Docker service mounts the cache root at `/workspace/im-demo` and
  starts `aitiai/pi-web:v0.25.0-aiti.1-core` on `127.0.0.1:30141`.
- A second `wait:true` step (`--phase post`) runs after pi-web is ready: it installs
  the cc-connect binary into the extension data dir if missing, starts the managed
  instance and waits until the WeChat channel reports online.
- `setup.cleanup: default` removes the container; every launch restores the
  deterministic start state automatically.

## Prerequisites

- Docker with network access (`aitiai/pi-web:v0.25.0-aiti.1-core` is declared
  in `scene.json`; edit the image tag there to use another version). The first prepare
  downloads the cc-connect binary through the built-in `aiti-channels`
  installer.
- A prepared pi models file at `~/.pi/agent/models.json` (`AITI_MODELS_FILE`
  override) containing provider `zai-coding-cn` / model `glm-5.3-flash`
  (`AITI_PROVIDER` / `AITI_MODEL` overrides). Written into the isolated agent
  with mode `0600`; never printed.
- A real **WeChat ilink bot token** for the `weixin` platform (the recording
  starts with WeChat already bound and online). Provide one of:
  - `AITI_IM_WECHAT_TOKEN` or `AITI_IM_WECHAT_TOKEN_FILE` (default
    `~/.config/aiti-videos/im-wechat.token`, one token line), optionally
    `AITI_IM_WECHAT_BASE_URL`; or
  - a complete WeChat-only config template at
    `~/.config/aiti-videos/im-channels-template.toml` or `AITI_IM_TEMPLATE`,
    using the container paths `/workspace/im-demo/{project,data,cc-connect.toml}`
    and platform `type = "weixin"` (no DingTalk). Remove the cached
    `~/.cache/aiti-videos/im-channels-phone-demo/template/cc-connect.toml` after
    changing the token/template so the next launch regenerates it.
- A **DingTalk internal app** in Stream mode with AppKey (`clientId`) and
  AppSecret (`clientSecret`). Store them outside the repository in
  `~/.config/aiti-videos/im-channels-secrets.json` (mode `0600`):
  `{"clientId":"...","clientSecret":"..."}`, or pass `AITI_IM_CLIENT_ID` /
  `AITI_IM_CLIENT_SECRET`. Optional `agentId` is supported.
- `aiti-video-studio` CLI/panel and `ffmpeg`/`ffprobe`.

## Scene scripts and credentials

No credential value is stored in `scene.json`, scripts, subtitles or results.
The scene uses the existing script-action mechanism for stage checks and
privacy handling (all under `shared/scripts/`):

- `prepare-ui.mjs` waits for the demo session, captures the managed instance
  pid, hides dev-only chrome and installs the visual privacy layer.
- `wx-back.mjs` returns from the WeChat detail view, terminates the detached
  `weixin setup` child and removes the generated QR file so the dormant
  setup-status poll cannot overwrite the next credential form.
- `fill-creds.mjs` reads DingTalk credentials from
  `AITI_IM_CLIENT_ID` / `AITI_IM_CLIENT_SECRET` or the prepared JSON file
  (`AITI_IM_SECRETS_FILE`, default
  `$HOME/.config/aiti-videos/im-channels-secrets.json`), fills the form with
  real focused keyboard input, logs only field lengths and refuses placeholder
  credentials.
- Wait/verify helpers poll real state instead of fixed sleeps:
  `wait-instance.mjs` (new pid after restart), `wait-dingtalk.mjs` (management
  API reports both channels online), `verify-display.mjs` (display `compact`
  hot-applied with the same instance pid), `wait-chat-reply.mjs` (bridge
  session receives `收到` and the workbench renders the exchange),
  `show-config.mjs` (asserts the raw config editor is masked before recording).

On-screen privacy: scene redaction plus recording-only styles cover credential
inputs, WeChat channel option rows, the generated QR image, raw `config.toml`
textarea and log panes. Run an OCR pass over final frames before publishing.

## Re-record

From `videos/im-channels-phone-demo/` (repository layout; an extracted source
zip has the same scripts under `source/` and scene scripts/fixtures at
`scripts/`):

```bash
# Record each locale: setup.launch prepares/cleans the environment and include
# steps render the film-src/{intro,outro} sub-scenes first (no prebuilt clips).
# First use on a fresh project/source zip: review script list + hash and enable project scripts trust
# (optional on the panel path: Scene tab -> allow project scripts; repeat after editing scripts/)
node /path/to/aiti-video-studio/cli/main.mjs trust zh-CN --yes
node /path/to/aiti-video-studio/cli/main.mjs record zh-CN --json
node /path/to/aiti-video-studio/cli/main.mjs record en-US --json
# check is a dry run and reuses the sub-scene runs recorded above:
node /path/to/aiti-video-studio/cli/main.mjs check zh-CN
```

The scene starts from display `full`, restarts the managed instance,
regenerates the WeChat rebind QR (visually masked), binds DingTalk through the
form, waits for both channels online, switches IM output to `compact` (hot
applied with the same pid), walks the IM Channels panel (overview / project /
session workbench reply `收到` / automation / config / danger zone) and ends
with the cross-platform film outro.

`shared/assets/raw.mp4` is the privacy-masked zh-CN screen capture of the final
take (reference only; no narration or subtitles).
