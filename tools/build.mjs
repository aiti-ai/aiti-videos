import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { runChecks } from "./check.mjs";
import {
  DEFAULT_ROBOTS,
  DIST_DIR,
  LOCALE_HTML_LANG,
  LOCALE_LABELS,
  LOCALE_PATHS,
  MAX_DIST_BYTES,
  MAX_FILE_BYTES,
  PAGES_CNAME,
  PAGE_TEXT,
  GITEE_REPO_URL,
  REPO_URL,
  ROOT,
  SITE_DEFAULT_IMAGE,
  SITE_DIR,
  SITE_FALLBACK_PUBLISHED_AT,
  SITE_NAME,
  SITE_PUBLISHER_NAME,
  SITE_PUBLISHER_URL,
  absoluteUrl,
  analyticsBootScript,
  assetPath,
  escapeHtml,
  escapeXml,
  formatDuration,
  isoDuration,
  jsonForHtml,
  listLocaleSourceFiles,
  localeBase,
  ogLocale,
  ogLocaleAlternate,
  sourceGiteeUrl,
  sourceUrl,
} from "./lib.mjs";

function copyFile(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

const siteAssetVersions = new Map();

function versionedSiteAsset(name) {
  if (!siteAssetVersions.has(name)) {
    const digest = crypto
      .createHash("sha256")
      .update(fs.readFileSync(path.join(SITE_DIR, name)))
      .digest("hex")
      .slice(0, 10);
    siteAssetVersions.set(name, digest);
  }
  return `/${name}?v=${siteAssetVersions.get(name)}`;
}

// Language preference handling: catalog pages auto-switch by browser language on
// first visit (zh* -> Chinese root, otherwise -> /en/); a manual header language
// switch click is remembered in localStorage. Video pages never auto-redirect.
const LOCALE_PREF_STORAGE_KEY = "aiti-videos.locale";

function renderLangSwitch(locale, links) {
  return Object.keys(LOCALE_PATHS)
    .map((lang) => {
      const current = lang === locale ? ' aria-current="page"' : "";
      return `<a href="${links[lang]}" data-locale="${lang}"${current}>${escapeHtml(LOCALE_LABELS[lang])}</a>`;
    })
    .join("");
}

function localeRedirectScript(locale) {
  const zhBase = localeBase("zh-CN");
  const enBase = localeBase("en-US");
  return `<script id="locale-auto-redirect">(function(){try{var K=${JSON.stringify(LOCALE_PREF_STORAGE_KEY)},CUR=${JSON.stringify(locale)},EN=${JSON.stringify(enBase)},ZH=${JSON.stringify(zhBase)};if(/googlebot|bingbot|bingpreview|baiduspider|yandexbot|duckduckbot|slurp|msnbot|applebot|facebookexternalhit|twitterbot|gptbot|chatgpt-user|oai-searchbot|claudebot|anthropic-ai|perplexitybot|ccbot|ia_archiver|crawler|spider/i.test(navigator.userAgent||""))return;var pref="";try{pref=localStorage.getItem(K)||""}catch(e){}var want=pref==="zh-CN"||pref==="en-US"?pref:"";if(!want){var ls=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||""];for(var i=0;i<ls.length;i++){var l=String(ls[i]||"").toLowerCase();if(l.indexOf("zh")===0){want="zh-CN";break}if(l.indexOf("en")===0){want="en-US";break}}if(!want)want=ls[0]?"en-US":"zh-CN";}if(want!==CUR)location.replace((want==="en-US"?EN:ZH)+location.search+location.hash);}catch(e){}})();</script>`;
}

function localeSwitchScript() {
  return `<script id="locale-pref-switch">(function(){function remember(e){var t=e.target;var a=t&&t.closest?t.closest(".lang-switch a[data-locale]"):null;if(!a)return;try{localStorage.setItem(${JSON.stringify(LOCALE_PREF_STORAGE_KEY)},a.getAttribute("data-locale"))}catch(err){}}document.addEventListener("click",remember);document.addEventListener("pointerdown",remember);})();</script>`;
}

function catalogAlternates() {
  const zh = absoluteUrl(localeBase("zh-CN"));
  const en = absoluteUrl(localeBase("en-US"));
  return [
    { hreflang: LOCALE_HTML_LANG["zh-CN"], href: zh },
    { hreflang: LOCALE_HTML_LANG["en-US"], href: en },
    { hreflang: "x-default", href: zh },
  ];
}

function videoAlternates(meta) {
  const links = Object.keys(LOCALE_PATHS)
    .filter((lang) => meta.languages.includes(lang))
    .map((lang) => ({
      hreflang: LOCALE_HTML_LANG[lang],
      href: absoluteUrl(`${localeBase(lang)}${meta.slug}/`),
    }));
  const defaultHref = meta.languages.includes("zh-CN")
    ? absoluteUrl(`${localeBase("zh-CN")}${meta.slug}/`)
    : links[0].href;
  return [...links, { hreflang: "x-default", href: defaultHref }];
}

function organizationJsonLd() {
  return {
    "@type": "Organization",
    name: SITE_PUBLISHER_NAME,
    url: SITE_PUBLISHER_URL,
  };
}

function renderDocument({
  locale,
  title,
  description,
  canonicalPath,
  alternates = [],
  robots = DEFAULT_ROBOTS,
  pageType = "website",
  imagePath,
  imageAlt,
  videoMeta = null,
  jsonLd = [],
  body,
  scripts = "",
  headExtra = "",
}) {
  const text = PAGE_TEXT[locale];
  const canonicalUrl = absoluteUrl(canonicalPath);
  const imageUrl = absoluteUrl(imagePath);
  const head = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1">`,
    `<meta name="robots" content="${escapeHtml(robots)}">`,
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}">`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}">`,
    ...alternates.map(
      (item) =>
        `<link rel="alternate" hreflang="${escapeHtml(item.hreflang)}" href="${escapeHtml(item.href)}">`,
    ),
    ...(headExtra ? [headExtra] : []),
    `<link rel="icon" href="/favicon.ico" sizes="any">`,
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`,
    `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`,
    `<link rel="stylesheet" href="${versionedSiteAsset("style.css")}">`,
    `<link rel="alternate" type="text/plain" title="LLMs.txt" href="/llms.txt">`,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}">`,
    `<meta property="og:type" content="${escapeHtml(pageType)}">`,
    `<meta property="og:title" content="${escapeHtml(title)}">`,
    `<meta property="og:description" content="${escapeHtml(description)}">`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}">`,
    `<meta property="og:image" content="${escapeHtml(imageUrl)}">`,
    `<meta property="og:image:width" content="${SITE_DEFAULT_IMAGE.width}">`,
    `<meta property="og:image:height" content="${SITE_DEFAULT_IMAGE.height}">`,
    `<meta property="og:image:alt" content="${escapeHtml(imageAlt || title)}">`,
    `<meta property="og:locale" content="${ogLocale(locale)}">`,
    `<meta property="og:locale:alternate" content="${ogLocaleAlternate(locale)}">`,
  ];
  if (videoMeta) {
    head.push(
      `<meta property="og:video:url" content="${escapeHtml(videoMeta.url)}">`,
      `<meta property="og:video:secure_url" content="${escapeHtml(videoMeta.url)}">`,
      `<meta property="og:video:type" content="video/mp4">`,
      `<meta property="og:video:width" content="${SITE_DEFAULT_IMAGE.width}">`,
      `<meta property="og:video:height" content="${SITE_DEFAULT_IMAGE.height}">`,
      `<meta property="og:video:duration" content="${videoMeta.durationSeconds}">`,
    );
  }
  head.push(
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(description)}">`,
    `<meta name="twitter:image" content="${escapeHtml(imageUrl)}">`,
  );
  for (const item of jsonLd) {
    head.push(`<script type="application/ld+json">${jsonForHtml(item)}</script>`);
  }
  const analytics = analyticsBootScript();
  if (analytics) head.push(analytics);

  return `<!doctype html>
<html lang="${LOCALE_HTML_LANG[locale]}">
<head>
  ${head.join("\n  ")}
</head>
<body>
<header class="site-header">
  <a class="brand" href="/">aiti <span>videos</span></a>
  <nav class="lang-switch" aria-label="Language">${body.langSwitch}</nav>
</header>
<main>
${body.main}
</main>
<footer class="site-footer">${text.footer}</footer>${scripts ? `\n${scripts}` : ""}
${localeSwitchScript()}
</body>
</html>
`;
}

