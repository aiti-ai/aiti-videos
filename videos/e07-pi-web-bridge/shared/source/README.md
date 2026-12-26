# E07 pi-web-bridge — recording environment

The pi TUI web terminal + local pi-web environment is initialized automatically
by the scene through `setup.launch`:

- `setup.launch` runs `scripts/env-prepare.mjs --profile e07 --phase pre` (`wait:true`)
  to reset the cache root `~/.cache/aiti-videos/e07-pi-web-bridge`: clean agent
  (`settings.json` includes `/opt/aiti/pi-plugins/pi-web-bridge`), workspace,
  installed terminal deps (`ws@8.18.0`, `@xterm/xterm@5.5.0`), host pi tool seeds
  and a copy of `scripts/terminal-server.mjs`.
- Two declarative Docker services start from `aitiai/pi-web:v0.25.0-aiti.1-core`:
  - `e07-web`: pi-web on loopback port `30243`, allowed host `piweb` so the
    terminal container can reach it through the Docker link;
  - `e07-term`: web terminal on `127.0.0.1:7681` (container entrypoint overridden
    to `node /term/terminal-server.mjs`, shared agent dir, fixed session id
    `a487404b-2463-4579-99b4-65ecd4c57962`, `PI_WEB_BRIDGE_BASE=http://piweb:30243`).
- Readiness probes wait for both HTTP endpoints; cleanup removes both containers.

## Prerequisites

- Docker with network access (`aitiai/pi-web:v0.25.0-aiti.1-core` is declared in
  `scene.json`; edit the image tag there to use another version).
- Node.js 22+ and npm on the host (only used once to install the terminal deps
  into the cache root; `NPM_REGISTRY` override supported).
- A prepared pi models file at `~/.pi/agent/models.json` (`AITI_MODELS_FILE`
  override) with the `opencode-go` provider; default model
  `deepseek-v4.1-flash`, thinking `max` (`AITI_PROVIDER` / `AITI_MODEL`
  overrides). Credentials are copied into the isolated agent with mode `0600`
  and never printed.
- `aiti-video-studio` CLI/panel and `ffmpeg`/`ffprobe`.

## Re-record

From `videos/e07-pi-web-bridge/` (repository layout; an extracted source zip
has the same scripts under `source/` and scene scripts at `scripts/`):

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

The TUI creates the fixed session on its first `/web` connect; opening the
browser URL with that session id attaches to the same session, so browser and
terminal share one conversation. Every check/record launch resets the demo
session and history automatically.

`shared/assets/raw.mp4` is the latest full timeline capture before subtitles
and narration were overlaid. `zh-CN/film-src/` and `en-US/film-src/` are full film sub-scenes referenced by
the main scene with `include` + `record: true`; recording renders them into
gitignored sub-scene runs and `assets/includes/` automatically (no prebuilt film
clips).
