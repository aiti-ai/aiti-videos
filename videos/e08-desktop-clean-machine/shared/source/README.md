# E08 desktop clean-machine — capture environment

This directory contains the real Linux/Xvfb desktop capture pipeline and the
environment helper for the E08 video. The final clip is composed by Video
Studio from the real desktop clips (`shared/assets/raw/*.mp4`), deterministic
film-card intro/outro sources (`film-src/`) and TTS narration/subtitles; the
scene uses a tiny media-only local server (`shared/site/serve.mjs`) declared in
`setup.launch`.

## Files

- `Dockerfile` — clean Ubuntu 24.04 virtual desktop (Xvfb, openbox, xfce
  panel/tray, xfce4-terminal, xdotool, wmctrl, ffmpeg, Noto CJK, WebKitGTK,
  Node 22, npm, bun). It contains **no pi-web** so the recording starts from a
  truly clean machine.
- `run.sh` — container entrypoint: starts Xvfb :99, a D-Bus session for the
  unprivileged demo user `desk`, and `session.sh`.
- `session.sh` — starts openbox + xfce4-panel, opens the terminal running
  `term.sh`, waits for the flow, and runs `captions.mjs`.
- `term.sh`, `flow.sh` — the 12 recorded steps (install deb, clean state, click
  icon, install pi-web from the launcher UI, add/enter instance, back to
  launcher, close to tray/single instance, service control plane, foreign port
  refusal, stale record healing, login autostart, teardown). Every step is a
  real x11grab clip + timeline entry.
- `captions.mjs`, `timeline.ndjson` — legacy standalone captioned cut assembler
  (1920x1080, burned Chinese step titles) kept for reproducing the original
  evidence clip.
- `setup-env.sh` — one-command image / deb / capture / raw-clip conversion.
- `../assets/raw/*.mp4` — the remuxed real desktop clips referenced by the
  Video Studio scene.
- `zh-CN/film-src/` and `en-US/film-src/` — full `surface: "film"` sub-scenes;
  the main scene references them via `include` steps with `record: true` and
  renders them automatically (no prebuilt `assets/film-*.mp4`).

## Prerequisites

- Docker.
- `ffmpeg` and `ffprobe` on the host (converting remuxed MKV -> MP4).
- A checkout of <https://github.com/aiti-ai/aiti-ai> (`AITI_AI_DIR`) at the
  version being demonstrated, plus Rust/Cargo to build the desktop shell binary
  once if it is not already built (`integrations/aiti-desktop-widget`, Tauri 2;
  see `integrations/pi-web-desktop/README.md`). Set `AITI_DESKTOP_WIDGET_BIN`
  to reuse an existing shell binary.
- `aiti-video-studio` CLI for rendering the film cards and the final narrated
  scene.


> Path note: the commands below run from `videos/<slug>/` in the repository
> checkout (docs live under `shared/source/`, scene scripts under
> `shared/scripts/`). If you extracted a locale source zip, shared files are
> expanded at its root: docs help is under `source/`, scene scripts under `scripts/`; included film sub-scenes live under `film-src/`.

## Re-record

```bash
# Build the clean desktop image (once):
./shared/source/setup-env.sh image

# Build the pi-web-desktop deb from the aiti-ai checkout:
AITI_AI_DIR=/path/to/aiti-ai ./shared/source/setup-env.sh deb

# Run the real clean-desktop flow (4-5 min) and convert raw MKV clips to
# shared/assets/raw/*.mp4 (the output dir also keeps raw/, timeline.ndjson,
# flow.log, setup log and the legacy captioned cut):
AITI_AI_DIR=/path/to/aiti-ai ./shared/source/setup-env.sh capture

# Record the Video Studio scene for both locales (include steps render the
# film-src intro/outro sub-scenes automatically):
# First use on a fresh project/source zip: review script list + hash and enable project scripts trust
# (optional on the panel path: Scene tab -> allow project scripts; repeat after editing scripts/)
node /path/to/aiti-video-studio/cli/main.mjs trust zh-CN --yes
node /path/to/aiti-video-studio/cli/main.mjs record zh-CN --json
node /path/to/aiti-video-studio/cli/main.mjs record en-US --json
# check is a dry run and reuses the sub-scene runs recorded above:
node /path/to/aiti-video-studio/cli/main.mjs check zh-CN
node /path/to/aiti-video-studio/cli/main.mjs check en-US
```

`capture` defaults the output directory to
`~/.cache/aiti-videos/e08-desktop-clean-machine/out-<timestamp>`; override with
`AITI_E08_OUT`. The deb mount is `/deb`, this directory is mounted read-only at
`/scenario`, and the output dir is `/out`; the desktop capture is 1920x1080 at
15 fps, while the Video Studio scene trims the media clips into the 1280x720
timeline with narration and subtitles. `setup-env.sh all` runs image + deb +
capture in order. `flow.sh` requires the deb filename pattern
`/deb/pi-web-desktop_*.deb` and real exit codes are shown at every step.

`zh-CN/film-src/` and `en-US/film-src/` are recorded automatically as included
film sub-scenes; no prebuilt film clips are stored. All paths shown in the
desktop use the clean `desk` user (`/home/desk`), never a host home directory.