function catalogLinks() {
  const links = {};
  for (const lang of Object.keys(LOCALE_PATHS)) links[lang] = localeBase(lang);
  return links;
}

function listSourceFiles(videoDir, langDir) {
  const files = listLocaleSourceFiles(videoDir, langDir);
  const rank = (filePath) => (filePath === "scene.json" ? 0 : filePath === "site/index.html" ? 1 : 2);
  return files.sort((a, b) => rank(a.path) - rank(b.path) || a.path.localeCompare(b.path));
}

function sourceRootReadme(meta, locale, files) {
  const hasEnvScript = files.some((file) => file.path === "scripts/env-prepare.mjs");
  const hasFilm = files.some((file) => file.path.startsWith("film-src/"));
  const lines = [
    `# Source archive — ${meta.slug} (${locale})`,
    "",
    "This archive is a self-contained Video Studio locale project directory (repository `videos/<slug>/<locale>/` plus shared files expanded in place).",
    "",
    "## Layout",
    "",
    "- `scene.json` — scene script (single source of truth)",
    "- `source/README.md` — environment / reproduction notes for this video",
    "- `site/` — static capture page when the scene records a local browser page",
    "- `assets/` — non-generated source assets (bgm, raw captures, …)",
    "- `scripts/` — trusted project scripts (environment launcher / wait helpers) when present",
    "- `film-src/` — full film sub-scenes included by the main scene (rendered during record, never prebuilt)",
    "- `out/` — not included; final deliverables are provided separately",
    "",
    "## Re-record",
    "",
    "1. Unpack this archive and open/register the directory as a project in Video Studio (panel) or use the CLI.",
    "2. Review the project scripts and allow scripts trust once (required for `setup.launch`/`script` steps):",
    "   `node <aiti-video-studio>/cli/main.mjs trust . --yes` (CLI) or Scene tab → allow project scripts.",
    ...(hasEnvScript
      ? ["3. Run `node <aiti-video-studio>/cli/main.mjs record . --json`; the environment initializer resets its isolated cache, starts/waits for services and cleans up automatically. External prerequisites (model config, credentials, Docker/network) are listed in `source/README.md`."]
      : ["3. Run `node <aiti-video-studio>/cli/main.mjs record . --json`; static scenes start their local server via `setup.launch` (pure `surface: \"film\"` scenes need no server)."]),
    ...(hasFilm
      ? ["4. `film-src/{intro,outro}` sub-scenes are recorded automatically by the main scene (`include` + `record: true`); generated clips go to `assets/includes/` and `film-src/*/runs/` and are not part of this archive."]
      : []),
    "5. Generated intermediates (`runs/`, `assets/includes/`, `assets/film-*.mp4`) are gitignored and excluded from source archives.",
    "",
  ];
  return lines.join("\n");
}

function sourceMode(fullPath, fallback = 0o644) {
  try {
    return fs.statSync(fullPath).mode & 0o111 ? 0o755 : fallback;
  } catch {
    return fallback;
  }
}

