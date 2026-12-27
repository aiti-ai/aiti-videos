# aiti-videos

English | [简体中文](./README.zh-CN.md)

Static video site for aiti projects and extensions — stores **source assets + `scene.json` + final clips**, separate from the [aiti-docs](https://github.com/aiti-ai/aiti-docs) documentation site.

- Primary site: <https://video.aiti.pw/>
- English site: <https://video.aiti.pw/en/>
- Backup: <https://video-gh.aiti.pw/> (GitHub Pages)

## About aiti

This project is part of the **aiti** ecosystem — a personal AI development workbench powered by [pi](https://pi.dev): **aiti-agent** (a self-hosted web workbench built on the open-source [pi-web](https://github.com/aiti-ai/aiti-ai)) plus debug injection into mainstream dev tools (aiti-devtools) and a rich extension system.

- Workbench & monorepo: <https://github.com/aiti-ai/aiti-ai> · Gitee mirror: <https://gitee.com/aiti-ai/aiti-ai>
- Site: <https://aiti.pw>
- Live demo: <https://demo.aiti.pw/>
- Video site: <https://video.aiti.pw/>
- Source: <https://github.com/aiti-ai/aiti-videos> · Gitee mirror: <https://gitee.com/aiti-ai/aiti-videos>

## Made with aiti-video-studio

Every video on this site is recorded and composited with **aiti-video-studio** (Video Studio, a pi-web extension): an AI writes a `scene.json` script → deterministic Playwright replay of a real browser → CDP frame capture → TTS narration and subtitles → ffmpeg compositing (overlays, camera moves, transitions, ducked music) → final clip with automated verification. To see what it looks like, start with the first video, [video-studio Feature Tour](https://video.aiti.pw/en/feature-tour-showcase/) — one clip walks through the whole video pipeline.

**Videos come with source code**: the "Source assets & scene.json" trigger on every player page and card offers the full source of that video (`scene.json`, the captured `site/` pages, music, etc.) as a per-file list, a zip download assembled in your browser, and GitHub / Gitee links to `videos/<slug>` — follow "Reproducing a scene recording" to re-record your own version.

## Directory and locale rules

**Source directory names and site URLs are two separate things:**

- Source directories use BCP 47 language tags: `videos/<slug>/zh-CN/` and `videos/<slug>/en-US/` (matching the `languages` keys in `meta.json`).
- Site URLs follow aiti-docs: Chinese at the root `/<slug>/`, English under `/en/<slug>/`. The prefix comes from mapping the locale to a URL prefix in `LOCALE_PATHS` in `tools/lib.mjs` (`zh-CN` → `""` → `/`, `en-US` → `"en"` → `/en/`). The directory name is not part of the URL.
- Language switching: similar to aiti-docs, catalog pages (`/` and `/en/`) pick a language automatically from the browser languages (`zh*` → `/`, everything else → `/en/`) unless you have chosen manually; clicking the language switch in the header remembers the choice locally (`localStorage`), which takes precedence over the browser languages afterwards. Video pages never auto-redirect (direct links are unaffected), and search-engine crawlers are not redirected; pages keep the language switch links in the header and declare the zh/en pairs via `hreflang`.

```text
videos/<slug>/
  meta.json                    # slug/order/publishedAt/languages/subtitleMode/tags/titles/summaries/durationMs
  shared/                      # locale-neutral source assets (optional), same relative paths as in a locale dir
    assets/                    # e.g. raw captures, bgm, etc.
    scripts/                   # shared scripts (used by some videos)
    site/ film/ ...            # other locale-neutral source files
    source/README.md           # recording environment and re-record notes for this video
  zh-CN/                       # Chinese locale dir, published at /<slug>/
    scene.json                 # Video Studio scene (original archive)
    site/index.html            # capture target page (when recording a web page)
    film/index.html            # full surface: "film" scene source (when the whole video is code-rendered)
    assets/                    # locale-specific source assets
    film-src/intro/{scene.json,film/index.html}  # film intro sub-scene (rendered during record)
    film-src/outro/{scene.json,film/index.html}  # film outro sub-scene (rendered during record)
    out/                       # final.mp4 / final.srt / final.vtt / chapters.txt / poster.jpg
  en-US/                       # English locale dir, same layout as zh-CN, published at /en/<slug>/
```

- Shared assets: files that are identical across locales (raw capture footage, bgm, film intro/outro, generic scripts) live once under `videos/<slug>/shared/` using the same relative path they would have in a locale directory; `scene.json` still references them as `assets/...`. Lookup order for any locale-relative source path is **locale dir first, then `shared/`**, so a locale can override a shared file. `tools/check.mjs` fails on locale copies that are identical to `shared/` and warns on identical files that are still duplicated across locales.
- Adding a language: add a locale directory (e.g. `ja-JP/`) + a `meta.json` `languages` entry, and add the mapping in `LOCALE_PATHS` in `tools/lib.mjs` (e.g. `ja-JP` → `ja`, which publishes to `/ja/`).
- Optional interactive demo: `meta.json` may carry `demo: { "url": "https://…", "label"?: { "zh-CN": "…", "en-US": "…" } }`. The label defaults to a generic "Interactive demo" wording when omitted. The player page then shows an extra action button (with `?lang=zh|en` appended per locale) and the video wall card lists a matching link.
- Source assets: the build copies each locale's source files (everything except `out/` and generated renders, with `shared/` files expanded in unless overridden) to `dist/<prefix><slug>/source/` (Chinese `dist/<slug>/source/`, English `dist/en/<slug>/source/`). The "Source assets & scene.json" dialog on the site lists the files, offers single-file downloads and GitHub / Gitee links, and a "Download all sources" button that builds the zip in the browser. When extracted, `shared/` files are already at locale-relative paths (notes at `source/README.md`, scene scripts at `scripts/...`, not `shared/...`).
- Subtitles: `meta.json` `subtitleMode` picks the delivery mode: `burned` (captions burned into the picture, no `<track>`, no MP4 soft track), `track` (unburned video, player loads the sidecar VTT via `<track>`, no MP4 soft track), or `soft` (unburned video with a `mov_text` soft subtitle track in the MP4; the player also attaches the sidecar VTT `<track>`).
- Machine-readable catalogs: the build writes `dist/videos.json` (catalog/links/source manifests) and `dist/video-studio.json` (catalog with every locale `scene.json` embedded, for Video Studio / tools in one request).
- **Do not commit** Video Studio `runs/` intermediates (raw/program/shots/narration caches); keep only the deliverables under `out/` and the source assets.
- Source assets and clips must not contain internal domains, LAN IPs, absolute home paths or other sensitive values (`tools/check.mjs` checks this).

## Commands

```bash
node tools/check.mjs     # sanitize / bilingual pairing / file size / scene asset reference / shared dedupe checks
node tools/build.mjs     # validate and assemble the dist/ site
node tools/hydrate-shared.mjs <slug> [--lang <locale>]   # legacy Studio fallback: copy shared/ files into locale dir(s)
node tools/hydrate-shared.mjs <slug> --clean             # remove locale copies identical to shared/ after recording
python3 -m http.server 8080 -d dist   # local preview at http://127.0.0.1:8080/
```

## Add or update a video

1. Record and verify the clip in Video Studio (`final.mp4` / `final.srt` / `final.vtt` / `chapters.txt`).
2. Copy the sources into `videos/<slug>/zh-CN/` and `videos/<slug>/en-US/`: `scene.json`, `site/`, `assets/` (never generated `assets/film-*.mp4` or `assets/includes/`), `film-src/` (if any), and `out/`; write the recording environment notes to `videos/<slug>/shared/source/README.md`. Put files that are identical across locales once under `videos/<slug>/shared/` instead (e.g. raw capture footage, bgm, generic scripts) and remove the per-locale copies — `node tools/check.mjs` lists candidates.
3. Extract a poster (1280×720, run inside the locale directory):
   ```bash
   ffmpeg -ss 16 -i out/final.mp4 -frames:v 1 -q:v 3 out/poster.jpg
   ```
4. Fill in the Chinese/English titles, summaries, duration, tags and optional `publishedAt` in `videos/<slug>/meta.json`, then run `node tools/check.mjs && node tools/build.mjs` locally.
5. Commit and push to `main`; CI deploys the primary site and the GitHub Pages backup.

## Reproducing a scene recording

`target.url` in `scene.json` points to the local port used during recording and is kept as the original archive. Every scene initializes its own environment through `setup.launch`: static explainer videos start the zero-dependency `site/serve.mjs` server; live-product videos use declarative steps — one-shot `wait:true` scripts (`scripts/env-prepare.mjs --phase pre`) reset the isolated cache/config, structured Docker services declare image/volumes/ports/`ready` to start containers, and an optional `--phase post` runs after container readiness (release built-in demos / start cc-connect); Video Studio removes the containers at run end. No manual start/reset/cleanup step is required. Pure `surface: "film"` videos are the exception: they have no capture page or `target.url` and no `setup.launch` (it is not supported there) — the film runner serves the project directory itself over a loopback server and renders the HTML frame by frame.

Each video's environment notes and scripts live under `videos/<slug>/shared/` and are included in its source bundle; the notes are at `shared/source/README.md`:

| Video | Environment | Initialization |
|---|---|---|
| `feature-tour-showcase`, `tts-polyphone-demo` | Self-contained static HTML page | `setup.launch` runs `site/serve.mjs` automatically (no credentials; TTS needs network) |
| `code2video-threejs` | Pure `surface: "film"` scene (Three.js film HTML + localised copy; no capture page) | No `setup.launch` / script trust needed — the film runner serves the project itself (no credentials; TTS needs network) |
| `forbidden-city-3d` | Pure `surface: "film"` scene (fast AI procedural Three.js Forbidden City model; no capture page) | No `setup.launch` / script trust needed — the film runner serves the project itself (no credentials; TTS needs network) |
| `forbidden-city-snow` | Pure `surface: "film"` scene (snow-covered evolution of the procedural Three.js Forbidden City model; no capture page) | No `setup.launch` / script trust needed — the film runner serves the project itself (no credentials; TTS needs network) |
| `e00-overview` | Isolated pi-web container `:30244` + clean demo workspace | `env-prepare.mjs --profile e00 --phase pre` + declarative Docker service (`:30244`) |
| `e03-input-and-messages` | Isolated pi-web container `:30245` + clean demo workspace | `env-prepare.mjs --profile e03 --phase pre` + declarative Docker service (`:30245`); model copy from `~/.pi/agent/models.json` |
| `e04-extension-ecosystem` | aiti-demos static export served on loopback `:30246` | `setup.launch` runs `scripts/site-env.mjs` (default `~/workspace/aiti-demos/out`, `AITI_DEMOS_OUT` override) |
| `e01-multi-agent-panel` | aiti-demos static export served on loopback `:30247` | `setup.launch` runs `scripts/site-env.mjs` (same `AITI_DEMOS_OUT` / `AITI_DEMOS_DIR` contract) |
| `e05-usage-model-governance` | aiti-demos static export served on loopback `:30248` | `setup.launch` runs `scripts/site-env.mjs` (same contract) |
| `e06-pocket-cockpit` | 1280×720 phone-frame wrapper on `:30249` with a same-origin 390×844 iframe over the aiti-demos export | `setup.launch` runs `scripts/site-env.mjs` (wrapper in `<locale>/site/index.html`, demo export proxied at `/` and `/phone.html`) |
| `e02-gomoku` | Isolated pi-web `:30141` + real Vite gomoku demo `:5173` + built-in demos | `env-prepare.mjs` pre + Docker (`:30141`/`:5173`) + post (releases demos/npm deps once) |
| `e07-pi-web-bridge` | Isolated pi-web `:30243` + web terminal container `:7681` sharing the agent dir | `env-prepare.mjs --profile e07 --phase pre` + two declarative Docker services (linked) |
| `e08-desktop-clean-machine` | Clean Ubuntu 24.04/Xvfb desktop capture + media harness | `setup.launch` runs the media harness; capture source scripts live under `shared/source/` |
| `e09-service-ports` | Isolated pi-web container + built-in service ports demo (Docker) | `setup.launch` runs `shared/scripts/demo-env.mjs` for a cold start / reset |
| `im-channels-phone-demo` | Isolated pi-web + managed cc-connect with WeChat bound, clean demo session | `env-prepare.mjs` pre + Docker (`:30141`) + post (installs cc-connect once, waits WeChat online) |

Live environments read a prepared pi models file (default `~/.pi/agent/models.json`, `AITI_MODELS_FILE` override) and write credentials only into the local cache with mode `0600`; no secrets are committed or logged. IM also needs external WeChat/DingTalk credentials as described in its `shared/source/README.md`.

To reproduce a recording:

1. Open the project in Video Studio: add `videos/<slug>` as a workspace — each locale directory (`zh-CN/`, `en-US/`) is a project and the sibling `shared/` directory is used automatically as a read-only fallback root (reads fall back to `shared/`, writes stay in the locale directory). Older Video Studio builds without shared-root support: copy the locale directory to a working project directory and run `node tools/hydrate-shared.mjs <slug> --lang <locale>` first (or copy `videos/<slug>/shared/` into the locale directory manually); after recording, `node tools/hydrate-shared.mjs <slug> --clean` removes copies identical to `shared/` again. Never commit hydrated copies.
2. Enable **project scripts trust** once for that project (Scene tab → allow project scripts, the `POST projects/trust` API, or CLI `node .../cli/main.mjs trust <locale> --yes` after reviewing the printed script list/hash): `setup.launch`, `script` steps and checks share the script trust gate; `project.json` is not archived and trust is invalidated when scripts change.
3. Run `record` / `compose` (or `check` after a record) with the aiti-video-studio CLI or panel. `setup.launch` runs the environment initializer (or `site/serve.mjs` for static scenes) before capture, waits for readiness, and cleans up the service it started at run end (`setup.cleanup: default`). Subsequent runs reset the environment automatically; include steps with `record: true` render the film sub-scenes first. Pure `surface: "film"` videos skip steps 2–3's environment setup (no `setup.launch`, no scripts): just run `record`.

`film-src/{intro,outro}/` are full Video Studio `surface: "film"` scenes (scene.json + film HTML). Main scenes reference them with `{ "action": "include", "project": "film-src/intro", "record": true }` (and `film-src/outro`); `record` renders the sub-scenes first, copies the generated clips into gitignored `assets/includes/`, and expands them as timeline media. No prebuilt `assets/film-*.mp4` is stored in the repo or source bundle; `check` is a dry run and reuses existing sub-scene runs. Generated `film-src/*/runs/` and `assets/includes/` are never committed or archived.

## Deployment

- CI: `.github/workflows/deploy.yml` (`check` + `build`, then deploys the primary `video.aiti.pw` and the GitHub Pages backup `video-gh.aiti.pw`).
- Domains: `video.aiti.pw` (primary), `video-gh.aiti.pw` (CNAME → `aiti-ai.github.io`).

## License

MIT
