# tts-polyphone: Chinese polyphone pronunciation — recording environment

This video is a self-contained static explainer page, no external service or
credentials are needed.

- `zh-CN/site/index.html` / `en-US/site/index.html` — the page shown in frame;
  `shared/site/serve.mjs` is a zero-dependency Node static server for the
  locale's `site/` directory.
- `scene.json` declares the server in `setup.launch` (`node site/serve.mjs
  <port>`, zh-CN `38886`, en-US `38887`, with an HTTP 200 readiness probe). It
  starts automatically before `check`/`record` and stops on cleanup, or reuses
  an already running server.
- `film-src/{intro,outro}/` — full `surface: "film"` sub-scene sources
  (HTML canvas + cues + TTS/subtitle settings). The main scene references them
  with `action: "include"`, `project: "film-src/intro"` / `"film-src/outro"`,
  `record: true`, so recording the main scene renders the film cards first and
  copies the generated clips to gitignored `assets/includes/`; no prebuilt
  `assets/film-*.mp4` is stored in the repo or source archive.
- `shared/assets/bgm.mp3` — background music.


> Path note: the commands below run from `videos/<slug>/` in the repository
> checkout (docs live under `shared/source/`, scene scripts under
> `shared/scripts/`). If you extracted a locale source zip, shared files are
> expanded at its root: docs help is under `source/`, scene scripts under `scripts/`; included film sub-scenes live under `film-src/`.

## Re-record

```bash
# Record each locale with Video Studio: setup.launch starts the site and the
# include steps record film-src/{intro,outro} first, then expand them into the
# main timeline. No prebuilt film clips are needed.
# First use on a fresh project/source zip: review script list + hash and enable project scripts trust
# (optional on the panel path: Scene tab -> allow project scripts; repeat after editing scripts/)
node /path/to/aiti-video-studio/cli/main.mjs trust zh-CN --yes
node /path/to/aiti-video-studio/cli/main.mjs record zh-CN --json
node /path/to/aiti-video-studio/cli/main.mjs record en-US --json
# check is a dry run and reuses existing sub-scene runs recorded above:
node /path/to/aiti-video-studio/cli/main.mjs check zh-CN
node /path/to/aiti-video-studio/cli/main.mjs check en-US
```

Manual preview/rehearsal: `node zh-CN/site/serve.mjs 38886` (or any static
server for `zh-CN/site/`); the scene reuses a ready port. The scene scrolls the
page sections through DOM `evaluate` actions and clicks nothing external, so no
browser extension, account or model key is required. Keep the 1280x720 viewport
declared in `scene.json`. Only Node.js and Video Studio (plus network for the
TTS pipeline) are required.
