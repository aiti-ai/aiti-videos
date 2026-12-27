#!/usr/bin/env node
/**
 * E06 pocket cockpit server: serves the phone-frame wrapper at /phone.html and the
 * external aiti-demos static export for every other path (/ , /api/… , /_next/…),
 * so the 390×844 iframe is same-origin with its assets and mock API runtime.
 *
 * Usage: node scripts/site-env.mjs [port]
 * Wrapper HTML: <projectDir>/site/index.html (fallback: shared/site/index.html).
 * Demo export: AITI_DEMOS_OUT (path to out/) or AITI_DEMOS_DIR (repo root) or
 * ~/workspace/aiti-demos/out. The 209 MB export is not vendored in the source bundle.
 */
import { createServer } from "node:http";
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const port = Number(args[0] || process.env.PORT || 30249);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("usage: node scripts/site-env.mjs [port]");
  process.exit(2);
}

function candidateRoots() {
  const roots = [];
  if (process.env.AITI_DEMOS_OUT) roots.push(resolve(process.env.AITI_DEMOS_OUT));
  if (process.env.AITI_DEMOS_DIR) roots.push(resolve(process.env.AITI_DEMOS_DIR, "out"));
  roots.push(join(homedir(), "workspace", "aiti-demos", "out"));
  roots.push(join(homedir(), "aiti-demos", "out"));
  return roots;
}
const demoRoot = candidateRoots().find((dir) => existsSync(resolve(dir, "index.html")));
if (!demoRoot) {
  console.error(
    "[e06-site] cannot find aiti-demos static export: build aiti-demos (npm run build) or set AITI_DEMOS_OUT to its out/ directory",
  );
  process.exit(2);
}

const scriptDir = resolve(dirname(fileURLToPath(import.meta.url)));
const wrapperCandidates = [
  resolve(process.cwd(), "site", "index.html"),
  resolve(scriptDir, "..", "site", "index.html"),
  resolve(scriptDir, "..", "..", "shared", "site", "index.html"),
];
const wrapperFile = wrapperCandidates.find((file) => existsSync(file));
if (!wrapperFile) {
  console.error("[e06-site] wrapper page not found (expected <projectDir>/site/index.html)");
  process.exit(2);
}
const wrapperHtml = readFileSync(wrapperFile, "utf8");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
};

const server = createServer((req, res) => {
  try {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { allow: "GET, HEAD" });
      res.end("method not allowed");
      return;
    }
    const url = new URL(req.url || "/", "http://127.0.0.1");
    if (url.pathname === "/phone.html") {
      res.writeHead(200, {
        "content-type": "text/html; charset=utf-8",
        "content-length": Buffer.byteLength(wrapperHtml),
        "cache-control": "no-store",
      });
      if (req.method === "HEAD") res.end();
      else res.end(wrapperHtml);
      return;
    }
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith("/")) rel += "index.html";
    rel = rel.replace(/^\/+/, "");
    const abs = resolve(demoRoot, rel);
    if (!(abs === demoRoot || abs.startsWith(demoRoot + sep))) {
      res.writeHead(403);
      res.end("forbidden");
      return;
    }
    if (!existsSync(abs)) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    const st = statSync(abs);
    if (!st.isFile()) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    res.writeHead(200, {
      "content-type": MIME[extname(abs).toLowerCase()] || "application/octet-stream",
      "content-length": st.size,
      "cache-control": "no-store",
    });
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    createReadStream(abs)
      .on("error", () => {
        try {
          res.destroy();
        } catch {
          /* ignore */
        }
      })
      .pipe(res);
  } catch {
    try {
      res.writeHead(500);
      res.end("error");
    } catch {
      /* ignore */
    }
  }
});
server.listen(port, "127.0.0.1", () => console.log(`[e06-site] http://127.0.0.1:${port}/phone.html -> ${demoRoot}`));
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    try {
      server.close();
    } catch {
      /* ignore */
    }
    process.exit(0);
  });
}