function buildSourceArchives(videos) {
  const archives = new Map();
  for (const video of videos) {
    const { meta } = video;
    for (const locale of meta.languages) {
      const langDir = path.join(video.dir, locale);
      const files = listSourceFiles(video.dir, langDir);
      if (files.length === 0) {
        throw new Error(`No source files found for ${meta.slug}/${locale}`);
      }
      const rootReadme = sourceRootReadme(meta, locale, files);
      const baseUrl = `${localeBase(locale)}${meta.slug}/source/`;
      const readmeBytes = Buffer.byteLength(rootReadme);
      const manifestFiles = [
        {
          path: "README.md",
          bytes: readmeBytes,
          url: `${baseUrl}README.md`,
          mode: 0o644,
        },
        ...files.map((file) => ({
          path: file.path,
          bytes: file.bytes,
          url: `${baseUrl}${encodeURI(file.path)}`,
          mode: sourceMode(file.full),
        })),
      ];
      archives.set(`${meta.slug}/${locale}`, {
        rootReadme,
        manifest: {
          zipName: `${meta.slug}-${locale}-source.zip`,
          totalBytes: manifestFiles.reduce((sum, file) => sum + file.bytes, 0),
          github: sourceUrl(meta.slug),
          gitee: sourceGiteeUrl(meta.slug),
          files: manifestFiles,
        },
      });
    }
  }
  return archives;
}

function demoLabelFor(meta, locale) {
  const label = meta?.demo?.label;
  if (label && typeof label === "object" && typeof label[locale] === "string" && label[locale].trim()) return label[locale].trim();
  return PAGE_TEXT[locale]?.demo || PAGE_TEXT["en-US"].demo;
}

function demoUrlFor(url, locale) {
  try {
    const u = new URL(url);
    u.searchParams.set("lang", locale === "en-US" ? "en" : "zh");
    return u.toString();
  } catch { return url; }
}

function buildCatalog(videos, archives) {
  const entries = videos.map(({ meta }) => {
    const pages = {};
    const posters = {};
    const videoFiles = {};
    const subtitles = {};
    const sources = {};
    const sourceArchive = {};
    const demo = {};
    const demoLabels = {};
    for (const lang of meta.languages) {
      if (meta.demo && typeof meta.demo.url === "string") {
        demo[lang] = demoUrlFor(meta.demo.url, lang);
        demoLabels[lang] = demoLabelFor(meta, lang);
      }
      pages[lang] = `${localeBase(lang)}${meta.slug}/`;
      posters[lang] = assetPath(lang, meta.slug, "poster.jpg");
      videoFiles[lang] = assetPath(lang, meta.slug, "video.mp4");
      subtitles[lang] = {
        vtt: assetPath(lang, meta.slug, `subtitles.${lang}.vtt`),
        srt: assetPath(lang, meta.slug, `subtitles.${lang}.srt`),
      };
      sources[lang] = sourceUrl(meta.slug);
      sourceArchive[lang] = archives.get(`${meta.slug}/${lang}`).manifest;
    }
    return {
      slug: meta.slug,
      order: meta.order,
      publishedAt: meta.publishedAt || SITE_FALLBACK_PUBLISHED_AT,
      subtitleMode: meta.subtitleMode || 'burned',
      tags: Array.isArray(meta.tags) ? meta.tags : [],
      languages: meta.languages,
      titles: meta.titles,
      summaries: meta.summaries,
      durationMs: meta.durationMs,
      pages,
      posters,
      videos: videoFiles,
      subtitles,
      sources,
      sourceArchive,
      demo: Object.keys(demo).length ? demo : null,
      demoLabels: Object.keys(demoLabels).length ? demoLabels : null,
    };
  });
  return {
    schemaVersion: 3,
    generatedAt: new Date().toISOString(),
    count: entries.length,
    videos: entries,
  };
}

/**
 * Aggregated catalog for consumers that need metadata + every scene.json in one
 * request (Video Studio demo mock, tooling). Kept separate from videos.json so
 * the public wall keeps its small catalog payload.
 */
function buildStudioCatalog(videos, catalog) {
  const bySlug = new Map(videos.map((video) => [video.meta.slug, video]));
  const entries = catalog.videos.map((entry) => {
    const video = bySlug.get(entry.slug);
    const scenes = {};
    for (const lang of entry.languages) {
      const scenePath = path.join(video.dir, lang, "scene.json");
      scenes[lang] = JSON.parse(fs.readFileSync(scenePath, "utf8"));
    }
    return { ...entry, scenes };
  });
  return {
    schemaVersion: 1,
    generatedAt: catalog.generatedAt,
    count: entries.length,
    videos: entries,
  };
}

function sourceTriggerAttrs(archive, slug, locale) {
  const fallback = archive.github || "#";
  return `href="${escapeHtml(fallback)}" target="_blank" rel="noopener" data-source-dialog data-slug="${escapeHtml(slug)}" data-locale="${escapeHtml(locale)}"`;
}

