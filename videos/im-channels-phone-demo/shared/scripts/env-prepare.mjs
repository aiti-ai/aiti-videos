#!/usr/bin/env node
// Scene setup.prepare script for live-environment videos.
//
// Runs as a one-shot `setup.launch` entry (`wait: true`):
//   --phase pre   reset isolated host dirs + write clean agent/config before containers start
//   --phase post  after the pi-web container is ready: release demos / install cc-connect and wait online
//
// Credentials stay outside the repository; models are read from
// ~/.pi/agent/models.json (AITI_MODELS_FILE override) and copied mode 0600.
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prepareAgent } from "./prepare-agent.mjs";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const HOME = homedir();
const MODELS_FILE = process.env.AITI_MODELS_FILE || path.join(HOME, ".pi", "agent", "models.json");
const NPM_REGISTRY = process.env.NPM_REGISTRY || "https://registry.npmjs.org";
const SESSION_ID = "01a2af66-7807-7584-809a-a566cf047c56";

const PROVIDER = process.env.AITI_PROVIDER;
const MODEL = process.env.AITI_MODEL;
const THINKING = process.env.AITI_THINKING_LEVEL;

const PROFILES = {
  e00: { slug: "e00-overview", provider: PROVIDER || "opencode-go", model: MODEL || "deepseek-v4.1-flash", thinking: THINKING || "max", allProviders: true, packages: [] },
  e02: { slug: "e02-gomoku", provider: PROVIDER || "zai-coding-cn", model: MODEL || "glm-5.3-flash", thinking: THINKING || "low", allProviders: false, packages: [] },
  e07: {
    slug: "e07-pi-web-bridge", provider: PROVIDER || "opencode-go", model: MODEL || "deepseek-v4.1-flash", thinking: THINKING || "max",
    allProviders: false, packages: ["/opt/aiti/pi-plugins/pi-web-bridge"],
  },
  im: { slug: "im-channels-phone-demo", provider: PROVIDER || "zai-coding-cn", model: MODEL || "glm-5.3-flash", thinking: THINKING || "low", allProviders: false, packages: [] },
};

const DISABLED_EXTENSIONS = [
  "aiti-ai-input", "demo", "demo-lazy", "aiti-prompts", "aiti-queue-keeper", "aiti-ai-speek",
  "aiti-git-trace", "aiti-ctx-meter", "aiti-sysmon", "aiti-proc-tree", "aiti-crash-fatal",
];

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--profile") out.profile = argv[++i] || "";
    else if (argv[i] === "--phase") out.phase = argv[++i] || "";
    else if (argv[i].startsWith("--profile=")) out.profile = argv[i].slice("--profile=".length);
    else if (argv[i].startsWith("--phase=")) out.phase = argv[i].slice("--phase=".length);
  }
  return out;
}

const parsed = parseArgs(process.argv.slice(2));
const profileName = parsed.profile || "e00";
const phase = parsed.phase || "pre";
const cfg = PROFILES[profileName];
if (!cfg) {
  console.error(`[env-prepare] unknown profile: ${profileName}`);
  process.exit(2);
}
if (!["pre", "post"].includes(phase)) {
  console.error(`[env-prepare] unknown phase: ${phase}`);
  process.exit(2);
}
const ROOT = path.join(HOME, ".cache", "aiti-videos", cfg.slug);

function log(...parts) {
  console.log("[env-prepare]", ...parts);
}

function run(cmd, args, { cwd, env, timeout = 100000, allowFail = false } = {}) {
  const res = spawnSync(cmd, args, {
    cwd,
    env: { ...process.env, ...(env || {}) },
    encoding: "utf8",
    timeout,
  });
  if (res.error) {
    if (allowFail) return res;
    throw new Error(`${cmd} failed to start: ${res.error.message}`);
  }
  if (res.status !== 0 && !allowFail) {
    const detail = (res.stderr || res.stdout || "").trim().split(/\r?\n/).slice(-6).join(" | ");
    throw new Error(`${cmd} ${args.slice(0, 2).join(" ")} exited ${res.status}: ${detail.slice(0, 600)}`);
  }
  return res;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitUntil(fn, timeoutMs, label) {
  const deadline = Date.now() + timeoutMs;
  let last = "";
  while (Date.now() < deadline) {
    try {
      if (await fn()) return;
    } catch (err) {
      last = String(err?.message || err);
    }
    await sleep(700);
  }
  throw new Error(`timeout waiting for ${label}${last ? `: ${last}` : ""}`);
}

function resetDir(dir) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
}

