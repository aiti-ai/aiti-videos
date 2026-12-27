import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const VIDEOS_DIR = path.join(ROOT, "videos");
export const DIST_DIR = path.join(ROOT, "dist");
export const SITE_DIR = path.join(ROOT, "site");

// Same locale rule as aiti-docs: Chinese is the default at /, English lives under /en/.
export const LOCALE_PATHS = {
  "zh-CN": "",
  "en-US": "en",
};

export const LOCALE_LABELS = {
  "zh-CN": "中文",
  "en-US": "English",
};

export const LOCALE_HTML_LANG = {
  "zh-CN": "zh-CN",
  "en-US": "en",
};

// Per-video directory holding locale-neutral source assets (same relative paths as in a locale dir).
export const SHARED_DIR_NAME = "shared";

export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_DIST_BYTES = 1024 * 1024 * 1024;
export const MAX_SOURCE_WARN_BYTES = 500 * 1024 * 1024;
export const PAGES_CNAME = "video-gh.aiti.pw";
export const SITE_ORIGIN = "https://video.aiti.pw";
export const SITE_NAME = "aiti videos";
export const SITE_PUBLISHER_NAME = "aiti-ai";
export const SITE_PUBLISHER_URL = "https://aiti.pw";
export const SITE_FALLBACK_PUBLISHED_AT = "2026-12-25";
export const SITE_DEFAULT_IMAGE = { width: 1280, height: 720 };
export const DEFAULT_ROBOTS = "index,follow,max-image-preview:large,max-video-preview:-1";
export const REPO_URL = "https://github.com/aiti-ai/aiti-videos";
export const GITEE_REPO_URL = "https://gitee.com/aiti-ai/aiti-videos";
export const REPO_BRANCH = "main";

// Analytics mirrors aiti-docs / aiti-demos: Baidu Analytics + self-hosted Counterscale.
// Set AITI_VIDEOS_ANALYTICS=off at build time to omit both scripts.
export const ANALYTICS_ENABLED = (process.env.AITI_VIDEOS_ANALYTICS ?? "on").toLowerCase() !== "off";
export const BAIDU_ANALYTICS_ID = "a708f5b3da36a2aeb0402c8cccc8f33b";
export const COUNTERSCALE_SITE = "video.aiti.pw";
export const COUNTERSCALE_SRC = "https://stats.justdb.ai/tracker.js";

export const PAGE_TEXT = {
  "zh-CN": {
    catalogTitle: "演示视频",
    catalogLead: "aiti 产品与扩展的短视频演示——每个视频都保留完整的 scene.json 与源素材。",
    documentTitle: "aiti videos · 演示视频",
    duration: (value) => `时长 ${value}`,
    source: "源素材与 scene.json",
    searchPlaceholder: "搜索标题 / 简介 / 标签…",
    searchAria: "搜索视频",
    allTags: "全部",
    moreTags: "更多",
    lessTags: "收起",
    resultCount: (shown, total) => `${shown} / ${total} 个视频`,
    empty: "没有找到匹配的视频",
    clear: "清除筛选",
    dataSource: "数据源",
    notFoundTitle: "页面不存在 · aiti videos",
    notFoundHeading: "页面不存在",
    notFoundLead: "你访问的页面不存在或已移动。",
    notFoundHome: "返回视频列表",
    notFoundEnglish: "English version",
    back: "← 返回视频列表",
    download: "下载视频",
    demo: "在线互动演示",
    vtt: "字幕（VTT）",
    srt: "字幕（SRT）",
    subtitleLabel: "中文",
    footer:
      'MIT Licensed | Copyright © 2026 aiti-ai | <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">京ICP备2025116360号-3</a> | <a href="https://beian.mps.gov.cn/#/query/webSearch?code=11011402058288" target="_blank" rel="noopener noreferrer">京公网安备11011402058288号</a>',
  },
  "en-US": {
    catalogTitle: "Demo videos",
    catalogLead:
      "Short demo videos of aiti products and extensions — every video keeps its full scene.json and source assets.",
    documentTitle: "aiti videos · Demo videos",
    duration: (value) => `Duration ${value}`,
    source: "Source assets & scene.json",
    searchPlaceholder: "Search titles / summaries / tags…",
    searchAria: "Search videos",
    allTags: "All",
    moreTags: "Show more",
    lessTags: "Show less",
    resultCount: (shown, total) => `${shown} / ${total} videos`,
    empty: "No matching videos",
    clear: "Clear filters",
    dataSource: "Data source",
    notFoundTitle: "Page not found · aiti videos",
    notFoundHeading: "Page not found",
    notFoundLead: "The page you requested does not exist or has moved.",
    notFoundHome: "All videos",
    notFoundEnglish: "中文页面",
    back: "← All videos",
    download: "Download video",
    demo: "Interactive demo",
    vtt: "Subtitles (VTT)",
    srt: "Subtitles (SRT)",
    subtitleLabel: "English",
    footer: "MIT Licensed | Copyright © 2026 aiti-ai",
  },
};

export function localePath(lang) {
  if (!(lang in LOCALE_PATHS)) throw new Error(`Unsupported locale: ${lang}`);
  return LOCALE_PATHS[lang];
}

export function localeBase(lang) {
  const prefix = localePath(lang);
  return prefix ? `/${prefix}/` : "/";
}

export function assetPath(lang, slug, file) {
  return `${localeBase(lang)}${slug}/${file}`;
}