function renderCardHtml(video, locale, text) {
  const pageUrl = video.pages[locale];
  const posterUrl = video.posters[locale];
  const title = escapeHtml(video.titles[locale]);
  const summary = escapeHtml(video.summaries[locale]);
  const duration = escapeHtml(text.duration(formatDuration(video.durationMs[locale])));
  const archive = video.sourceArchive && video.sourceArchive[locale];
  const sourceAttrs = archive
    ? sourceTriggerAttrs(archive, video.slug, locale)
    : `href="${video.sources[locale]}" target="_blank" rel="noopener"`;
  const demoUrl = video.demo && video.demo[locale];
  const demoLabel = (video.demoLabels && video.demoLabels[locale]) || text.demo;
  const demoDot = demoUrl
    ? `\n      <span class="meta-dot"><a href="${escapeHtml(demoUrl)}" target="_blank" rel="noopener">${escapeHtml(demoLabel)}</a></span>`
    : "";
  const tags =
    video.tags && video.tags.length
      ? `\n      <div class="video-tags">${video.tags
          .map((tag) => `<span class="video-tag">#${escapeHtml(tag)}</span>`)
          .join("")}</div>`
      : "";
  return `  <article class="video-card">
    <a class="thumb" href="${pageUrl}" aria-label="${title}"><img src="${posterUrl}" alt="${title}" loading="lazy" width="1280" height="720"></a>
    <div class="video-card-body">
      <h2><a href="${pageUrl}">${title}</a></h2>
      <p>${summary}</p>${tags}
      <div class="video-meta"><span>${duration}</span>${demoDot}<span class="meta-dot"><a ${sourceAttrs}>${escapeHtml(text.source)}</a></span></div>
    </div>
  </article>`;
}

function sortedCatalogVideos(catalog, locale) {
  return catalog.videos
    .filter((video) => video.languages.includes(locale))
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.slug.localeCompare(b.slug));
}

function renderWallControls(locale, videos, text) {
  const counts = new Map();
  for (const video of videos) {
    for (const tag of video.tags || []) counts.set(tag, (counts.get(tag) || 0) + 1);
  }
  const allTags = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const chips = [
    `<button type="button" class="wall-chip" data-value="all" aria-pressed="true"><span>${escapeHtml(text.allTags)}</span><span class="wall-chip-n">${videos.length}</span></button>`,
    ...allTags.map(
      ([tag, count]) =>
        `<button type="button" class="wall-chip" data-value="${escapeHtml(tag)}" aria-pressed="false"><span>${escapeHtml(`#${tag}`)}</span><span class="wall-chip-n">${count}</span></button>`,
    ),
  ].join("\n      ");
  return `<div class="wall-toolbar">
    <input class="wall-search" id="wall-search" type="search" value="" placeholder="${escapeHtml(text.searchPlaceholder)}" aria-label="${escapeHtml(text.searchAria)}" autocomplete="off">
  </div>
  <div class="wall-chips-block">
    <div class="wall-chips-wrap" id="wall-chips-wrap" data-collapsed="true">
      <div class="wall-chips" id="wall-chips">
        ${chips}
      </div>
    </div>
    <button type="button" class="wall-chips-toggle" id="wall-chips-toggle" aria-expanded="false" aria-controls="wall-chips">
      <span class="wall-chips-toggle-label">${escapeHtml(text.moreTags)}</span>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </button>
  </div>
  <div class="wall-meta">
    <span class="wall-count" id="wall-count">${escapeHtml(text.resultCount(videos.length, videos.length))}</span>
    <button type="button" class="wall-clear" id="wall-clear" hidden>${escapeHtml(text.clear)}</button>
    <span class="wall-source">${escapeHtml(text.dataSource)}: <a href="/videos.json" target="_blank" rel="noopener">/videos.json</a></span>
  </div>`;
}

function catalogJsonLd(locale, videos) {
  const text = PAGE_TEXT[locale];
  const catalogUrl = absoluteUrl(localeBase(locale));
  const itemList = videos.map((video, index) => ({
    "@type": "ListItem",
    position: index + 1,
    url: absoluteUrl(video.pages[locale]),
    name: video.titles[locale],
  }));
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: text.documentTitle,
      description: text.catalogLead,
      url: catalogUrl,
      inLanguage: LOCALE_HTML_LANG[locale],
      isPartOf: { "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: itemList.length,
        itemListElement: itemList,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: catalogUrl,
      inLanguage: LOCALE_HTML_LANG[locale],
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${catalogUrl}?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
  ];
}

function renderCatalog(locale, catalog) {
  const text = PAGE_TEXT[locale];
  const videos = sortedCatalogVideos(catalog, locale);
  const cards = videos.map((video) => renderCardHtml(video, locale, text)).join("\n");
  const catalogJson = jsonForHtml(catalog);
  const scripts = `<script type="application/json" id="videos-catalog-data">${catalogJson}</script>
<script src="${versionedSiteAsset("video-wall.js")}" defer></script>
<script src="${versionedSiteAsset("source-zip.js")}" defer></script>
<script src="${versionedSiteAsset("source-dialog.js")}" defer></script>`;
  const controls = renderWallControls(locale, videos, text);
  const imageVideo = videos[0];

  const main = `<section class="intro">
  <h1>${escapeHtml(text.catalogTitle)}</h1>
  <p>${escapeHtml(text.catalogLead)}</p>
</section>
<section class="video-wall" id="video-wall" data-locale="${locale}">
  <div class="wall-controls" id="wall-controls">
  ${controls}
  </div>
  <div class="video-grid" id="wall-grid">
${cards}
  </div>
