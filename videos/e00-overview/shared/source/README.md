# E00 pi-web overview — recording environment

The recording environment is prepared automatically by the scene. `scene.json`
declares declarative `setup.launch` steps:

- `setup.launch` runs `scripts/env-prepare.mjs --profile e00 --phase pre` as a one-shot
  `wait:true` node step: it recreates `~/.cache/aiti-videos/e00-overview` (`agent/`,
  `data/`, `workspace/`) and writes a clean agent from the prepared models file
  (mode 0600, credentials never printed).
- A declarative Docker service then mounts those dirs and starts the isolated
  `aitiai/pi-web:v0.25.0-aiti.1-core` container on loopback port `30244`, with
  `ready` URL waiting for pi-web HTTP 200.
- `setup.cleanup: default` removes the container at run end; no long-lived
  wrapper or manual reset/cleanup step is needed between takes or locales.

## Prerequisites

- Docker with network access; the official image
  `aitiai/pi-web:v0.25.0-aiti.1-core` is declared in `scene.json` (edit the image
  tag there to use another version).
- A prepared pi models file at `~/.pi/agent/models.json` (override with
  `AITI_MODELS_FILE`). The profile reads provider `opencode-go` / model
  `deepseek-v4.1-flash` and copies all providers into the demo agent; override
  with `AITI_PROVIDER` / `AITI_MODEL` if needed.
- `aiti-video-studio` CLI/panel and `ffmpeg`/`ffprobe`.

## Re-record

From `videos/e00-overview/` (repository layout; in an extracted source zip the
same files are under `source/`, and the scene script is at `scripts/`):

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

The scene opens a new session in `/tmp/e00-demo-workspace` inside the
container, shows the model picker, receives a live model reply and one real
`bash` tool call (`echo hello`), then opens the extensions manager. The only
tool call is that real bash command; no project files are read or modified.

`shared/assets/raw.mp4` is the latest full timeline capture before subtitles and
narration were overlaid. `zh-CN/film-src/` and `en-US/film-src/` are full film sub-scenes referenced by
the main scene with `include` + `record: true`; recording renders them into
gitignored sub-scene runs and `assets/includes/` automatically (no prebuilt film
clips).
