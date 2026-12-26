#!/usr/bin/env node
/**
 * Tiny zero-dependency static file server for local capture / replay.
 *
 * Usage: node site/serve.mjs <port>
 * Serves <cwd>/site when it holds index.html (the locale's capture target, even when
 * this script is shared from ../shared/site/), else the directory containing this
 * script (site/), on 127.0.0.1:<port>. Declared in scene.json under setup.launch so
 * check/record start it automatically.
 */
import { createServer } from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const port = Number(args[0] || process.env.PORT || 38876);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("usage: node site/serve.mjs <port>");
  process.exit(2);
}
const scriptDir = resolve(fileURLToPath(new URL(".", import.meta.url)));
const cwdSite = resolve(process.cwd(), "site");
const root = existsSync(resolve(cwdSite, "index.html")) ? cwdSite : scriptDir;
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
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
      .on("error", () => { try { res.destroy(); } catch { /* ignore */ } })
      .pipe(res);
  } catch {
    try { res.writeHead(500); res.end("error"); } catch { /* ignore */ }
  }
});
server.listen(port, "127.0.0.1", () => console.log(`[serve] http://127.0.0.1:${port}/ -> ${root}`));
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => { try { server.close(); } catch { /* ignore */ } process.exit(0); });
}
