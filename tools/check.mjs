import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import {
  LOCALE_PATHS,
  MAX_FILE_BYTES,
  MAX_SOURCE_WARN_BYTES,
  ROOT,
  SHARED_DIR_NAME,
  VIDEOS_DIR,
  isGeneratedFilmAsset,
  isGeneratedIncludeAsset,
  listDirectoryFiles,
  loadVideos,
  resolveSourceFile,
} from "./lib.mjs";

const SKIP_DIRS = new Set([".git", ".aiti-trace", "node_modules", "dist", ".edgeone"]);
const TEXT_EXTENSIONS = new Set([
  ".css",
  ".html",
  ".js",
  ".json",
  ".md",
  ".mjs",
  ".srt",
  ".svg",
  ".txt",
  ".vtt",
  ".yaml",
  ".yml",
  ".sh",
  ".bash",
  ".zsh",
  ".py",
  ".toml",
  ".ps1",
  ".cmd",
  ".bat",
]);
const TEXT_BASENAMES = new Set(["CNAME", "Dockerfile", "Makefile"]);
const BINARY_MEDIA_EXTENSIONS = new Set([".mp4", ".mov", ".m4v", ".webm", ".mkv", ".mp3", ".jpg", ".jpeg", ".png", ".webp"]);
const REQUIRED_OUTPUTS = [
  "out/final.mp4",
  "out/final.srt",
  "out/final.vtt",
  "out/chapters.txt",
  "out/poster.jpg",
];
// Built from fragments so this checker does not trip its own scan.
const FORBIDDEN_SOURCE_PATTERN = new RegExp(
  [
    ["alot", "pw"].join("\\."),
    ["", "home", "wind"].join("/"),
    ["192", "168"].join("\\.") + "\\.[0-9]",
    ["Rolling · ", "liyong"].join(""),
    ["01a095d2", "6994", "7345"].join("-"),
    ["packages", "pi-web-ext"].join("/"),
    ["packages", "aiti-bridge"].join("/"),
    ["packages", "aiti-devtools"].join("/"),
    ["dsh", "web-ext"].join("-"),
    ["openclaw", "web-ext"].join("-"),
  ].join("|"),
);

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const rel = path.relative(ROOT, full).split(path.sep).join("/");
      if (rel.startsWith("videos/") && entry.name === "runs") continue;
      if (rel.startsWith("videos/") && isGeneratedIncludeAsset(`${rel.split("/").slice(3).join("/")}/`)) continue;
      walkFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function isTextFile(file) {
  const base = path.basename(file);
  if (TEXT_BASENAMES.has(base) || /^Dockerfile\./i.test(base)) return true;
  return TEXT_EXTENSIONS.has(path.extname(base).toLowerCase());
}

function scanTextFiles(files, errors) {
  for (const file of files) {
    if (!isTextFile(file)) continue;
    const rel = path.relative(ROOT, file);
    const content = fs.readFileSync(file, "utf8");
    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (FORBIDDEN_SOURCE_PATTERN.test(lines[i])) {
        errors.push(`sanitize: forbidden internal value in ${rel}:${i + 1}`);
      }
    }
  }
}

function hasFilmSource(videoDir, langDir, ref) {
  if (!isGeneratedFilmAsset(ref)) return false;
  const match = ref.match(/^assets\/film-([a-z0-9-]+)\.mp4$/i);
  if (!match) return false;
  const base = `film-src/${match[1]}`;
  return Boolean(
    resolveSourceFile(videoDir, langDir, `${base}/scene.json`) &&
      resolveSourceFile(videoDir, langDir, `${base}/film/index.html`),
  );
}

function collectAssetRefs(value, refs = new Set()) {
  if (typeof value === "string") {
    const matches = value.match(/assets\/[A-Za-z0-9._/-]+/g);
    if (matches) for (const match of matches) refs.add(match);
  } else if (Array.isArray(value)) {
    for (const item of value) collectAssetRefs(item, refs);
  } else if (value && typeof value === "object") {
    for (const item of Object.values(value)) collectAssetRefs(item, refs);
  }
  return refs;
}