export function absoluteUrl(pathname) {
  const value = String(pathname || "/");
  return `${SITE_ORIGIN}${value.startsWith("/") ? value : `/${value}`}`;
}

export function isoDuration(ms) {
  const totalSeconds = Math.max(1, Math.round(Number(ms) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  let out = "PT";
  if (hours > 0) out += `${hours}H`;
  if (minutes > 0) out += `${minutes}M`;
  if (seconds > 0 || out === "PT") out += `${seconds}S`;
  return out;
}

export function ogLocale(locale) {
  return locale === "zh-CN" ? "zh_CN" : "en_US";
}

export function ogLocaleAlternate(locale) {
  return locale === "zh-CN" ? "en_US" : "zh_CN";
}

export function jsonForHtml(value) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
export function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function sourceUrl(slug) {
  return `${REPO_URL}/tree/${REPO_BRANCH}/videos/${slug}`;
}

export function sourceGiteeUrl(slug) {
  return `${GITEE_REPO_URL}/tree/${REPO_BRANCH}/videos/${slug}`;
}

function isFile(file) {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
}

// Recursively list files under dir as { path (relative, forward slashes), full, bytes }.
export function listDirectoryFiles(dir, { skipTopLevel = [] } = {}) {
  const files = [];
  const walk = (current, relDir) => {
    const entries = fs
      .readdirSync(current, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (!relDir && skipTopLevel.includes(entry.name)) continue;
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        walk(full, rel);
      } else if (entry.isFile()) {
        files.push({ path: rel, full, bytes: fs.statSync(full).size });
      }
    }
  };
  if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) walk(dir, "");
  return files;
}

// Resolve a project-relative source file: locale copy first, then videos/<slug>/shared/.
export function resolveSourceFile(videoDir, langDir, rel) {
  const langFile = path.join(langDir, rel);
  if (isFile(langFile)) return langFile;
  const sharedFile = path.join(videoDir, SHARED_DIR_NAME, rel);
  if (isFile(sharedFile)) return sharedFile;
  return null;
}

// Film intro/outro clips and expanded include renders are generated by recording
// film-src sub-scenes (scene include steps) and are never committed or archived as
// source assets.
export function isGeneratedFilmAsset(rel) {
  return /^assets\/film-[a-z0-9-]+\.mp4$/i.test(rel);
}

export function isGeneratedIncludeAsset(rel) {
  return /^assets\/includes\//i.test(rel);
}

// Generated run intermediates / trust metadata / lock files never belong in source bundles.
export function isGeneratedSourcePath(rel) {
  const segments = String(rel).split("/");
  if (segments.includes("runs")) return true;
  const base = segments[segments.length - 1];
  return base === "project.json" || base === ".aiti-video-studio.lock" || base === ".DS_Store";
}

// Source files for one locale: everything under the locale dir except out/, plus shared/
// files that the locale does not override. Generated film clips, include renders, runs/,
// trust project.json, studio locks and .DS_Store are excluded.
export function listLocaleSourceFiles(videoDir, langDir) {
  const files = listDirectoryFiles(langDir, { skipTopLevel: ["out"] }).filter(
    (file) =>
      !isGeneratedFilmAsset(file.path) &&
      !isGeneratedIncludeAsset(file.path) &&
      !isGeneratedSourcePath(file.path),
  );
  const seen = new Set(files.map((file) => file.path));
  const sharedDir = path.join(videoDir, SHARED_DIR_NAME);
  for (const file of listDirectoryFiles(sharedDir, { skipTopLevel: ["out"] })) {
    if (
      !seen.has(file.path) &&
      !isGeneratedFilmAsset(file.path) &&
      !isGeneratedIncludeAsset(file.path) &&
      !isGeneratedSourcePath(file.path)
    ) {
      files.push(file);
    }
  }
  return files;
}

export function analyticsBootScript() {
  if (!ANALYTICS_ENABLED) return "";
  const baidu = `https://hm.baidu.com/hm.js?${BAIDU_ANALYTICS_ID}`;
  return `<script>(function(){var started=false;function start(){if(started)return;started=true;var head=document.head||document.documentElement;function tag(src,attrs){var s=document.createElement("script");s.async=true;s.src=src;if(attrs){for(var k in attrs){s.setAttribute(k,attrs[k]);}}head.appendChild(s);}tag("${baidu}");tag("${COUNTERSCALE_SRC}",{id:"counterscale-script","data-site-id":"${COUNTERSCALE_SITE}"});}function schedule(){if(window.requestIdleCallback){window.requestIdleCallback(start,{timeout:3000});}else{setTimeout(start,1200);}}window._hmt=window._hmt||[];if(document.readyState==="complete"){schedule();}else{window.addEventListener("load",schedule,{once:true});}})();</script>`;
}

export function formatDuration(ms) {
  return `${(ms / 1000).toFixed(1)}s`;
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function loadVideos() {
  if (!fs.existsSync(VIDEOS_DIR)) return [];
  const videos = [];
  for (const entry of fs.readdirSync(VIDEOS_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(VIDEOS_DIR, entry.name);
    const metaPath = path.join(dir, "meta.json");
    if (!fs.existsSync(metaPath)) continue;
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    videos.push({ dir, meta });
  }
  videos.sort(
    (a, b) => (a.meta.order ?? 999) - (b.meta.order ?? 999) || a.meta.slug.localeCompare(b.meta.slug),
  );
  return videos;
}