function writeJson(file, value) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value, null, 2) + "\n");
}

function writeAgent(agent) {
  prepareAgent({
    modelsFile: MODELS_FILE,
    outDir: agent,
    provider: cfg.provider,
    model: cfg.model,
    thinking: cfg.thinking,
    allProviders: cfg.allProviders,
    packages: cfg.packages,
  });
}

function preE00() {
  const agent = path.join(ROOT, "agent");
  const data = path.join(ROOT, "data");
  const workspace = path.join(ROOT, "workspace");
  resetDir(agent);
  resetDir(data);
  resetDir(workspace);
  writeAgent(agent);
  writeFileSync(path.join(workspace, "README.md"), "# Demo workspace\n\nClean workspace used only for the recording.\n");
  log("e00 prepared");
}

function preE02() {
  const agent = path.join(ROOT, "agent");
  const data = path.join(ROOT, "data");
  const demoRoot = path.join(ROOT, "demo-root");
  const template = path.join(ROOT, "template-demo-root");
  resetDir(agent);
  resetDir(data);
  writeAgent(agent);
  writeJson(path.join(data, "disabled-extensions.json"), DISABLED_EXTENSIONS);
  writeJson(path.join(data, "frame-ancestors.json"), { sources: ["http://127.0.0.1:5173"] });
  if (existsSync(template)) {
    rmSync(demoRoot, { recursive: true, force: true });
    cpSync(template, demoRoot, { recursive: true });
  } else {
    resetDir(demoRoot);
  }
  log("e02 prepared");
}

async function postE02() {
  const template = path.join(ROOT, "template-demo-root");
  if (existsSync(template)) {
    log("e02 built-in demos already cached");
    return;
  }
  const base = "http://127.0.0.1:30141";
  const releaseUrl = `${base}/api/extensions/aiti-quickstart/demo/release`;
  await waitUntil(async () => {
    const res = await fetch(releaseUrl.replace("/release", "/status"), { signal: AbortSignal.timeout(5000) });
    return res.status === 200;
  }, 30000, "quickstart demo API");
  const res = await fetch(releaseUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
    signal: AbortSignal.timeout(90000),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body || body.ok !== true) {
    throw new Error(`built-in demo release failed: HTTP ${res.status} ${JSON.stringify(body).slice(0, 300)}`);
  }
  log("installing demo dependencies inside the container ...");
  run("docker", [
    "exec", "-u", "aiti",
    "-e", `NPM_REGISTRY=${NPM_REGISTRY}`,
    "aiti-vs-e02-piweb",
    "bash", "-lc",
    "set -e; for d in /workspace/demo-root/*/; do if [ -f \"$d/package.json\" ]; then (cd \"$d\" && npm install --no-audit --no-fund --registry \"$NPM_REGISTRY\"); fi; done",
  ], { timeout: 110000 });
  rmSync(template, { recursive: true, force: true });
  cpSync(path.join(ROOT, "demo-root"), template, { recursive: true });
  log("e02 demos released and cached");
}

function seedPiTools(agent) {
  const binDir = path.join(agent, "bin");
  mkdirSync(binDir, { recursive: true });
  const sources = [path.join(ROOT, "agent-bin-cache"), path.join(HOME, ".pi", "agent", "bin")];
  for (const name of ["fd", "rg"]) {
    const target = path.join(binDir, name);
    if (existsSync(target)) continue;
    for (const srcDir of sources) {
      const candidate = path.join(srcDir, name);
      if (existsSync(candidate)) {
        cpSync(candidate, target);
        chmodSync(target, 0o755);
        break;
      }
    }
  }
}

function ensureTermDeps() {
  const termDeps = path.join(ROOT, "term-deps");
  const hasWs = existsSync(path.join(termDeps, "node_modules", "ws", "package.json"));
  const hasXterm = existsSync(path.join(termDeps, "node_modules", "@xterm", "xterm", "package.json"));
  if (hasWs && hasXterm) return;
  resetDir(termDeps);
  writeJson(path.join(termDeps, "package.json"), {
    name: "e07-term-deps", private: true, dependencies: { "@xterm/xterm": "5.5.0", ws: "8.18.0" },
  });
  log("installing terminal dependencies (ws + @xterm/xterm) ...");
  run("npm", ["install", "--no-audit", "--no-fund", "--registry", NPM_REGISTRY], { cwd: termDeps, timeout: 90000 });
}

