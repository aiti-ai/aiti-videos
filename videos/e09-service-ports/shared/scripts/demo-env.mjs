#!/usr/bin/env node
/**
 * E09 demo environment: starts the isolated Docker pi-web + gomoku workspace.
 * Usage: node scripts/demo-env.mjs <start|reset|stop>
 *
 * Secrets stay outside the repository:
 *   ~/.config/aiti-videos/e09-service-ports.json (0600) carries portalUser,
 *   portalPassword and an OpenRouter provider config (free model).
 */
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const CONTAINER = process.env.E09_CONTAINER || "piweb-e09-demo";
const HOST_PORT = Number(process.env.E09_HOST_PORT || 30241);
const DEMO_DIR = process.env.E09_DEMO_DIR || "/tmp/e09-demo";
const AITI_WT = process.env.E09_AITI_WORKTREE || join(homedir(), "workspace/aiti-ai-worktrees/e09-service-ports");
const ST_WT = process.env.E09_ST_LIB || join(homedir(), "workspace/service-tunnels-worktrees/ssh-bindhost");
const IMAGE = process.env.E09_IMAGE || "aiti/piweb-test:latest";
const GOMOKU_SRC = process.env.E09_GOMOKU_SRC || join(homedir(), "workspace/aiti-ai/examples/aiti-vue-demo");
const SECRETS = process.env.E09_SECRETS_FILE || join(homedir(), ".config/aiti-videos/e09-service-ports.json");
const CTR_HOME = homedir();
const SSH_KEY = process.env.E09_SSH_KEY || join(homedir(), ".config/aiti-videos/e09-ssh-tunnel-id_ed25519");

const log = (...a) => console.error("[e09-demo]", ...a);
const sh = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: "utf8", ...opts });

function docker(args, opts) {
  const r = sh("docker", args, opts);
  if (r.status !== 0) throw new Error(`docker ${args[0]} failed: ${(r.stderr || r.stdout || "").trim().slice(0, 400)}`);
  return (r.stdout || "").trim();
}

function readSecrets() {
  if (!existsSync(SECRETS)) throw new Error(`missing secrets file: ${SECRETS}`);
  return JSON.parse(readFileSync(SECRETS, "utf8"));
}

function writeViteConfig(file) {
  const src = readFileSync(file, "utf8");
  // Idempotent: setup.launch runs `start` against an existing demo tree too.
  if (/port:\s*5288/.test(src) && /strictPort:\s*true/.test(src) && /allowedHosts:\s*true/.test(src) && /host:\s*"127\.0\.0\.1"/.test(src)) return;
  const replacement = `  server: {\n    port: 5288,\n    strictPort: true,\n    host: "127.0.0.1",\n    // Demo environment: reachable through tunnel hostnames (host.docker.internal /\n    // *.loca.lt) in addition to localhost.\n    allowedHosts: true,\n  },`;
  const next = src.replace(/  server:\s*\{[\s\S]*?\n  \},/, replacement);
  if (next === src) throw new Error(`unexpected vite config shape: ${file}`);
  writeFileSync(file, next, "utf8");
}

function prepareFiles({ wipe = false } = {}) {
  if (wipe && existsSync(DEMO_DIR)) rmSync(DEMO_DIR, { recursive: true, force: true });
  for (const sub of ["agent", "web-data", "jiti", "demo-root"]) mkdirSync(join(DEMO_DIR, sub), { recursive: true });
  const gomoku = join(DEMO_DIR, "demo-root", "gomoku-vue-demo");
  if (!existsSync(join(gomoku, "package.json"))) {
    cpSync(GOMOKU_SRC, gomoku, { recursive: true });
  }
  writeViteConfig(join(gomoku, "vite.config.js"));

  const sec = readSecrets();
  const or = sec.openrouter || {};
  if (!or.apiKey || !or.model) throw new Error("secrets file missing openrouter.apiKey/model");
  const models = {
    providers: {
      openrouter: {
        baseUrl: or.baseUrl || "https://openrouter.ai/api/v1",
        api: or.api || "openai-completions",
        apiKey: or.apiKey,
        models: [or.model],
      },
    },
  };
  const modelsFile = join(DEMO_DIR, "agent", "models.json");
  writeFileSync(modelsFile, JSON.stringify(models, null, 2), "utf8");
  chmodSync(modelsFile, 0o600);
  writeFileSync(
    join(DEMO_DIR, "agent", "settings.json"),
    JSON.stringify({ packages: [], defaultProvider: "openrouter", defaultModel: "openrouter/free" }, null, 2),
    "utf8",
  );
}

function containerState() {
  const r = sh("docker", ["inspect", "-f", "{{.State.Running}}", CONTAINER]);
  return r.status === 0 ? r.stdout.trim() === "true" : null;
}

async function waitHttp(url, timeoutMs = 120000) {
  const deadline = Date.now() + timeoutMs;
  let last = "";
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
      if (res.ok) return;
      last = `HTTP ${res.status}`;
    } catch (e) {
      last = String(e?.message || e);
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`timeout waiting ${url}: ${last}`);
}

