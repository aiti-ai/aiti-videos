#!/usr/bin/env node
/**
 * Tiny zero-dependency static server for the aiti-demos static export.
 *
 * Usage: node scripts/site-env.mjs [port]
 * Serves the external aiti-demos build output (default ~/workspace/aiti-demos/out,
 * override with AITI_DEMOS_OUT or AITI_DEMOS_DIR) on 127.0.0.1:<port>.
 * Declared in scene.json setup.launch so check/record start and stop it automatically.
 * The 209 MB demo export is intentionally not vendored into the video source bundle;
 * see shared/source/README.md for the external dependency contract.
 */
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { extname, join, resolve, sep } from "node:path";

const args = process.argv.slice(2);
const port = Number(args[0] || process.env.PORT || 30247);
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

const root = candidateRoots().find((dir) => existsSync(resolve(dir, "index.html")));
if (!root) {
  console.error(
    "[e04-site] cannot find aiti-demos static export: build aiti-demos (npm run build) or set AITI_DEMOS_OUT to its out/ directory",
  );
  process.exit(2);
}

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
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith("/")) rel += "index.html";
    rel = rel.replace(/^\/+/, "");
    const abs = resolve(root, rel);
    if (!(abs === root || abs.startsWith(root + sep))) {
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
server.listen(port, "127.0.0.1", () => console.log(`[e04-site] http://127.0.0.1:${port}/ -> ${root}`));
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
