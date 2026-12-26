#!/usr/bin/env node
// captions.mjs — assemble the recorded clips into one captioned video.
//
// Input:  /out/raw/<id>.mkv (one clip per step) + /out/timeline.ndjson
//         ({ id, title, speed } in recording order).
// Output: /out/pi-web-desktop-flow.mp4 — intro card (design), every step clip
//         speed-adjusted with its title burned in at the bottom, outro card.
//
// Titles go through textfile= (no filter-string escaping), the font is the
// image's Noto Sans CJK so Chinese renders everywhere.
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const OUT = "/out";
const RAW = `${OUT}/raw`;
const CLIPS = `${OUT}/clips`;
const CAP = `${OUT}/cap`;
for (const dir of [CLIPS, CAP]) mkdirSync(dir, { recursive: true });
const FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc";
const SIZE = "1920x1080";

function ffmpeg(args) {
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...args], { stdio: "inherit" });
  if (r.status !== 0) throw new Error(`ffmpeg failed (${r.status}): ${args.join(" ")}`);
}

const steps = readFileSync(`${OUT}/timeline.ndjson`, "utf8").trim().split("\n").map((line) => JSON.parse(line));

const captionStyle = "x=(w-tw)/2:y=h-110:fontsize=44:fontcolor=white:borderw=3:bordercolor=black:box=1:boxcolor=black@0.6:boxborderw=22";
const cardStyle = "x=(w-tw)/2:y=(h-th)/2:fontsize=42:line_spacing=22:fontcolor=white";

// Readable pacing: a clip plays at its recorded speed unless it exceeds
// MAX_SECONDS (installs, first start), in which case it is compressed evenly.
const MAX_SECONDS = 24;
function durationOf(file) {
  return Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }).stdout.trim());
}
function clip({ id, title }) {
  writeFileSync(`${CAP}/${id}.txt`, title);
  const out = `${CLIPS}/${id}.mp4`;
  const speed = Math.max(1, durationOf(`${RAW}/${id}.mkv`) / MAX_SECONDS);
  console.log(`[captions] ${id}: ${speed.toFixed(2)}x`);
  const vf = [`setpts=PTS/${speed}`, `drawtext=fontfile=${FONT}:textfile=${CAP}/${id}.txt:${captionStyle}`];
  ffmpeg(["-i", `${RAW}/${id}.mkv`, "-vf", vf.join(","), "-r", "15", "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-pix_fmt", "yuv420p", out]);
  return out;
}

function card(name, text, seconds) {
  writeFileSync(`${CAP}/${name}.txt`, text);
  const out = `${CLIPS}/${name}.mp4`;
  ffmpeg(["-f", "lavfi", "-i", `color=c=0x141a24:s=${SIZE}:d=${seconds}:r=15`, "-vf", `drawtext=fontfile=${FONT}:textfile=${CAP}/${name}.txt:${cardStyle}`,
    "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-pix_fmt", "yuv420p", out]);
  return out;
}

const intro = card("intro", [
  "pi-web 桌面版：干净机器上的完整流程",
  "",
  "设计 = 窗口壳 + 后台服务 + 薄启动器",
  "· 壳（aiti-desktop-widget）只管窗口，不认识 pi-web",
  "· 服务（bun / node 起的 pi-web）独立常驻，关窗不退",
  "· 启动器（Node）负责 attach / 启动 / 停止 / 安装 / 自启",
  "",
  "安装包不携带运行时与服务：deb = 壳 + 启动器 + 菜单项",
  "本片在 Docker 虚拟桌面（Xvfb）里从零开始，每一步实跑、退出码可见",
].join("\n"), 12);

const outro = card("outro", [
  "小结",
  "· 首次启动：安装引导 → 后台起服务 → 开窗",
  "· 关闭 = 隐藏到托盘，服务继续",
  "· 再点图标 = 显示已有窗口（按标题的启动器级单实例）",
  "· status / stop / start / restart 控制面，退出码可编程",
  "· 外来端口拒绝 attach，陈旧记录自愈，不误杀",
  "· 登录自启钉死参数且永不安装，退出停掉自己起的服务",
  "",
  "全部步骤在干净的 Linux 容器桌面里实跑，每一步退出码可见",
  "安装包只含壳与启动器，不含运行时与服务",
].join("\n"), 12);

const parts = [intro, ...steps.map(clip), outro];
writeFileSync(`${OUT}/concat.txt`, parts.map((file) => `file '${file}'`).join("\n") + "\n");
ffmpeg(["-f", "concat", "-safe", "0", "-i", `${OUT}/concat.txt`, "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", `${OUT}/pi-web-desktop-flow.mp4`]);
console.log(`[captions] wrote ${OUT}/pi-web-desktop-flow.mp4 (${steps.length} steps)`);