</section>`;

  return renderDocument({
    locale,
    title: text.documentTitle,
    description: text.catalogLead,
    canonicalPath: localeBase(locale),
    alternates: catalogAlternates(),
    imagePath: imageVideo ? imageVideo.posters[locale] : "/favicon.svg",
    imageAlt: imageVideo ? imageVideo.titles[locale] : text.catalogTitle,
    jsonLd: catalogJsonLd(locale, videos),
    headExtra: `${localeRedirectScript(locale)}\n<noscript><style>.wall-chips-wrap[data-collapsed="true"] .wall-chips{max-height:none;overflow:visible}.wall-chips-toggle{display:none}</style></noscript>`,
    body: {
      langSwitch: renderLangSwitch(locale, catalogLinks()),
      main,
    },
    scripts,
  });
}

function renderVideoPage(video, locale, archive) {
  const { meta } = video;
  const text = PAGE_TEXT[locale];
  const pagePath = `${localeBase(locale)}${meta.slug}/`;
  const title = meta.titles[locale];
  const summary = meta.summaries[locale];
  const duration = formatDuration(meta.durationMs[locale]);
  const videoUrl = assetPath(locale, meta.slug, "video.mp4");
  const posterUrl = assetPath(locale, meta.slug, "poster.jpg");
  const vttUrl = assetPath(locale, meta.slug, `subtitles.${locale}.vtt`);
  const demoUrl = meta.demo && typeof meta.demo.url === "string" ? demoUrlFor(meta.demo.url, locale) : "";
  const demoLabel = demoLabelFor(meta, locale);
  const demoAction = demoUrl
    ? `\n    <a class="button-link demo-link" href="${escapeHtml(demoUrl)}" target="_blank" rel="noopener">${escapeHtml(demoLabel)} ↗</a>`
    : "";
  const srtUrl = assetPath(locale, meta.slug, `subtitles.${locale}.srt`);

  const pageLinks = {};
  for (const lang of Object.keys(LOCALE_PATHS)) {
    pageLinks[lang] = meta.languages.includes(lang)
      ? `${localeBase(lang)}${meta.slug}/`
      : localeBase(lang);
  }

  // Burned captions are already in the picture; clean modes (track/soft) attach the sidecar VTT
  // as a <track> so browsers can display captions (browsers generally ignore MP4 mov_text).
  const track = ['track', 'soft'].includes(meta.subtitleMode)
    ? `\n    <track kind="captions" src="${vttUrl}" srclang="${locale}" label="${escapeHtml(text.subtitleLabel)}" default>`
    : '';
  const main = `<div class="player-page">
  <a class="back-link" href="${localeBase(locale)}">${escapeHtml(text.back)}</a>
  <h1>${escapeHtml(title)}</h1>
  <p class="summary">${escapeHtml(summary)}</p>
  <video class="video-player" controls preload="metadata" playsinline poster="${posterUrl}" width="1280" height="720">
    <source src="${videoUrl}" type="video/mp4">${track}
  </video>
  <div class="player-actions">${demoAction}
    <a class="button-link" href="${videoUrl}" download>${escapeHtml(text.download)}</a>
    <a class="button-link" href="${vttUrl}">${escapeHtml(text.vtt)}</a>
    <a class="button-link" href="${srtUrl}">${escapeHtml(text.srt)}</a>
    <a class="button-link" ${sourceTriggerAttrs(archive, meta.slug, locale)}>${escapeHtml(text.source)}</a>
  </div>
  <p class="player-meta">${escapeHtml(text.duration(duration))}</p>
</div>`;

  const archiveJson = jsonForHtml({ slug: meta.slug, locale, archive });
  const scripts = `<script type="application/json" id="video-source-archive">${archiveJson}</script>
<script src="${versionedSiteAsset("source-zip.js")}" defer></script>
<script src="${versionedSiteAsset("source-dialog.js")}" defer></script>`;
  const pageUrl = absoluteUrl(pagePath);
  const publishedAt = meta.publishedAt || SITE_FALLBACK_PUBLISHED_AT;
  const videoObject = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: title,
    description: summary,
    thumbnailUrl: [absoluteUrl(posterUrl)],
    uploadDate: publishedAt,
    duration: isoDuration(meta.durationMs[locale]),
    contentUrl: absoluteUrl(videoUrl),
    url: pageUrl,
    inLanguage: LOCALE_HTML_LANG[locale],
    isFamilyFriendly: true,
    width: SITE_DEFAULT_IMAGE.width,
    height: SITE_DEFAULT_IMAGE.height,
    encodingFormat: "video/mp4",
    publisher: organizationJsonLd(),
  };
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: text.catalogTitle,
        item: absoluteUrl(localeBase(locale)),
      },
      { "@type": "ListItem", position: 2, name: title, item: pageUrl },
    ],
  };

  return renderDocument({
    locale,
    title: `${title} · ${SITE_NAME}`,
    description: summary,
    canonicalPath: pagePath,
    alternates: videoAlternates(meta),
    pageType: "video.other",
    imagePath: posterUrl,
    imageAlt: title,
    videoMeta: {
      url: absoluteUrl(videoUrl),
      durationSeconds: Math.max(1, Math.round(meta.durationMs[locale] / 1000)),
    },
    jsonLd: [videoObject, breadcrumbs],
    body: {
      langSwitch: renderLangSwitch(locale, pageLinks),
      main,
    },
    scripts,
  });
}

function latestPublishedAt(videos) {
  const dates = videos.map((video) => video.publishedAt).filter(Boolean).sort();
  return dates.length ? dates[dates.length - 1] : SITE_FALLBACK_PUBLISHED_AT;
}

function allPageEntries(catalog) {
  const entries = [];
  const catalogLastmod = latestPublishedAt(catalog.videos);
  for (const locale of Object.keys(LOCALE_PATHS)) {
    entries.push({
      type: "catalog",
      locale,
      canonicalPath: localeBase(locale),
      alternates: catalogAlternates(),
      lastmod: catalogLastmod,
    });
  }
  for (const video of catalog.videos) {
    const alternates = [];
    for (const lang of Object.keys(LOCALE_PATHS)) {
      if (!video.languages.includes(lang)) continue;
      alternates.push({
        hreflang: LOCALE_HTML_LANG[lang],
        href: absoluteUrl(`${localeBase(lang)}${video.slug}/`),
      });
    }
    const defaultHref = video.languages.includes("zh-CN")
      ? absoluteUrl(`${localeBase("zh-CN")}${video.slug}/`)
      : alternates[0].href;
    alternates.push({ hreflang: "x-default", href: defaultHref });
    for (const lang of video.languages) {
      entries.push({
        type: "video",
        slug: video.slug,
        locale: lang,
        canonicalPath: `${localeBase(lang)}${video.slug}/`,
        alternates,
        lastmod: video.publishedAt || SITE_FALLBACK_PUBLISHED_AT,
      });
    }
  }
  return entries;
}

function buildSitemap(catalog) {
  const rows = allPageEntries(catalog).map((entry) => {
    const links = entry.alternates
      .map(
        (item) =>
          `    <xhtml:link rel="alternate" hreflang="${escapeXml(item.hreflang)}" href="${escapeXml(item.href)}"/>`,
      )
      .join("\n");
    return `  <url>
    <loc>${escapeXml(absoluteUrl(entry.canonicalPath))}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
${links}
  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${rows.join("\n")}
</urlset>
`;
}

function buildRobots() {
  return `# video.aiti.pw robots.txt
# AI crawlers are welcome (search, answer engines and training/archival crawlers).
# LLM-friendly index: ${absoluteUrl("/llms.txt")}