function readPrefix(file, length = 512) {
  const fd = fs.openSync(file, "r");
  try {
    const buffer = Buffer.alloc(length);
    const read = fs.readSync(fd, buffer, 0, length, 0);
    return buffer.subarray(0, read);
  } finally {
    fs.closeSync(fd);
  }
}

const MP4_CONTAINER_BOXES = new Set(["moov", "trak", "mdia", "minf", "stbl", "edts", "dinf"]);
const MP4_MOV_TEXT_SAMPLE_ENTRIES = new Set(["tx3g"]);

function mp4HasMovTextTrack(file) {
  const fd = fs.openSync(file, "r");
  try {
    const size = fs.fstatSync(fd).size;
    const header = Buffer.alloc(16);
    const entries = new Set();
    function readBox(pos, end) {
      if (pos + 8 > end) return null;
      const read = fs.readSync(fd, header, 0, Math.min(16, end - pos), pos);
      if (read < 8) return null;
      let boxSize = header.readUInt32BE(0);
      const type = header.toString("latin1", 4, 8);
      let headerSize = 8;
      if (boxSize === 1) {
        if (read < 16) return null;
        boxSize = Number(header.readBigUInt64BE(8));
        headerSize = 16;
      } else if (boxSize === 0) {
        boxSize = end - pos;
      }
      if (boxSize < headerSize || pos + boxSize > end) return null;
      return { type, payload: pos + headerSize, end: pos + boxSize };
    }
    function scan(start, end, depth) {
      if (depth > 8) return;
      let pos = start;
      while (pos + 8 <= end) {
        const box = readBox(pos, end);
        if (!box) return;
        if (box.type === "stsd") {
          const table = Buffer.alloc(Math.min(box.end - box.payload, 1024 * 1024));
          fs.readSync(fd, table, 0, table.length, box.payload);
          if (table.length >= 8) {
            const count = table.readUInt32BE(4);
            let entryPos = 8;
            for (let i = 0; i < count && entryPos + 8 <= table.length; i++) {
              const entrySize = table.readUInt32BE(entryPos);
              const format = table.toString("latin1", entryPos + 4, entryPos + 8);
              entries.add(format);
              if (entrySize < 8) break;
              entryPos += entrySize;
            }
          }
        } else if (MP4_CONTAINER_BOXES.has(box.type)) {
          scan(box.payload, box.end, depth + 1);
        }
        pos = box.end;
      }
    }
    scan(0, size, 0);
    return [...entries].some((entry) => MP4_MOV_TEXT_SAMPLE_ENTRIES.has(entry));
  } finally {
    fs.closeSync(fd);
  }
}

function mp4HasFaststart(file) {
  const fd = fs.openSync(file, "r");
  try {
    const size = fs.fstatSync(fd).size;
    const header = Buffer.alloc(16);
    let pos = 0;
    let moovIndex = -1;
    let mdatIndex = -1;
    let index = 0;
    while (pos + 8 <= size) {
      const read = fs.readSync(fd, header, 0, 16, pos);
      if (read < 8) break;
      let atomSize = header.readUInt32BE(0);
      const type = header.toString("latin1", 4, 8);
      if (atomSize === 1) {
        if (read < 16) break;
        atomSize = Number(header.readBigUInt64BE(8));
      } else if (atomSize === 0) {
        atomSize = size - pos;
      }
      if (atomSize < 8) break;
      if (type === "moov" && moovIndex === -1) moovIndex = index;
      if (type === "mdat" && mdatIndex === -1) mdatIndex = index;
      if (moovIndex !== -1 && mdatIndex !== -1) break;
      pos += atomSize;
      index += 1;
    }
    return moovIndex !== -1 && (mdatIndex === -1 || moovIndex < mdatIndex);
  } finally {
    fs.closeSync(fd);
  }
}