function preE07() {
  const agent = path.join(ROOT, "agent");
  const webData = path.join(ROOT, "web-data");
  const workspace = path.join(ROOT, "workspace");
  const bin = path.join(ROOT, "bin");
  const cacheBin = path.join(ROOT, "agent-bin-cache");
  if (existsSync(path.join(agent, "bin"))) {
    rmSync(cacheBin, { recursive: true, force: true });
    cpSync(path.join(agent, "bin"), cacheBin, { recursive: true });
  }
  resetDir(agent);
  resetDir(webData);
  resetDir(workspace);
  resetDir(bin);
  writeAgent(agent);
  writeFileSync(path.join(workspace, "README.md"), "# Demo workspace\n\nClean workspace used only for the recording.\n");
  ensureTermDeps();
  cpSync(path.join(SCRIPT_DIR, "terminal-server.mjs"), path.join(bin, "terminal-server.mjs"));
  seedPiTools(agent);
  log("e07 prepared");
}

function getDingTalkSecrets() {
  const envId = process.env.AITI_IM_CLIENT_ID || process.env.IM_CLIENT_ID || "";
  const envSecret = process.env.AITI_IM_CLIENT_SECRET || process.env.IM_CLIENT_SECRET || "";
  if (envId && envSecret) return true;
  const file = process.env.AITI_IM_SECRETS_FILE || path.join(HOME, ".config", "aiti-videos", "im-channels-secrets.json");
  if (!existsSync(file)) {
    throw new Error(`missing DingTalk credentials: set AITI_IM_CLIENT_ID/AITI_IM_CLIENT_SECRET or provide ${file}`);
  }
  let data;
  try { data = JSON.parse(readFileSync(file, "utf8")); } catch { throw new Error(`invalid JSON in DingTalk credentials file: ${file}`); }
  if (!String(data.clientId || data.client_id || "") || !String(data.clientSecret || data.client_secret || "")) {
    throw new Error(`DingTalk credentials file needs clientId and clientSecret: ${file}`);
  }
  return true;
}

function writeImTemplate(file) {
  const templateSource = process.env.AITI_IM_TEMPLATE || path.join(HOME, ".config", "aiti-videos", "im-channels-template.toml");
  if (existsSync(templateSource)) {
    const content = readFileSync(templateSource, "utf8");
    if (!/type\s*=\s*"weixin"/.test(content)) throw new Error(`template does not contain a weixin platform: ${templateSource}`);
    writeFileSync(file, content, { mode: 0o600 });
    chmodSync(file, 0o600);
    return;
  }
  const tokenFile = process.env.AITI_IM_WECHAT_TOKEN_FILE || path.join(HOME, ".config", "aiti-videos", "im-wechat.token");
  let token = process.env.AITI_IM_WECHAT_TOKEN || "";
  if (!token && existsSync(tokenFile)) token = readFileSync(tokenFile, "utf8").replace(/[\r\n]/g, "");
  if (!token) {
    throw new Error("missing WeChat bot token: set AITI_IM_WECHAT_TOKEN, create ~/.config/aiti-videos/im-wechat.token, or provide ~/.config/aiti-videos/im-channels-template.toml");
  }
  const escape = (s) => String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const mgmtToken = randomBytes(16).toString("hex");
  const bridgeToken = randomBytes(16).toString("hex");
  const lines = [
    'data_dir = "/workspace/im-demo/data"', 'language = "zh"', "", "[display]", 'mode = "full"', "",
    "[[projects]]", '  name = "aiti-ai"', "  [projects.agent]", '    type = "piweb"', "    [projects.agent.options]",
    '      work_dir = "/workspace/im-demo/project"',
    '      socket = "/workspace/im-demo/web-data/aiti-channels/cache/acp/default.sock"',
    '      display_name = "AITI Agent"', "", "  [projects.display]", '  mode = "full"', "  tool_messages = false",
    "  thinking_messages = false", "", "  [[projects.platforms]]", '    type = "weixin"',
    "    [projects.platforms.options]", `      token = "${escape(token)}"`,
  ];
  if (process.env.AITI_IM_WECHAT_BASE_URL) lines.push(`      base_url = "${escape(process.env.AITI_IM_WECHAT_BASE_URL)}"`);
  lines.push(
    "", "[management]", "enabled = true", "port = 9820", `token = "${mgmtToken}"`,
    "", "[bridge]", "enabled = true", "port = 9810", `token = "${bridgeToken}"`, 'path = "/bridge/ws"', "",
  );
  writeFileSync(file, lines.join("\n"), { mode: 0o600 });
  chmodSync(file, 0o600);
}

