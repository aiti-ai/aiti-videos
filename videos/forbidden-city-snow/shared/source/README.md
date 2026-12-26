# forbidden-city-snow: snow-covered Forbidden City — recording environment

A pure `surface: "film"` scene (no browser capture page, no external service or
credentials). A copy of the `forbidden-city-3d` procedural model evolved into a
**dusk snow scene**: snow-covered roofs and courtyards, falling snow (three
camera-wrapped particle layers), icy water, warm windows against the cold blue
dusk, and the same 32 s central-axis flight.

This is a **fast AI-built procedural model** — a stylised architectural
visualisation, not a survey-grade reconstruction. Proportions, axis order and
roof types follow the public record; bracket sets, painted beams, ridge beasts
and side compounds are simplified. Richer detail would need more modelling
iterations.

- `zh-CN/scene.json`, `en-US/scene.json` — film scene: 32 s at 30 fps, 1280×720,
  five narration cues (edge TTS), burned bottom-bar subtitles + chapters.
- `zh-CN/film/index.html`, `en-US/film/index.html` — film page: loads the shared
  model, samples the flight keyframes, updates the snow particles + shadow
  frustum, and animates the title/end overlays as pure functions of t.
- `shared/film/palace.js` — the procedural snow scene:
  `createForbiddenCity(THREE)` returns the Three.js scene, landmarks, camera
  shots, flight keyframes, snow/shadow update helpers and materials. Everything
  is generated from code and procedural canvas textures (no models, photos or
  raster assets).
- `shared/film/vendor/three.module.min.js` — three.js 0.170.0 (MIT), resolved
  through the read-only shared root.
- `shared/assets/bgm.mp3` — synthetic winter ambient pad generated locally with
  ffmpeg (CC0), mixed under narration with ducking.

## Detail pass (tier-2)

`shared/film/palace.js` is the same parameterised module in both
`forbidden-city-3d` and `forbidden-city-snow` (`createForbiddenCity(THREE, { renderer, snow })`):

- Architecture: bracketed lintel bands (斗拱 instanced blocks/arms), painted beam
  texture, ridge-end ornaments and hip guardian beasts, name plaques on the main
  halls/gates, high-detail lattice-door facade texture, studded gate doors, marble
  balustrade finials and drain spouts, brick-textured city walls and gate blocks.
- New buildings: Tiren / Hongyi pavilions, Zhaode / Zhendu gates, Kunningmen,
  Shunzhenmen, Dui-xiu rockery with Yujing pavilion, richer six-palace courtyards
  (side halls + gates) and larger side-palace compounds.
- Furniture: bronze/gilded guardian lions, bronze vats with snow lids, sundial,
  jialiang, bronze turtles and cranes, tripod censers, golden miniature shrines
  (Jiangshan Sheji) and instanced palace lanterns (glowing + warm point lights in
  snow mode).
- Greenery: multi-cluster pine/cypress trees with branches and snow caps, garden
  shrubs and stone planters.
- Look: higher-resolution procedural textures with bump maps, sky image-based
  lighting (PMREM from the sky shader), soft cloud streaks in the sky shader,
  contact-shadow decals, grass/snow outer ground and the central imperial pathway.

## Re-record

`surface: "film"` has no `setup.launch` or scripts trust: the film runner serves
the project directory itself over a loopback static server. Only Node.js,
ffmpeg/ffprobe, Playwright Chromium and network access for edge TTS are needed.

```bash
# From the aiti-videos checkout root, point the CLI at a locale project:
node /path/to/aiti-video-studio/cli/main.mjs record videos/forbidden-city-snow/zh-CN --json
node /path/to/aiti-video-studio/cli/main.mjs record videos/forbidden-city-snow/en-US --json
# Look-dev without encoding (stills + sheet.jpg in a temp dir):
node /path/to/aiti-video-studio/cli/main.mjs still videos/forbidden-city-snow/zh-CN --at 3,8,15,21,27,31.5
```

Copy `runs/<run>/final.mp4`, `final.srt`, `final.vtt`, `chapters.txt` into
`<locale>/out/`, extract `out/poster.jpg` from the final clip, then delete
`runs/`. `shared/` is picked up automatically as a read-only fallback root.
