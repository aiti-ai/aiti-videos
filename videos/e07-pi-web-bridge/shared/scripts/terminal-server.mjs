/**
 * Minimal web terminal for the pi TUI demo:
 *   - serves an xterm.js page on :7681
 *   - bridges each WebSocket to a pty running `pi` (via util-linux `script`)
 *   - exposes POST /input for deterministic whole-line input injection
 *
 * Runs inside the recording container. xterm.js and ws are provided by the
 * mounted term-deps directory (installed by scripts/env-prepare.mjs).
 */
import http from "node:http";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const MODULES_DIR = process.env.E07_NODE_MODULES || "/term-deps/node_modules";
const require = createRequire(path.join(MODULES_DIR, "package.json"));
const { WebSocketServer } = require(path.join(MODULES_DIR, "ws"));

const XTERM = path.join(MODULES_DIR, "@xterm/xterm/lib/xterm.js");
const XTERM_CSS = path.join(MODULES_DIR, "@xterm/xterm/css/xterm.css");

const page = `<!doctype html>
<html><head><meta charset="utf-8"><title>pi TUI</title>
<link rel="stylesheet" href="/xterm.css">
<style>
  html, body { margin: 0; height: 100%; background: #101014; }
  #frame { height: 100%; padding: 10px; box-sizing: border-box; }
  #t { height: 100%; }
</style></head>
<body><div id="frame"><div id="t"></div></div>
<script src="/xterm.js"></script>
<script>
  const term = new Terminal({
    cursorBlink: true,
    fontSize: 15,
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    theme: { background: "#101014" },
  });
  term.open(document.getElementById("t"));
  // Keep the xterm grid identical to the pty size (stty in the spawn command),
  // otherwise the full-screen TUI scrolls out of the viewport.
  term.resize(120, 40);
  term.focus();
  const ws = new WebSocket("ws://" + location.host);
  ws.onmessage = (e) => term.write(e.data);
  ws.onclose = () => term.write("\\r\\n[disconnected]\\r\\n");
  term.onData((d) => { if (ws.readyState === 1) ws.send(d); });
  document.getElementById("t").addEventListener("click", () => term.focus());
</script></body></html>`;

let activeChild = null;

const server = http.createServer((req, res) => {
  if (req.method === "POST" && req.url === "/input") {
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", () => {
      try { activeChild?.stdin.write(body); res.end("ok"); }
      catch (e) { res.statusCode = 500; res.end(String(e)); }
    });
    return;
  }
  if (req.url === "/" || req.url === "/index.html") {
    res.setHeader("content-type", "text/html; charset=utf-8");
    res.end(page);
    return;
  }
  if (req.url === "/xterm.js") {
    res.setHeader("content-type", "text/javascript");
    res.end(readFileSync(XTERM));
    return;
  }
  if (req.url === "/xterm.css") {
    res.setHeader("content-type", "text/css");
    res.end(readFileSync(XTERM_CSS));
    return;
  }
  res.statusCode = 404;
  res.end("not found");
});

// pi-web-bridge treats any PI_WEB_* env as "inside a pi-web host" and skips
// registering. Keep the explicit bridge user-config names only.
const KEEP_PI_WEB = new Set([
  "PI_WEB_BRIDGE_AUTO", "PI_WEB_BRIDGE_BASE", "PI_WEB_BRIDGE_PORT", "PI_WEB_BRIDGE_LANG",
  "PI_WEB_IDLE_TIMEOUT_MS", "PI_WEB_BRIDGE_DEBUG", "PI_WEB_QUEUE_CAPTURE",
]);
const baseEnv = { ...process.env };
for (const key of Object.keys(baseEnv)) {
  if (key.startsWith("PI_WEB_") && !KEEP_PI_WEB.has(key)) delete baseEnv[key];
}

const AGENT_DIR = process.env.PI_CODING_AGENT_DIR || "/opt/aiti/agent";
const WORKSPACE_DIR = process.env.E07_WORKSPACE || "/workspace/e07-demo";
const SESSION_ID = process.env.PI_WEB_DEMO_SESSION_ID || "a487404b-2463-4579-99b4-65ecd4c57962";
const SESSION_PATH = process.env.PI_WEB_DEMO_SESSION_PATH || "";
mkdirSync(WORKSPACE_DIR, { recursive: true });

const wss = new WebSocketServer({ server });
wss.on("connection", (ws) => {
  const piArgs = SESSION_PATH ? ` --session "${SESSION_PATH}"` : SESSION_ID ? ` --session-id ${SESSION_ID}` : "";
  const child = spawn(
    "script",
    ["-qec", `stty cols 120 rows 40 2>/dev/null; exec pi${piArgs}`, "/dev/null"],
    {
      cwd: WORKSPACE_DIR,
      env: {
        ...baseEnv,
        TERM: "xterm-256color",
        PI_CODING_AGENT_DIR: AGENT_DIR,
        COLUMNS: "120",
        LINES: "40",
      },
    },
  );
  activeChild = child;
  child.stdout.on("data", (d) => { if (ws.readyState === 1) ws.send(d.toString("utf8")); });
  child.stderr.on("data", (d) => { if (ws.readyState === 1) ws.send(d.toString("utf8")); });
  ws.on("message", (m) => { try { child.stdin.write(m.toString()); } catch { /* exited */ } });
  ws.on("close", () => { try { child.kill("SIGTERM"); } catch { /* gone */ } });
  child.on("exit", () => { try { ws.close(); } catch { /* gone */ } });
});

server.listen(7681, "0.0.0.0", () => console.log("web terminal on :7681"));