function preIm() {
  const templateDir = path.join(ROOT, "template");
  const template = path.join(templateDir, "cc-connect.toml");
  const agent = path.join(ROOT, "agent");
  const webData = path.join(ROOT, "web-data");
  const data = path.join(ROOT, "data");
  const project = path.join(ROOT, "project");
  const managedBin = path.join(webData, "aiti-channels", "cache", "bin", "cc-connect");
  getDingTalkSecrets();
  mkdirSync(templateDir, { recursive: true });
  if (!existsSync(template)) writeImTemplate(template);
  const keptBin = existsSync(managedBin) ? readFileSync(managedBin) : null;
  resetDir(agent);
  resetDir(data);
  resetDir(project);
  resetDir(webData);
  writeAgent(agent);
  const sessionDir = path.join(agent, "sessions", "--workspace-im-demo-project--");
  mkdirSync(sessionDir, { recursive: true });
  cpSync(path.join(SCRIPT_DIR, "fixtures", "demo-session.jsonl"), path.join(sessionDir, `2026-12-26T04-23-05-658Z_${SESSION_ID}.jsonl`));
  writeFileSync(path.join(project, "README.md"), "# Demo workspace\n\nClean workspace used only for the recording.\n");
  cpSync(template, path.join(ROOT, "cc-connect.toml"));
  chmodSync(path.join(ROOT, "cc-connect.toml"), 0o600);
  writeJson(path.join(webData, "disabled-extensions.json"), DISABLED_EXTENSIONS);
  if (keptBin) {
    mkdirSync(path.dirname(managedBin), { recursive: true });
    writeFileSync(managedBin, keptBin);
    chmodSync(managedBin, 0o755);
  }
  writeJson(path.join(webData, "aiti-channels", "cache", "instances.json"), [{
    id: "default", name: "default",
    config: "/workspace/im-demo/cc-connect.toml",
    dataDir: "/workspace/im-demo/data",
    bin: "/workspace/im-demo/web-data/aiti-channels/cache/bin/cc-connect",
    lifecycle: { startWithPiWeb: true, onPiWebStop: "keep-running" },
  }]);
  log("im prepared");
}

async function postIm() {
  const base = "http://127.0.0.1:30141";
  const managedBin = path.join(ROOT, "web-data", "aiti-channels", "cache", "bin", "cc-connect");
  const channelStatus = () => fetch(`${base}/api/extensions/aiti-channels/status?instance=default`, { signal: AbortSignal.timeout(5000) });
  await waitUntil(async () => (await channelStatus()).status === 200, 60000, "aiti-channels extension API");
  if (!existsSync(managedBin)) {
    log("installing cc-connect into the isolated data dir ...");
    const res = await fetch(`${base}/api/extensions/aiti-channels/install`, {
      method: "POST", headers: { "content-type": "application/json" }, body: '{"systemBin":false}',
      signal: AbortSignal.timeout(100000),
    });
    const text = await res.text();
    if (!existsSync(managedBin)) throw new Error(`cc-connect install failed: HTTP ${res.status} ${text.slice(0, 300)}`);
  }
  await fetch(`${base}/api/extensions/aiti-channels/start?instance=default`, {
    method: "POST", headers: { "content-type": "application/json" }, body: "{}", signal: AbortSignal.timeout(30000),
  }).catch(() => null);
  await waitUntil(async () => {
    const res = await channelStatus();
    if (!res.ok) return false;
    const body = await res.json();
    return body && body.running === true;
  }, 60000, "managed cc-connect instance");
  await waitUntil(async () => {
    const res = await fetch(`${base}/api/extensions/aiti-channels/mgmt/projects/aiti-ai?instance=default`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return false;
    const body = await res.json();
    const detail = body && body.data ? body.data : body;
    const platforms = Array.isArray(detail?.platforms) ? detail.platforms : [];
    return platforms.some((p) => p && p.type === "weixin" && p.connected && !p.degraded);
  }, 60000, "WeChat channel online");
  log("WeChat channel online");
}

async function main() {
  log(`profile=${profileName} phase=${phase} root=${ROOT}`);
  if (profileName === "e00") {
    if (phase === "pre") preE00();
  } else if (profileName === "e02") {
    if (phase === "pre") preE02();
    else await postE02();
  } else if (profileName === "e07") {
    if (phase === "pre") preE07();
  } else if (profileName === "im") {
    if (phase === "pre") preIm();
    else await postIm();
  }
  log("done");
}

main().catch((err) => {
  console.error("[env-prepare] ERROR:", err?.message || err);
  process.exit(1);
});