User-agent: *
Allow: /

User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: GPTBot
User-agent: ClaudeBot
User-agent: Claude-SearchBot
User-agent: PerplexityBot
User-agent: Perplexity-User
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: Bytespider
User-agent: CCBot
Allow: /

Sitemap: ${absoluteUrl("/sitemap.xml")}
`;
}

function cleanInline(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function buildLlmsTxt(catalog) {
  const lines = [
    "# aiti videos",
    "",
    "> Short demo videos of aiti products and extensions — every video keeps its full scene.json and source assets.",
    "> aiti 产品与扩展的短视频演示——每个视频都保留完整的 scene.json 与源素材。",
    "",
    "## Start here / 从这里开始",
    "",
    `- 中文目录页 (Chinese catalog): ${absoluteUrl(localeBase("zh-CN"))}`,
    `- English catalog: ${absoluteUrl(localeBase("en-US"))}`,
    `- Machine-readable catalog (schema v3: links, posters, durations, tags, languages, source manifest): ${absoluteUrl("/videos.json")}`,
    `- Sitemap: ${absoluteUrl("/sitemap.xml")}`,
    `- Source repository: ${REPO_URL} · ${GITEE_REPO_URL}`,
    "",
  ];
  for (const locale of Object.keys(LOCALE_PATHS)) {
    const heading = locale === "zh-CN" ? "## 视频（中文）" : "## Videos (English)";
    lines.push(heading, "");
    const videos = catalog.videos.filter((video) => video.languages.includes(locale));
    for (const video of videos) {
      const title = cleanInline(video.titles[locale]);
      const summary = cleanInline(video.summaries[locale]);
      const tags = (video.tags || []).map((tag) => `#${tag}`).join(" ");
      const subtitles = video.subtitles?.[locale];
      const archive = video.sourceArchive?.[locale];
      lines.push(`### ${title}`, "");
      lines.push(`- Page: ${absoluteUrl(video.pages[locale])}`);
      lines.push(`- Video (MP4): ${absoluteUrl(video.videos[locale])}`);
      lines.push(`- Poster: ${absoluteUrl(video.posters[locale])}`);
      if (subtitles) {
        lines.push(`- Subtitles: ${absoluteUrl(subtitles.vtt)} (VTT) · ${absoluteUrl(subtitles.srt)} (SRT)`);
      }
      lines.push(`- Duration: ${(video.durationMs[locale] / 1000).toFixed(1)}s`);
      if (tags) lines.push(`- Tags: ${tags}`);
      if (video.sources?.[locale]) lines.push(`- Source (GitHub): ${video.sources[locale]}`);
      if (archive?.gitee) lines.push(`- Source (Gitee): ${archive.gitee}`);
      if (archive?.files) {
        lines.push(`- Source files: ${archive.files.length} files — manifest on the player page or with "Source assets & scene.json" (${absoluteUrl(video.pages[locale])}?source=1)`);
      }
      lines.push(`- Summary: ${summary}`, "");
    }
  }
  lines.push(
    "## Notes for AI assistants",
    "",
    "- Every catalog and player page is static HTML rendered at build time; no JavaScript is required to read titles, summaries, tags or links.",
    "- Player pages include schema.org VideoObject + BreadcrumbList JSON-LD; catalogs include CollectionPage + ItemList + WebSite (SearchAction).",
    "- Each video keeps its full source (scene.json, capture page, subtitles, poster) under the video page's source manifest and GitHub/Gitee links.",
    "- Chinese pages live at the root path; English pages are under /en/.",
    "",
  );
  return `${lines.join("\n")}\n`;
}

