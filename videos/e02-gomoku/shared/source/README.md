# E02 gomoku — recording environment

The isolated pi-web + Vite gomoku demo environment is initialized automatically
by the scene through `setup.launch`:

- `setup.launch` runs `scripts/env-prepare.mjs --profile e02 --phase pre` (`wait:true`)
  to reset the cache root `~/.cache/aiti-videos/e02-gomoku`: clean agent, isolated
  data dir with disabled noisy extensions and persisted `frame-ancestors`
  allow-list for `http://127.0.0.1:5173`, and demo-root restored from the cached
  pristine template when present.
- A declarative Docker service starts `aitiai/pi-web:v0.25.0-aiti.1-core` with
  loopback ports `30141` (pi-web) and `5173` (Vite demo) and waits on the pi-web URL.
- A second `wait:true` step (`--phase post`) runs after pi-web is ready: on first
  use it releases the built-in demo projects via the quickstart API into
  `/workspace/demo-root`, installs their npm dependencies and caches the pristine
  tree in `template-demo-root`; later launches are fast resets.
- `setup.cleanup: default` removes the container at run end.

## Prerequisites

- Docker with network access (`aitiai/pi-web:v0.25.0-aiti.1-core` is declared in
  `scene.json`; edit the image tag there to use another version).
- A prepared pi models file at `~/.pi/agent/models.json` (override with
  `AITI_MODELS_FILE`) containing `zai-coding-cn` with `GLM-5.3-Flash`. The clean
  demo agent gets only that provider, default provider `zai-coding-cn`, default
  model `glm-5.3-flash` (`AITI_PROVIDER` / `AITI_MODEL` overrides). Credentials
  stay in the local cache, mode `0600`, never printed or committed.
- Network access on first initialization (demos download + npm install).
- `aiti-video-studio` CLI/panel and `ffmpeg`/`ffprobe`.

## Re-record

From `videos/e02-gomoku/` (repository layout; an extracted source zip has the
same scripts under `source/` and scene scripts at `scripts/`):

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

The AI runs inside the container, so the Vite demo on container port 5173 is
reachable from the host browser via the mapped loopback port. The scene asserts
page state with `verify`/`expect` gates: initial empty board, composer ready,
brief attached, black stone present, white reply present, and the final result.
The en-US take stops after the second AI move, asserts the board stayed at two
black stones, then has the AI write and run the finishing program.

`zh-CN/film-src/` and `en-US/film-src/` are full film sub-scenes referenced by
the main scene with `include` + `record: true`; recording renders them into
gitignored sub-scene runs and `assets/includes/` automatically (no prebuilt film
clips).
