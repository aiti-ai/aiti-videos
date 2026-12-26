// Video Studio projects must be self-contained, so recording or reproducing a locale needs
// the shared/ assets materialized inside the locale directory. These copies are a local work
// aid only: the archive keeps locale-neutral files in videos/<slug>/shared/.
//
// Usage:
//   node tools/hydrate-shared.mjs <slug> [--lang <locale>]   copy shared/ files into the locale dir(s)
//   node tools/hydrate-shared.mjs <slug> --clean             remove locale copies identical to shared/
//   node tools/hydrate-shared.mjs --all [--lang <locale>]    every registered video
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import {
  LOCALE_PATHS,
  ROOT,
  SHARED_DIR_NAME,
  VIDEOS_DIR,
  listDirectoryFiles,
  loadVideos,
} from "./lib.mjs";

function parseArgs(argv) {
  const args = { slug: null, lang: null, clean: false, all: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--all") args.all = true;
    else if (arg === "--clean") args.clean = true;
    else if (arg === "--lang") args.lang = argv[++i];
    else if (!args.slug) args.slug = arg;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (!args.all && !args.slug) throw new Error("Usage: node tools/hydrate-shared.mjs <slug|--all> [--lang <locale>] [--clean]");
  if (args.lang && !(args.lang in LOCALE_PATHS)) throw new Error(`Unsupported locale: ${args.lang}`);
  return args;
}

function sha256(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function hydrate(video, lang) {
  const sharedDir = path.join(video.dir, SHARED_DIR_NAME);
  const sharedFiles = listDirectoryFiles(sharedDir, { skipTopLevel: ["out"] });
  if (sharedFiles.length === 0) return { copied: 0, kept: 0 };
  const langDir = path.join(video.dir, lang);
  let copied = 0;
  let kept = 0;
  for (const file of sharedFiles) {
    const dest = path.join(langDir, file.path);
    if (fs.existsSync(dest)) {
      kept += 1;
      continue;
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(file.full, dest);
    copied += 1;
  }
  return { copied, kept };
}

function clean(video, lang) {
  const sharedDir = path.join(video.dir, SHARED_DIR_NAME);
  const sharedFiles = listDirectoryFiles(sharedDir, { skipTopLevel: ["out"] });
  const langDir = path.join(video.dir, lang);
  let removed = 0;
  for (const file of sharedFiles) {
    const dest = path.join(langDir, file.path);
    if (!fs.existsSync(dest) || !fs.statSync(dest).isFile()) continue;
    if (fs.statSync(dest).size !== file.bytes) continue;
    if (sha256(dest) !== sha256(file.full)) continue;
    fs.rmSync(dest);
    removed += 1;
    // Prune empty parent directories left behind inside the locale dir.
    let parent = path.dirname(dest);
    while (parent.startsWith(langDir + path.sep) && parent !== langDir) {
      if (fs.readdirSync(parent).length > 0) break;
      fs.rmdirSync(parent);
      parent = path.dirname(parent);
    }
  }
  return { removed };
}

const args = parseArgs(process.argv.slice(2));
const videos = loadVideos();
const selected = args.all ? videos : videos.filter((video) => path.basename(video.dir) === args.slug);
if (selected.length === 0) throw new Error(`Video not found under ${VIDEOS_DIR}: ${args.slug}`);

for (const video of selected) {
  const slug = path.basename(video.dir);
  const langs = args.lang ? [args.lang] : video.meta.languages.filter((lang) => lang in LOCALE_PATHS);
  for (const lang of langs) {
    if (args.clean) {
      const { removed } = clean(video, lang);
      console.log(`${slug}/${lang}: removed ${removed} locale cop${removed === 1 ? "y" : "ies"} identical to ${SHARED_DIR_NAME}/`);
    } else {
      const { copied, kept } = hydrate(video, lang);
      console.log(`${slug}/${lang}: copied ${copied} shared file(s), kept ${kept} existing`);
    }
  }
}

if (!args.clean) {
  console.log(
    `\nHydrated copies in ${path.relative(process.cwd(), VIDEOS_DIR)}/<slug>/<lang>/ are local work copies only — do not commit them.\nBefore archiving run: node tools/hydrate-shared.mjs <slug> --clean`,
  );
}