async function startContainer() {
  const running = containerState();
  if (running === true) {
    await waitHttp(`http://127.0.0.1:${HOST_PORT}/`);
    return "reused";
  }
  if (running === false) {
    docker(["start", CONTAINER]);
  } else {
    const args = [
      "run", "-d", "--name", CONTAINER, "--shm-size=1g",
      "--add-host", "host.docker.internal:host-gateway",
      "-p", `127.0.0.1:${HOST_PORT}:30141`,
      "-v", `${AITI_WT}:${CTR_HOME}/workspace/aiti-ai`,
      "-v", `${join(homedir(), "workspace/aiti-ai/node_modules")}:${CTR_HOME}/workspace/aiti-ai/node_modules:ro`,
      "-v", `${ST_WT}:${CTR_HOME}/workspace/service-tunnels-worktrees/ssh-bindhost:ro`,
      "-v", `${join(homedir(), "workspace/service-tunnels/node_modules")}:${CTR_HOME}/workspace/service-tunnels/node_modules:ro`,
      "-v", `${join(homedir(), ".pi/web/node_modules")}:${CTR_HOME}/.pi/web/node_modules:ro`,
      "-v", `${DEMO_DIR}:/demo`,
      "-e", "PI_CODING_AGENT_DIR=/demo/agent",
      "-e", "PI_WEB_DATA_DIR=/demo/web-data",
      "-e", "PI_WEB_JITI_CACHE_DIR=/demo/jiti",
      "-e", "AITI_DEMO_ROOT=/demo/demo-root",
      "-e", "PI_WEB_NO_OPEN=1",
      "-e", "PI_WEB_SKIP_VERSION_CHECK=1",
      "-e", "NPM_CONFIG_REGISTRY=https://registry.npmmirror.com",
      IMAGE, "run", "bash", "-lc",
      `sudo -n bash -lc 'command -v nginx >/dev/null || (apt-get update -qq && apt-get install -y -qq nginx) >/tmp/e09-apt.log 2>&1; ln -sf /usr/sbin/nginx /usr/local/bin/nginx; command -v lt >/dev/null || npm install -g localtunnel --registry https://registry.npmmirror.com --no-fund --no-audit >/tmp/e09-npm.log 2>&1'; cd ${CTR_HOME}/workspace/aiti-ai && exec npm run local -- --port 30141 --host 0.0.0.0 --no-install --skip-build --no-plugins`,
    ];
    docker(args);
  }
  await waitHttp(`http://127.0.0.1:${HOST_PORT}/`, 150000);
  return "started";
}

function installKeyAndUser(sec) {
  docker(["exec", "-u", "0", CONTAINER, "sh", "-c", "mkdir -p /home/node/.ssh && chmod 700 /home/node/.ssh && rm -f /home/node/.ssh/id_ed25519"]);
  docker(["cp", SSH_KEY, `${CONTAINER}:/home/node/.ssh/id_ed25519`]);
  docker(["exec", "-u", "0", CONTAINER, "sh", "-c", "chmod 600 /home/node/.ssh/id_ed25519 && chown -R 1000:1000 /home/node/.ssh"]);
  const payload = JSON.stringify({
    action: "user-add",
    name: sec.portalUser,
    password: sec.portalPassword,
    displayName: "Demo User",
    provider: "portal",
    site: "default",
  });
  const r = sh("curl", ["-sS", "-m", "15", "-X", "POST", `http://127.0.0.1:${HOST_PORT}/api/extensions/service-tunnels/status`, "-H", "Content-Type: application/json", "--data-binary", payload]);
  if (r.status !== 0) throw new Error(`user-add request failed: ${(r.stderr || "").slice(0, 200)}`);
  log("portal user ensured");
}

async function main() {
  const mode = process.argv[2] || "start";
  if (mode === "stop") {
    sh("docker", ["rm", "-f", CONTAINER]);
    log("stopped");
    return;
  }
  if (!existsSync(AITI_WT)) throw new Error(`missing aiti worktree: ${AITI_WT}`);
  if (!existsSync(ST_WT)) throw new Error(`missing service-tunnels worktree: ${ST_WT}`);
  if (mode === "reset") {
    const exists = sh("docker", ["inspect", "-f", "{{.Name}}", CONTAINER]).status === 0;
    if (exists) {
      sh("docker", ["stop", "-t", "3", CONTAINER]);
      prepareFiles({ wipe: true });
      docker(["start", CONTAINER]);
      await waitHttp(`http://127.0.0.1:${HOST_PORT}/`, 60000);
      sh("docker", ["exec", "-u", "0", CONTAINER, "sh", "-c", "rm -f /tmp/gomoku.log /tmp/dev.log"]);
      installKeyAndUser(readSecrets());
      log("reset complete (container layer reused)");
    } else {
      prepareFiles({ wipe: true });
      const state = await startContainer();
      installKeyAndUser(readSecrets());
      log(`reset complete (${state})`);
    }
    return;
  }
  if (mode === "start") {
    prepareFiles({ wipe: false });
    const state = await startContainer();
    installKeyAndUser(readSecrets());
    log(`ready (${state})`);
    return;
  }
  throw new Error(`unknown mode: ${mode}`);
}

main().catch((e) => { console.error("[e09-demo] ERROR:", e?.message || e); process.exit(1); });