function sha256(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

// Videos may keep locale-neutral source assets under videos/<slug>/shared/ (same relative
// paths as in a locale dir). Detect locale copies that should be shared and shared copies
// that are duplicated back into locale dirs.
function checkSharedAssets(videoDir, meta, errors, warnings) {
  const slug = meta.slug;
  const sharedDir = path.join(videoDir, SHARED_DIR_NAME);
  if (fs.existsSync(sharedDir) && !fs.statSync(sharedDir).isDirectory()) {
    errors.push(`shared: ${slug}/${SHARED_DIR_NAME} must be a directory`);
    return;
  }
  if (fs.existsSync(path.join(sharedDir, "out"))) {
    errors.push(`shared: ${slug}/${SHARED_DIR_NAME} must not contain out/ (deliverables stay in locale dirs)`);
  }
  const sharedFiles = new Map(
    listDirectoryFiles(sharedDir, { skipTopLevel: ["out"] }).map((file) => [file.path, file]),
  );
  const localeFiles = new Map();
  for (const lang of meta.languages || []) {
    const langDir = path.join(videoDir, lang);
    if (!fs.existsSync(langDir)) continue;
    const files = listDirectoryFiles(langDir, { skipTopLevel: ["out"] });
    localeFiles.set(lang, new Map(files.map((file) => [file.path, file])));
  }

  // (a) A locale file identical to the shared file is a stale duplicate.
  for (const [lang, files] of localeFiles) {
    for (const [rel, file] of files) {
      const shared = sharedFiles.get(rel);
      if (!shared || file.bytes !== shared.bytes) continue;
      if (sha256(file.full) === sha256(shared.full)) {
        errors.push(
          `duplicate: ${slug}/${lang}/${rel} is identical to ${SHARED_DIR_NAME}/${rel}; delete the locale copy`,
        );
      }
    }
  }

  // (b) Identical files across locales that have not been moved to shared/ yet.
  const rels = new Set();
  for (const files of localeFiles.values()) for (const rel of files.keys()) rels.add(rel);
  for (const rel of rels) {
    if (sharedFiles.has(rel)) continue;
    const groups = new Map();
    for (const [lang, files] of localeFiles) {
      const file = files.get(rel);
      if (!file) continue;
      const key = `${file.bytes}:${sha256(file.full)}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(lang);
    }
    for (const langs of groups.values()) {
      if (langs.length > 1) {
        warnings.push(
          `duplicate: ${slug}/${rel} is identical in ${langs.join(", ")}; move it to ${SHARED_DIR_NAME}/${rel}`,
        );
      }
    }
  }
}

function existsSourceProgram(videoDir, langDir, program) {
  if (typeof program !== "string" || !program.trim()) return false;
  if (path.isAbsolute(program)) return false;
  return Boolean(resolveSourceFile(videoDir, langDir, program));
}

function validateVideo(entry, errors, warnings) {
  const { dir, meta } = entry;
  const dirName = path.basename(dir);
  if (meta.slug !== dirName) {
    errors.push(`meta: slug "${meta.slug}" does not match directory "${dirName}"`);
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(meta.slug || ""))) {
    errors.push(`meta: "${dirName}" slug must be lowercase kebab-case`);
  }
  if (!Number.isInteger(meta.order) || meta.order <= 0) {
    errors.push(`meta: "${dirName}" needs a positive integer order`);
  }
  const languages = Array.isArray(meta.languages) ? meta.languages : [];
  if (languages.length === 0) {
    errors.push(`meta: "${dirName}" must declare at least one language`);
  }
  if (new Set(languages).size !== languages.length) {
    errors.push(`meta: "${dirName}" has duplicate languages`);
  }
  for (const required of ["zh-CN", "en-US"]) {
    if (!languages.includes(required)) {
      errors.push(`meta: "${dirName}" must include required locale ${required}`);
    }
  }
  for (const lang of languages) {
    if (!(lang in LOCALE_PATHS)) {
      errors.push(`meta: "${dirName}" uses unsupported locale "${lang}" (add it to LOCALE_PATHS in tools/lib.mjs)`);
    }
    if (typeof meta.titles?.[lang] !== "string" || !meta.titles[lang].trim()) {
      errors.push(`meta: "${dirName}" titles.${lang} must be a non-empty string`);
    }
    if (typeof meta.summaries?.[lang] !== "string" || !meta.summaries[lang].trim()) {
      errors.push(`meta: "${dirName}" summaries.${lang} must be a non-empty string`);
    }
    if (typeof meta.durationMs?.[lang] !== "number" || !(meta.durationMs[lang] > 0)) {
      errors.push(`meta: "${dirName}" durationMs.${lang} must be a positive number`);
    }
  }
  if (
    !Array.isArray(meta.tags) ||
    meta.tags.length === 0 ||
    meta.tags.some((tag) => typeof tag !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tag))
  ) {
    errors.push(`meta: "${dirName}" tags must be a non-empty array of lowercase kebab-case strings`);
  }
  if (!['burned', 'track', 'soft'].includes(meta.subtitleMode)) {
    errors.push(`meta: "${dirName}" subtitleMode must be "burned", "track", or "soft"`);
  }
  if (meta.demo !== undefined) {
    const demo = meta.demo;
    if (!demo || typeof demo !== "object" || Array.isArray(demo)) {
      errors.push(`meta: "${dirName}" demo must be an object { url, label? }`);
    } else {
      if (typeof demo.url !== "string" || !/^https?:\/\//i.test(demo.url)) {
        errors.push(`meta: "${dirName}" demo.url must be an absolute http(s) URL`);
      }
      for (const key of Object.keys(demo)) {
        if (!["url", "label"].includes(key)) warnings.push(`meta: "${dirName}" demo.${key}: unknown field (typo?)`);
      }
      if (demo.label !== undefined) {
        if (!demo.label || typeof demo.label !== "object" || Array.isArray(demo.label)) {
          errors.push(`meta: "${dirName}" demo.label must be an object of locale -> non-empty string`);
        } else {
          for (const [lang, label] of Object.entries(demo.label)) {
            if (!languages.includes(lang)) errors.push(`meta: "${dirName}" demo.label.${lang} is not a declared locale`);
            if (typeof label !== "string" || !label.trim()) errors.push(`meta: "${dirName}" demo.label.${lang} must be a non-empty string`);
          }
        }
      }
    }
  }
  if (meta.publishedAt !== undefined) {
    const value = meta.publishedAt;
    const parsed = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T00:00:00Z`)
      : null;
    if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
      errors.push(`meta: "${dirName}" publishedAt must be a valid YYYY-MM-DD date string`);
    }
  }

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const localeDirs = entries
    .filter((e) => e.isDirectory() && e.name !== SHARED_DIR_NAME)
    .map((e) => e.name);
  for (const name of localeDirs) {
    if (!languages.includes(name)) {
      errors.push(`video: "${dirName}/${name}" is not declared in meta.languages`);
    }
  }
  for (const lang of languages) {
    const langDir = path.join(dir, lang);
    if (!fs.existsSync(langDir)) {
      errors.push(`video: "${dirName}" missing language directory ${lang}`);
      continue;
    }
    for (const rel of ["scene.json", ...REQUIRED_OUTPUTS]) {
      if (!fs.existsSync(path.join(langDir, rel))) {
        errors.push(`video: "${dirName}/${lang}" missing ${rel}`);
      }
    }
    let scene = null;
    const scenePath = path.join(langDir, "scene.json");
    if (fs.existsSync(scenePath)) {
      try {
        scene = JSON.parse(fs.readFileSync(scenePath, "utf8"));
        if (scene.language !== lang) {
          errors.push(`video: "${dirName}/${lang}" scene.language "${scene.language}" must equal "${lang}"`);
        }
        if (meta.subtitleMode === "soft") {
          if (scene.output?.embedSubtitles === false) {
            errors.push(`video: "${dirName}/${lang}" subtitleMode "soft" requires scene.output.embedSubtitles !== false`);
          }
          if (scene.subtitle?.mode !== "off") {
            errors.push(`video: "${dirName}/${lang}" subtitleMode "soft" requires scene.subtitle.mode "off" (do not burn subtitles)`);
          }
        } else if (meta.subtitleMode === "track") {
          if (scene.output?.embedSubtitles !== false) {
            errors.push(`video: "${dirName}/${lang}" subtitleMode "track" requires scene.output.embedSubtitles false (no MP4 soft track)`);
          }
          if (scene.subtitle?.mode !== "off") {
            errors.push(`video: "${dirName}/${lang}" subtitleMode "track" requires scene.subtitle.mode "off" (clean video for the web <track>)`);
          }
        } else if (meta.subtitleMode === "burned") {
          if (scene.output?.embedSubtitles !== false) {
            errors.push(`video: "${dirName}/${lang}" subtitleMode "burned" requires scene.output.embedSubtitles false (no MP4 soft track)`);
          }
          if (scene.subtitle?.mode === "off") {
            errors.push(`video: "${dirName}/${lang}" subtitleMode "burned" conflicts with scene.subtitle.mode "off"`);
          }
        }
        for (const ref of collectAssetRefs(scene)) {
          if (!resolveSourceFile(dir, langDir, ref) && !hasFilmSource(dir, langDir, ref)) {
            errors.push(`video: "${dirName}/${lang}" scene references missing ${ref}`);
          }
        }
        const steps = Array.isArray(scene.steps) ? scene.steps : [];
        for (const [stepIndex, step] of steps.entries()) {
          if (!step || typeof step !== "object") continue;
          if (step.action === "include" && typeof step.project === "string") {
            const project = step.project.trim();
            if (project.startsWith("film-src/")) {
              if (
                !resolveSourceFile(dir, langDir, `${project}/scene.json`) ||
                !resolveSourceFile(dir, langDir, `${project}/film/index.html`)
              ) {
                errors.push(`video: "${dirName}/${lang}" include step ${stepIndex} references missing ${project}`);
              }
            } else if (!/^w-[a-f0-9]{8,16}\//.test(project) && !project.startsWith("/") && project.includes("/") && !project.split("/").includes("..")) {
              if (!resolveSourceFile(dir, langDir, `${project}/scene.json`)) {
                errors.push(`video: "${dirName}/${lang}" include step ${stepIndex} references missing project ${project}`);
              }
            }
          }
          if (step.action === "script" || step.action === "dynamic") {
            if (typeof step.module !== "string" || !step.module.trim()) {
              errors.push(`video: "${dirName}/${lang}" step ${stepIndex} (${step.action}) missing module`);
            } else if (!resolveSourceFile(dir, langDir, step.module)) {
              errors.push(`video: "${dirName}/${lang}" step ${stepIndex} references missing script ${step.module}`);
            }
          }
        }
        const setup = scene.setup && typeof scene.setup === "object" ? scene.setup : null;
        if (setup && Array.isArray(setup.launch)) {
          for (const [launchIndex, entry] of setup.launch.entries()) {
            if (!entry || typeof entry !== "object") continue;
            if (entry.type === "node" && typeof entry.program === "string" && !existsSourceProgram(dir, langDir, entry.program)) {
              errors.push(`video: "${dirName}/${lang}" setup.launch[${launchIndex}] references missing program ${entry.program}`);
            }
            if (typeof entry.envFile === "string" && !resolveSourceFile(dir, langDir, entry.envFile)) {
              errors.push(`video: "${dirName}/${lang}" setup.launch[${launchIndex}] references missing envFile ${entry.envFile}`);
            }
          }
        }
        if (setup && setup.postComplete && typeof setup.postComplete.module === "string" && !resolveSourceFile(dir, langDir, setup.postComplete.module)) {
          errors.push(`video: "${dirName}/${lang}" setup.postComplete references missing script ${setup.postComplete.module}`);
        }
      } catch (error) {
        errors.push(`video: "${dirName}/${lang}" scene.json is invalid JSON: ${error.message}`);
      }
    }
    const mp4Path = path.join(langDir, "out/final.mp4");
    if (fs.existsSync(mp4Path) && !mp4HasFaststart(mp4Path)) {
      errors.push(`video: "${dirName}/${lang}" out/final.mp4 is not faststart (moov must precede mdat)`);
    }
    if (fs.existsSync(mp4Path)) {
      const hasMovText = mp4HasMovTextTrack(mp4Path);
      if (meta.subtitleMode === "soft" && !hasMovText) {
        errors.push(`video: "${dirName}/${lang}" out/final.mp4 is missing the mov_text soft subtitle track required by subtitleMode "soft"`);
      } else if (meta.subtitleMode !== "soft" && hasMovText) {
        errors.push(`video: "${dirName}/${lang}" out/final.mp4 contains a soft mov_text subtitle track (not allowed for subtitleMode "${meta.subtitleMode}")`);
      }
    }
    const vttPath = path.join(langDir, "out/final.vtt");
    if (fs.existsSync(vttPath) && !readPrefix(vttPath).toString("utf8").trimStart().startsWith("WEBVTT")) {
      errors.push(`video: "${dirName}/${lang}" out/final.vtt must start with WEBVTT`);
    }
    const srtPath = path.join(langDir, "out/final.srt");
    if (fs.existsSync(srtPath) && !readPrefix(srtPath, 4096).toString("utf8").includes("-->")) {
      errors.push(`video: "${dirName}/${lang}" out/final.srt must contain cue timestamps`);
    }
    const chaptersPath = path.join(langDir, "out/chapters.txt");
    if (
      fs.existsSync(chaptersPath) &&
      !readPrefix(chaptersPath).toString("utf8").trimStart().startsWith(";FFMETADATA1")
    ) {
      errors.push(`video: "${dirName}/${lang}" out/chapters.txt must start with ;FFMETADATA1`);
    }
    const posterPath = path.join(langDir, "out/poster.jpg");
    if (fs.existsSync(posterPath)) {
      const head = readPrefix(posterPath, 3);
      if (!(head.length === 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        errors.push(`video: "${dirName}/${lang}" out/poster.jpg must be a JPEG`);
      }
    }
    if (!resolveSourceFile(dir, langDir, "site/index.html")) {
      const isFilm = scene && scene.surface === "film";
      const hasLaunch = scene && scene.setup && Array.isArray(scene.setup.launch) && scene.setup.launch.length > 0;
      if (!isFilm && !hasLaunch) {
        warnings.push(`video: "${dirName}/${lang}" has no site/index.html capture target`);
      }
    }
  }
  checkSharedAssets(dir, meta, errors, warnings);
}

export function runChecks({ quiet = false } = {}) {
  const errors = [];
  const warnings = [];
  const files = walkFiles(ROOT);

  for (const file of files) {
    const rel = path.relative(ROOT, file);
    const stat = fs.statSync(file);
    if (stat.size > MAX_FILE_BYTES) {
      errors.push(
        `size: ${rel} is ${(stat.size / 1024 / 1024).toFixed(1)}MB (per-file site cap is 25MB)`,
      );
    }
  }
  scanTextFiles(files, errors);
  for (const file of files) {
    if (isTextFile(file)) continue;
    if (!BINARY_MEDIA_EXTENSIONS.has(path.extname(file).toLowerCase())) continue;
    try {
      if (fs.statSync(file).size > MAX_FILE_BYTES) continue;
      const raw = fs.readFileSync(file).toString("latin1");
      if (FORBIDDEN_SOURCE_PATTERN.test(raw)) errors.push(`sanitize: forbidden internal value in binary media ${path.relative(ROOT, file)}`);
    } catch { /* unreadable binary is handled by other checks */ }
  }

  const videos = loadVideos();
  if (videos.length === 0) errors.push("videos: no video directories found under videos/");
  for (const entry of videos) validateVideo(entry, errors, warnings);

  let totalBytes = 0;
  for (const file of files) totalBytes += fs.statSync(file).size;
  if (totalBytes > MAX_SOURCE_WARN_BYTES) {
    warnings.push(
      `size: repository files total ${(totalBytes / 1024 / 1024).toFixed(1)}MB (>500MB — consider moving binaries to COS)`,
    );
  }
  if (!fs.existsSync(path.join(VIDEOS_DIR)) || videos.length === 0) {
    // already reported above
  }

  for (const warning of warnings) console.warn(`WARN ${warning}`);
  if (errors.length > 0) {
    for (const error of errors) console.error(`FAIL ${error}`);
    throw new Error(`check failed with ${errors.length} error(s)`);
  }
  if (!quiet) {
    console.log(
      `check ok: ${videos.length} video(s), ${files.length} files, ${(totalBytes / 1024 / 1024).toFixed(2)}MB source; sanitize clean`,
    );
  }
  return { videos, totalBytes };
}

const isDirectRun = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isDirectRun) {
  try {
    runChecks();
  } catch {
    process.exit(1);
  }
}
