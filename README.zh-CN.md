# aiti-videos

[English](./README.md) | 简体中文

aiti 项目与扩展的短视频静态站 —— 存放**源素材 + `scene.json` + 成片**，独立于 [aiti-docs](https://github.com/aiti-ai/aiti-docs) 文档站。

- 主站：<https://video.aiti.pw/>
- 英文站：<https://video.aiti.pw/en/>
- 备份：<https://video-gh.aiti.pw/>（GitHub Pages）

## 关于 aiti

本项目是 **aiti** 生态的一部分 —— 基于 [pi](https://pi.dev) 的个人 AI 开发工作台：**aiti-agent**（基于开源 [pi-web](https://github.com/aiti-ai/aiti-ai) 的自托管 Web 工作台）、面向主流开发工具的调试注入（aiti-devtools），以及丰富的扩展系统。

- 工作台与 monorepo：<https://github.com/aiti-ai/aiti-ai> · Gitee 镜像：<https://gitee.com/aiti-ai/aiti-ai>
- 官网：<https://aiti.pw>
- 在线 Demo：<https://demo.aiti.pw/>
- 视频站：<https://video.aiti.pw/>
- 源码：<https://github.com/aiti-ai/aiti-videos> · Gitee 镜像：<https://gitee.com/aiti-ai/aiti-videos>

## 用 aiti-video-studio 制作

本站所有视频都由 **aiti-video-studio**（Video Studio，pi-web 扩展）录制与合成：AI 编写 `scene.json` 脚本 → Playwright 确定性回放真实浏览器 → CDP 逐帧捕获 → TTS 旁白与字幕 → ffmpeg 合成（覆盖层、运镜、转场、配乐避让）→ 成片与自动验收。想先看它长什么样，从第一篇视频 [video-studio 新功能导览](https://video.aiti.pw/feature-tour-showcase/) 开始——一支片子走完整条视频制作流水线。

**视频也有源代码**：每个视频页与视频卡片上的「源素材与 scene.json」都提供该片的完整源素材（`scene.json`、录制页面 `site/`、配乐等）——可看文件清单、单文件下载或浏览器内生成 zip，也可走弹窗里的 GitHub / Gitee 链接看 `videos/<slug>` 目录；按「复现 scene 录制」即可重录出自己的版本。

## 目录与多语言规则

**源目录名与站点 URL 是两套东西**：

- 源目录按 BCP 47 语言标签命名：`videos/<slug>/zh-CN/`、`videos/<slug>/en-US/`（与 `meta.json` 的 `languages` 键一致）。
- 站点 URL 与 aiti-docs 一致：中文在根路径 `/<slug>/`，英文在 `/en/<slug>/`；前缀由 `tools/lib.mjs` 的 `LOCALE_PATHS` 把语言映射为 URL 前缀（`zh-CN` → `""` → `/`，`en-US` → `"en"` → `/en/`）。目录名不是 URL 的一部分。
- 语言切换：与 aiti-docs 类似，目录页（`/`、`/en/`）按浏览器语言自动选择（`zh*` → `/`，其余 → `/en/`），在未手动选过语言时生效；手动点过顶部语言切换后，选择记入浏览器本地（`localStorage`）并优先于浏览器语言。视频页不做自动跳转（直达链接不受影响），搜索引擎爬虫也不跳转；页面顶部始终保留语言切换链接，并用 `hreflang` 标注中英对应关系。

```text
videos/<slug>/
  meta.json                    # slug/order/publishedAt/languages/subtitleMode/tags/titles/summaries/durationMs
  shared/                      # 语言无关的源素材（可选），相对路径与语言目录同构
    assets/                    # 如录屏原始素材、bgm 等
    scripts/                   # 通用脚本（部分视频使用）
    site/ film/ ...            # 其他语言无关的源文件
    source/README.md           # 该视频的录制环境与复录说明
  zh-CN/                       # 中文语言目录，站点发布在 /<slug>/
    scene.json                 # Video Studio 场景（原始存档）
    site/index.html            # 录制目标页（录制网页时）
    film/index.html            # 整片为 surface: "film" 场景时的源页面（纯代码渲染）
    assets/                    # 语言特有的源素材
    film-src/intro/{scene.json,film/index.html}  # 片头 film 子场景（录制时渲染）
    film-src/outro/{scene.json,film/index.html}  # 片尾 film 子场景（录制时渲染）
    out/                       # final.mp4 / final.srt / final.vtt / chapters.txt / poster.jpg
  en-US/                       # 英文语言目录，结构同 zh-CN，站点发布在 /en/<slug>/
```

- 共享素材：各语言完全相同的文件（录屏原始素材、bgm、片头片尾、通用脚本等）只在 `videos/<slug>/shared/` 存一份，相对路径与语言目录内一致；`scene.json` 引用仍写 `assets/...`。解析顺序为**语言目录优先，其次 `shared/`**，因此语言目录可用同名文件覆盖共享素材。`tools/check.mjs` 对「与 shared 完全相同的语言目录副本」报错，对「仍在语言间重复的相同文件」告警。
- 新增语言：在 `videos/<slug>/` 加语言目录（如 `ja-JP/`）+ `meta.json` 的 `languages` 条目，并在 `tools/lib.mjs` 的 `LOCALE_PATHS` 加映射（如 `ja-JP` → `ja`，站点路径即为 `/ja/`）。
- 可选互动演示：`meta.json` 可带 `demo: { "url": "https://…", "label"?: { "zh-CN": "…", "en-US": "…" } }`；`label` 省略时用通用文案（「在线互动演示」/“Interactive demo”）。播放页会多一个行动按钮（按语言自动附加 `?lang=zh|en`），视频墙卡片同步显示对应链接。
- 源素材：构建时把每个语言目录的源素材（除 `out/` 与生成的渲染物外，合并 `shared/` 中未被语言覆盖的文件）复制到 `dist/<prefix><slug>/source/`（中文 `dist/<slug>/source/`，英文 `dist/en/<slug>/source/`）。页面上的「源素材与 scene.json」弹窗提供文件清单、单文件下载、GitHub / Gitee 链接，以及浏览器内现场生成 zip 的「下载全部源素材」；解压后 `shared/` 文件已按语言目录相对路径展开（说明在 `source/README.md`，场景脚本在 `scripts/...`，而不是 `shared/...`）。
- 字幕：`meta.json` 的 `subtitleMode` 决定交付方式：`burned`（字幕烧入画面，播放页不挂 `<track>`，MP4 无软轨）、`track`（画面不烧字幕，播放页用 `<track>` 加载 sidecar VTT，MP4 无软轨）、`soft`（画面不烧字幕，MP4 内嵌 `mov_text` 软字幕轨；播放页同时挂 sidecar VTT `<track>`）。
- 机器可读清单：构建产出 `dist/videos.json`（目录/链接/源素材清单）与 `dist/video-studio.json`（目录 + 各语言 `scene.json` 内嵌聚合，供 Video Studio/工具单次请求读取）。
- **不要提交** Video Studio `runs/` 中间产物（raw/program/shots/narration 缓存）；只保留 `out/` 下的成片交付物与源素材。
- 源素材与成片不得包含内网域名、内网 IP、绝对家目录路径等敏感值（`tools/check.mjs` 检查）。

## 命令

```bash
node tools/check.mjs     # 脱敏 / 双语配对 / 文件大小 / scene 引用素材 / shared 去重检查
node tools/build.mjs     # 校验并组装 dist/ 站点
node tools/hydrate-shared.mjs <slug> [--lang <locale>]   # 旧版 Studio 的备选：把 shared/ 素材展开到语言目录
node tools/hydrate-shared.mjs <slug> --clean             # 录制后清理与 shared/ 相同的语言目录副本
python3 -m http.server 8080 -d dist   # 本地预览 http://127.0.0.1:8080/
```

## 新增/更新视频

1. 在 Video Studio 录制并验收成片（`final.mp4` / `final.srt` / `final.vtt` / `chapters.txt`）。
2. 复制源文件到 `videos/<slug>/zh-CN/` 与 `videos/<slug>/en-US/`：`scene.json`、`site/`、`assets/`（不要放生成的 `assets/film-*.mp4`、`assets/includes/`）、`film-src/`（如有）与 `out/`；录制环境说明写到 `videos/<slug>/shared/source/README.md`。各语言完全相同的文件（录屏原始素材、bgm、通用脚本等）只放一份到 `videos/<slug>/shared/` 并删除语言目录副本，`node tools/check.mjs` 会列出候选。
3. 从成片抽封面（1280×720，在对应语言目录下执行）：
   ```bash
   ffmpeg -ss 16 -i out/final.mp4 -frames:v 1 -q:v 3 out/poster.jpg
   ```
4. 在 `videos/<slug>/meta.json` 填中英标题/简介/时长/标签与可选 `publishedAt`，运行 `node tools/check.mjs && node tools/build.mjs` 本地验收。
5. 提交并推送 `main`，CI 自动部署主站与 GitHub Pages 备份。

## 复现 scene 录制

`scene.json` 中的 `target.url` 指向录制时的本地端口，这是原始存档。每个 `scene.json` 都通过 `setup.launch` 自行初始化环境：静态讲解类视频启动零依赖的 `site/serve.mjs`；真实产品类视频使用声明式步骤——`wait:true` 一次性脚本 `scripts/env-prepare.mjs --phase pre` 重置隔离缓存/模型/配置，结构化 Docker 服务声明镜像、卷、端口与 `ready` 探测启动容器，必要时再以 `--phase post` 完成容器就绪后的准备（释放内置 demo / 启动 cc-connect），运行结束由 Video Studio 清理容器。不需要手工 start / reset / cleanup。纯 `surface: "film"` 视频是例外：没有录制页面、没有 `target.url`，也没有 `setup.launch`（film 场景不支持）——film runner 自己用回环服务提供工程目录，逐帧渲染 HTML。

每个视频的环境说明与脚本都在 `videos/<slug>/shared/`（随源素材包一并下载），说明文档在 `shared/source/README.md`：

| 视频 | 环境 | 初始化方式 |
|---|---|---|
| `feature-tour-showcase`、`tts-polyphone-demo` | 自包含静态 HTML 页面 | `setup.launch` 自动启动 `site/serve.mjs`（无需凭据，TTS 需外网） |
| `code2video-threejs` | 纯 `surface: "film"` 场景（Three.js 影片 HTML + 本地化文案，无录制页面） | 无需 `setup.launch` / scripts trust —— film runner 自己提供工程服务（无凭据，TTS 需外网） |
| `forbidden-city-3d` | 纯 `surface: "film"` 场景（AI 快速程序化建模的 Three.js 紫禁城模型，无录制页面） | 无需 `setup.launch` / scripts trust —— film runner 自己提供工程服务（无凭据，TTS 需外网） |
| `forbidden-city-snow` | 纯 `surface: "film"` 场景（紫禁城程序化模型的雪景版本，无录制页面） | 无需 `setup.launch` / scripts trust —— film runner 自己提供工程服务（无凭据，TTS 需外网） |
| `e00-overview` | 隔离 pi-web 容器 `:30244` + 干净 demo 工作区 | `env-prepare.mjs --profile e00 --phase pre` + 声明式 Docker 服务（`:30244`） |
| `e03-input-and-messages` | 隔离 pi-web 容器 `:30245` + 干净演示工作区 | `env-prepare.mjs --profile e03 --phase pre` + 声明式 Docker 服务（`:30245`）；模型配置从 `~/.pi/agent/models.json` 只复制所选 provider |
| `e04-extension-ecosystem` | aiti-demos 静态导出（本地环回 `:30246`） | `setup.launch` 运行 `scripts/site-env.mjs`（默认 `~/workspace/aiti-demos/out`，可用 `AITI_DEMOS_OUT` 覆盖） |
| `e01-multi-agent-panel` | aiti-demos 静态导出（本地环回 `:30247`） | `setup.launch` 运行 `scripts/site-env.mjs`（同款 `AITI_DEMOS_OUT` / `AITI_DEMOS_DIR` 约定） |
| `e05-usage-model-governance` | aiti-demos 静态导出（本地环回 `:30248`） | `setup.launch` 运行 `scripts/site-env.mjs`（同款约定） |
| `e06-pocket-cockpit` | 1280×720 手机画框包裹页（`:30249`）+ 同源 390×844 iframe 加载 aiti-demos 导出 | `setup.launch` 运行 `scripts/site-env.mjs`（包裹页在 `<locale>/site/index.html`，其余路径代理演示站） |
| `e02-gomoku` | 隔离 pi-web `:30141` + 真实 Vite 五子棋 demo `:5173` + 内置 demo | `env-prepare.mjs` pre + Docker（`:30141`/`:5173`）+ post（首次释放 demo/npm 依赖） |
| `e07-pi-web-bridge` | 隔离 pi-web `:30243` + 共享 agent 目录的 Web 终端容器 `:7681` | `env-prepare.mjs --profile e07 --phase pre` + 声明式双 Docker 服务（link 互访） |
| `e08-desktop-clean-machine` | 干净 Ubuntu 24.04/Xvfb 桌面采集 + 媒体场景 | `setup.launch` 启动媒体服务；采集源脚本在 `shared/source/` |
| `e09-service-ports` | 隔离 pi-web 容器 + 内置服务端口演示（Docker） | `setup.launch` 调用 `shared/scripts/demo-env.mjs` 冷启动/重置环境 |
| `im-channels-phone-demo` | 隔离 pi-web + 已绑定微信的托管 cc-connect + 固定 demo 会话 | `env-prepare.mjs` pre + Docker（`:30141`）+ post（装 cc-connect、等微信上线） |

真实环境读取准备好的 pi 模型配置（默认 `~/.pi/agent/models.json`，可用 `AITI_MODELS_FILE` 覆盖），凭据只写入本地缓存（权限 `0600`），不会提交到仓库也不会打进日志。IM 还需要按 `shared/source/README.md` 在仓库外准备真实的微信/钉钉凭据。

复现步骤：

1. 在 Video Studio 里打开工程：把 `videos/<slug>` 加为工作区即可——每个语言目录（`zh-CN/`、`en-US/`）就是一个工程，同级 `shared/` 自动作为只读回退根（读取回退 `shared/`，写入只落语言目录）。旧版不支持共享根的 Video Studio：把对应语言目录复制为工程目录后先执行 `node tools/hydrate-shared.mjs <slug> --lang <locale>`（或手动把 `videos/<slug>/shared/` 合入语言目录）；录制完成后用 `node tools/hydrate-shared.mjs <slug> --clean` 删掉与 `shared/` 相同的副本。展开出来的副本只用于本地工作，不要提交；
2. 给该工程开启一次 **scripts trust**（面板 Scene 页「allow project scripts」、`POST projects/trust` API，或纯 CLI 下审阅打印的脚本清单与 hash 后执行 `node .../cli/main.mjs trust <locale> --yes`）：`setup.launch`、`script` 步骤与校验共用信任门禁，`project.json` 不进归档，脚本改动后信任自动失效需重新确认；
3. 用 aiti-video-studio CLI 或面板执行 `record` / `compose`（`check` 在已有 run 后可用）。`setup.launch` 会在录制前自动运行环境初始化脚本（静态场景为 `site/serve.mjs`），等就绪后再开录；结束时按 `setup.cleanup: default` 停止它启动的服务；后续每次运行都会自动重置环境；`record: true` 的 include 步骤会先渲染片头/片尾子场景。纯 `surface: "film"` 视频没有 `setup.launch` / 脚本，第 2–3 步的环境准备可跳过，直接 `record` 即可。

`film-src/{intro,outro}/` 是完整的 Video Studio `surface: "film"` 子场景（scene.json + film HTML）。主场景用 `{ "action": "include", "project": "film-src/intro", "record": true }`（以及 `film-src/outro`）引用；`record` 会先渲染这些子场景，把生成的片段复制到已 gitignore 的 `assets/includes/`，再展开为时间线媒体。仓库和源素材包不保存任何预制 `assets/film-*.mp4`；`check` 是 dry-run，复用已存在的子场景 run。生成的 `film-src/*/runs/`、`assets/includes/` 一律不提交、不进源素材包。

## 部署

- CI：`.github/workflows/deploy.yml`（`check` + `build` 后发布到主站 `video.aiti.pw` 与 GitHub Pages 备份 `video-gh.aiti.pw`）。
- 域名：`video.aiti.pw`（主站）、`video-gh.aiti.pw`（CNAME → `aiti-ai.github.io`）。

## License

MIT