function renderNotFound() {
  const zh = PAGE_TEXT["zh-CN"];
  const en = PAGE_TEXT["en-US"];
  const main = `<section class="intro">
  <h1>404 — ${escapeHtml(zh.notFoundHeading)}</h1>
  <p>${escapeHtml(zh.notFoundLead)}</p>
  <p>${escapeHtml(en.notFoundLead)}</p>
  <p><a href="/">${escapeHtml(zh.notFoundHome)}</a> · <a href="/en/">${escapeHtml(en.notFoundHome)}</a></p>
</section>`;
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,follow">
  <title>${escapeHtml(zh.notFoundTitle)}</title>
  <meta name="description" content="${escapeHtml(zh.notFoundLead)}">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="stylesheet" href="${versionedSiteAsset("style.css")}">
</head>
<body>
<header class="site-header">
  <a class="brand" href="/">aiti <span>videos</span></a>
  <nav class="lang-switch" aria-label="Language"><a href="/">${escapeHtml(LOCALE_LABELS["zh-CN"])}</a><a href="/en/">${escapeHtml(LOCALE_LABELS["en-US"])}</a></nav>
</header>
<main>
${main}
</main>
<footer class="site-footer">${zh.footer}</footer>
</body>
</html>
`;
}

function verifySeoOutputs(catalog) {
  const errors = [];
  const entries = allPageEntries(catalog);
  for (const entry of entries) {
    const rel = path.join(entry.canonicalPath.slice(1), "index.html");
    const file = path.join(DIST_DIR, rel);
    if (!fs.existsSync(file)) {
      errors.push(`missing html ${rel}`);
      continue;
    }
    const html = fs.readFileSync(file, "utf8");
    if (!/<title>[^<]+<\/title>/.test(html)) errors.push(`${rel}: missing title`);
    if (!/<meta name="description" content="[^"]+">/.test(html)) errors.push(`${rel}: missing description`);
    const canonicalTag = `<link rel="canonical" href="${escapeHtml(absoluteUrl(entry.canonicalPath))}">`;
    if (!html.includes(canonicalTag)) errors.push(`${rel}: missing canonical`);
    if (!html.includes('<link rel="icon" href="/favicon.ico" sizes="any">')) {
      errors.push(`${rel}: missing favicon.ico link`);
    }
    if (!html.includes('<link rel="apple-touch-icon" href="/apple-touch-icon.png">')) {
      errors.push(`${rel}: missing apple-touch-icon link`);
    }
    for (const hreflang of ["zh-CN", "en", "x-default"]) {
      if (!html.includes(`hreflang="${hreflang}"`)) errors.push(`${rel}: missing hreflang ${hreflang}`);
    }
    for (const prop of ["og:title", "og:url", "og:image", "og:locale"]) {
      if (!html.includes(`property="${prop}"`)) errors.push(`${rel}: missing ${prop}`);
    }
    if (!html.includes('name="twitter:card"')) errors.push(`${rel}: missing twitter card`);
    const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    if (ldMatches.length === 0) {
      errors.push(`${rel}: missing JSON-LD`);
      continue;
    }
    const objects = [];
    for (const match of ldMatches) {
      try {
        objects.push(JSON.parse(match[1]));
      } catch (error) {
        errors.push(`${rel}: invalid JSON-LD (${error instanceof Error ? error.message : String(error)})`);
      }
    }
    const types = objects.map((item) => item["@type"]);
    if (entry.type === "catalog") {
      if (!types.includes("CollectionPage") || !types.includes("WebSite")) {
        errors.push(`${rel}: missing catalog JSON-LD types`);
      }
      const collection = objects.find((item) => item["@type"] === "CollectionPage");
      const expectedCount = sortedCatalogVideos(catalog, entry.locale).length;
      if (collection?.mainEntity?.numberOfItems !== expectedCount) {
        errors.push(`${rel}: ItemList count mismatch`);
      }
      const cards = (html.match(/<article class="video-card">/g) || []).length;
      if (cards !== expectedCount) {
        errors.push(`${rel}: expected ${expectedCount} static cards, found ${cards}`);
      }
      if (!html.includes('class="wall-search"')) errors.push(`${rel}: missing pre-rendered search control`);
      if (!html.includes('id="wall-chips"')) errors.push(`${rel}: missing pre-rendered tag chips`);
      if (!html.includes('id="wall-chips-toggle"')) errors.push(`${rel}: missing tag chips toggle`);
      if (!html.includes('id="wall-chips-wrap" data-collapsed="true"')) {
        errors.push(`${rel}: tag chips should default to collapsed`);
      }
      if (!html.includes('id="locale-auto-redirect"')) {
        errors.push(`${rel}: catalog missing locale auto-redirect script`);
      }
    } else {
      if (!types.includes("VideoObject") || !types.includes("BreadcrumbList")) {
        errors.push(`${rel}: missing video JSON-LD types`);
      }
      const video = objects.find((item) => item["@type"] === "VideoObject");
      if (!video?.name || !video?.description || !video?.thumbnailUrl || !video?.contentUrl) {
        errors.push(`${rel}: incomplete VideoObject`);
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(video?.uploadDate || ""))) {
        errors.push(`${rel}: bad uploadDate`);
      }
      if (!/^PT/.test(String(video?.duration || ""))) errors.push(`${rel}: bad duration`);
      if (!html.includes('property="og:video:url"')) errors.push(`${rel}: missing og:video:url`);
      if (html.includes('id="locale-auto-redirect"')) {
        errors.push(`${rel}: video page must not auto-redirect locale`);
      }
    }
  }
  const sitemapFile = path.join(DIST_DIR, "sitemap.xml");
  const sitemap = fs.existsSync(sitemapFile) ? fs.readFileSync(sitemapFile, "utf8") : "";
  if (!sitemap) errors.push("missing sitemap.xml");
  if (sitemap && (sitemap.match(/<url>/g) || []).length !== entries.length) {
    errors.push("sitemap url count mismatch");
  }
  for (const entry of entries) {
    const loc = `<loc>${escapeXml(absoluteUrl(entry.canonicalPath))}</loc>`;
    if (!sitemap.includes(loc)) errors.push(`sitemap missing ${entry.canonicalPath}`);
  }
  const robotsFile = path.join(DIST_DIR, "robots.txt");
  const robots = fs.existsSync(robotsFile) ? fs.readFileSync(robotsFile, "utf8") : "";
  if (!robots.includes(`Sitemap: ${absoluteUrl("/sitemap.xml")}`)) {
    errors.push("robots.txt missing Sitemap line");
  }
  if (!robots.includes("User-agent: GPTBot") || !robots.includes("User-agent: ClaudeBot")) {
    errors.push("robots.txt missing explicit AI crawler allowances");
  }
  const llmsFile = path.join(DIST_DIR, "llms.txt");
  const llms = fs.existsSync(llmsFile) ? fs.readFileSync(llmsFile, "utf8") : "";
  if (!llms) {
    errors.push("missing llms.txt");
  } else {
    if (!llms.includes(absoluteUrl("/videos.json"))) errors.push("llms.txt missing videos.json link");
    for (const locale of Object.keys(LOCALE_PATHS)) {
      if (!llms.includes(absoluteUrl(localeBase(locale)))) {
        errors.push(`llms.txt missing catalog ${localeBase(locale)}`);
      }
    }
    for (const entry of entries) {
      if (entry.type === "video" && !llms.includes(absoluteUrl(entry.canonicalPath))) {
        errors.push(`llms.txt missing ${entry.canonicalPath}`);
      }
    }
  }
  for (const asset of ["favicon.ico", "favicon.svg", "apple-touch-icon.png"]) {
    if (!fs.existsSync(path.join(DIST_DIR, asset))) errors.push(`missing ${asset}`);
  }
  const notFoundFile = path.join(DIST_DIR, "404.html");
  if (!fs.existsSync(notFoundFile)) {
    errors.push("missing 404.html");
  } else {
    const html = fs.readFileSync(notFoundFile, "utf8");
    if (!html.includes('name="robots" content="noindex,follow"')) {
      errors.push("404.html should be noindex");
    }
    if (!html.includes('<link rel="icon" href="/favicon.ico" sizes="any">')) {
      errors.push("404.html: missing favicon.ico link");
    }
  }
  const studioFile = path.join(DIST_DIR, "video-studio.json");
  if (!fs.existsSync(studioFile)) {
    errors.push("missing video-studio.json");
  } else {
    try {
      const studio = JSON.parse(fs.readFileSync(studioFile, "utf8"));
      if (studio.schemaVersion !== 1 || studio.count !== catalog.count || !Array.isArray(studio.videos) || studio.videos.length !== catalog.count) {
        errors.push("video-studio.json header/count mismatch");
      }
      for (const video of studio.videos || []) {
        const expected = catalog.videos.find((entry) => entry.slug === video.slug);
        if (!expected) { errors.push(`video-studio.json unknown video ${video.slug}`); continue; }
        for (const lang of expected.languages) {
          const scene = video.scenes?.[lang];
          if (!scene || typeof scene !== "object" || scene.language !== lang || !Array.isArray(scene.steps)) {
            errors.push(`video-studio.json ${video.slug}/${lang}: scene missing or invalid`);
          }
        }
      }
    } catch (error) {
      errors.push(`video-studio.json invalid JSON: ${error.message}`);
    }
  }
  if (errors.length > 0) throw new Error(`seo check failed:\n- ${errors.join("\n- ")}`);
}

function build() {
  const { videos } = runChecks({ quiet: true });
  const archives = buildSourceArchives(videos);
  const catalog = buildCatalog(videos, archives);

  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(DIST_DIR, { recursive: true });

  copyFile(path.join(SITE_DIR, "style.css"), path.join(DIST_DIR, "style.css"));
  copyFile(path.join(SITE_DIR, "video-wall.js"), path.join(DIST_DIR, "video-wall.js"));
  copyFile(path.join(SITE_DIR, "source-zip.js"), path.join(DIST_DIR, "source-zip.js"));
  copyFile(path.join(SITE_DIR, "source-dialog.js"), path.join(DIST_DIR, "source-dialog.js"));
  copyFile(path.join(SITE_DIR, "favicon.svg"), path.join(DIST_DIR, "favicon.svg"));
  copyFile(path.join(SITE_DIR, "favicon.ico"), path.join(DIST_DIR, "favicon.ico"));
  copyFile(path.join(SITE_DIR, "apple-touch-icon.png"), path.join(DIST_DIR, "apple-touch-icon.png"));
  copyFile(path.join(ROOT, "edgeone.json"), path.join(DIST_DIR, "edgeone.json"));
  fs.writeFileSync(path.join(DIST_DIR, "CNAME"), `${PAGES_CNAME}\n`);
  fs.writeFileSync(path.join(DIST_DIR, "videos.json"), `${JSON.stringify(catalog, null, 2)}\n`);
  const studioCatalog = buildStudioCatalog(videos, catalog);
  fs.writeFileSync(path.join(DIST_DIR, "video-studio.json"), `${JSON.stringify(studioCatalog, null, 2)}\n`);

  for (const video of videos) {
    const { meta } = video;
    for (const locale of meta.languages) {
      const langDir = path.join(video.dir, locale);
      const outDir = path.join(DIST_DIR, localeBase(locale).slice(1), meta.slug);
      const archive = archives.get(`${meta.slug}/${locale}`);
      copyFile(path.join(langDir, "out/final.mp4"), path.join(outDir, "video.mp4"));
      copyFile(path.join(langDir, "out/poster.jpg"), path.join(outDir, "poster.jpg"));
      copyFile(
        path.join(langDir, "out/final.vtt"),
        path.join(outDir, `subtitles.${locale}.vtt`),
      );
      copyFile(
        path.join(langDir, "out/final.srt"),
        path.join(outDir, `subtitles.${locale}.srt`),
      );
      copyFile(path.join(langDir, "out/chapters.txt"), path.join(outDir, "chapters.txt"));
      for (const file of listSourceFiles(video.dir, langDir)) {
        copyFile(file.full, path.join(outDir, "source", file.path));
      }
      fs.mkdirSync(path.join(outDir, "source"), { recursive: true });
      fs.writeFileSync(path.join(outDir, "source", "README.md"), archive.rootReadme);
      fs.writeFileSync(
        path.join(outDir, "index.html"),
        renderVideoPage(video, locale, archive.manifest),
      );
    }
  }

  for (const locale of Object.keys(LOCALE_PATHS)) {
    const catalogPath = path.join(DIST_DIR, localeBase(locale).slice(1), "index.html");
    fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
    fs.writeFileSync(catalogPath, renderCatalog(locale, catalog));
  }
  fs.writeFileSync(path.join(DIST_DIR, "robots.txt"), buildRobots());
  fs.writeFileSync(path.join(DIST_DIR, "sitemap.xml"), buildSitemap(catalog));
  fs.writeFileSync(path.join(DIST_DIR, "llms.txt"), buildLlmsTxt(catalog));
  fs.writeFileSync(path.join(DIST_DIR, "404.html"), renderNotFound());
  verifySeoOutputs(catalog);

  let totalBytes = 0;
  let fileCount = 0;
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) {
        const stat = fs.statSync(full);
        if (stat.size > MAX_FILE_BYTES) {
          throw new Error(
            `dist file ${path.relative(DIST_DIR, full)} is ${(stat.size / 1024 / 1024).toFixed(1)}MB (>25MB per-file cap)`,
          );
        }
        fileCount += 1;
        totalBytes += stat.size;
      }
    }
  };
  walk(DIST_DIR);

  if (totalBytes > MAX_DIST_BYTES) {
    throw new Error(
      `dist is ${(totalBytes / 1024 / 1024 / 1024).toFixed(2)}GB (>1GB — GitHub Pages site limit)`,
    );
  }
  console.log(
    `build ok: ${videos.length} video(s), ${fileCount} files, ${(totalBytes / 1024 / 1024).toFixed(2)}MB in dist/; seo ok (${allPageEntries(catalog).length} pages)`,
  );
}

build();
