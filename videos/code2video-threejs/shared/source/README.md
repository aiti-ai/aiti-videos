# code2video-threejs: Three.js film — recording environment

A pure `surface: "film"` scene: there is no browser page to capture and no
external service or credentials. The film HTML draws a Three.js scene frame by
frame and is rendered directly by Video Studio's film runner in headless
Chromium (WebGL2 via SwiftShader; no GPU needed).

- `zh-CN/scene.json`, `en-US/scene.json` — film scene: `film.src` →
  `film/index.html`, 12 s at 30 fps, 1280×720, two narration cues (edge TTS).
- `zh-CN/film/index.html`, `en-US/film/index.html` — the Three.js film source,
  localised on-screen copy; `window.__seek(t, frame)` is a pure function of t.
- `shared/film/vendor/three.module.min.js` — three.js 0.170.0 (MIT), served to
  the film page through the read-only shared root (`../shared/film/...`).
- `shared/assets/bgm.mp3` — synthetic ambient pad generated locally with ffmpeg
  (CC0), mixed under the narration with ducking.

## Re-record

No `setup.launch` is involved (`surface: "film"` does not support it): the film
runner starts its own loopback static server, so no project-script trust or
external environment is required. Only Node.js, ffmpeg/ffprobe, Playwright
Chromium, and network access for edge TTS are needed.

```bash
# From the aiti-videos checkout root, point the CLI at the locale project:
node /path/to/aiti-video-studio/cli/main.mjs record videos/code2video-threejs/zh-CN --json
node /path/to/aiti-video-studio/cli/main.mjs record videos/code2video-threejs/en-US --json
# Look-dev without encoding (stills + sheet.jpg in a temp dir):
node /path/to/aiti-video-studio/cli/main.mjs still videos/code2video-threejs/zh-CN --at 1,3,5,7,9,11
```

Copy `runs/<run>/final.mp4`, `final.srt`, `final.vtt`, `chapters.txt` into
`<locale>/out/`, extract `out/poster.jpg` from the final clip, then delete
`runs/`. `shared/` next to the locale directory is picked up automatically as a
read-only fallback root (no `hydrate-shared.mjs` step needed); do not duplicate
`shared/` files into the locale directories.
