#!/usr/bin/env node
/**
 * E03 demo environment: isolated pi-web Docker instance with a clean agent,
 * data dir and demo workspace (used by scene setup.launch wait:true pre-step).
 *
 * Usage: node scripts/env-prepare.mjs [--profile e03] [--phase pre|post]
 * Models come from ~/.pi/agent/models.json (AITI_MODELS_FILE override); only the
 * selected provider is copied into the isolated agent dir (mode 0600), never logged.
 */
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { prepareAgent } from "./agent-model.mjs";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const HOME = homedir();
const MODELS_FILE = process.env.AITI_MODELS_FILE || path.join(HOME, ".pi", "agent", "models.json");
const PROVIDER = process.env.AITI_PROVIDER || "opencode-go";
const MODEL = process.env.AITI_MODEL || "deepseek-v4.1-flash";
const THINKING = process.env.AITI_THINKING_LEVEL || "max";
const SLUG = "e03-input-and-messages";
const ROOT = path.join(HOME, ".cache", "aiti-videos", SLUG);

const DISABLED_EXTENSIONS = [
  "demo",
  "demo-lazy",
  "aiti-ai-speek",
  "aiti-git-trace",
  "aiti-ctx-meter",
  "aiti-sysmon",
  "aiti-proc-tree",
  "aiti-crash-fatal",
];

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--profile") out.profile = argv[++i] || "";
    else if (a.startsWith("--profile=")) out.profile = a.slice("--profile=".length);
    else if (a === "--phase") out.phase = argv[++i] || "";
    else if (a.startsWith("--phase=")) out.phase = a.slice("--phase=".length);
  }
  return out;
}

function resetDir(dir) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
}

function writeFile(rel, content) {
  const file = path.join(ROOT, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
}

function pre() {
  const agent = path.join(ROOT, "agent");
  const data = path.join(ROOT, "data");
  const workspace = path.join(ROOT, "workspace");
  resetDir(agent);
  resetDir(data);
  resetDir(workspace);
  prepareAgent({
    modelsFile: MODELS_FILE,
    outDir: agent,
    provider: PROVIDER,
    model: MODEL,
    thinking: THINKING,
    packages: [],
  });
  writeText(path.join(data, "disabled-extensions.json"), JSON.stringify(DISABLED_EXTENSIONS, null, 2) + "\n");
  // Clean demo workspace (also the source for @ file completion suggestions).
  writeRel(workspace, "README.md", "# Demo workspace\n\nClean workspace used only for the recording.\n");
  writeRel(workspace, "notes.md", "# Notes\n\n- draft persistence\n- queue follow-ups\n- message actions\n");
  writeRel(
    workspace,
    "docs/input-guide.md",
    "# Input guide\n\nType `/` for commands, `@` for files, or a plain sentence to get an inline suggestion.\n",
  );
  writeRel(
    workspace,
    "src/main.js",
    "import { formatTitle } from './lib/format.js';\n\nexport function main() {\n  return formatTitle('aiti input workflow');\n}\n",
  );
  writeRel(
    workspace,
    "src/lib/format.js",
    "export function formatTitle(text) {\n  return text.trim().replace(/\\b\\w/g, (c) => c.toUpperCase());\n}\n",
  );
  writeText(
    path.join(ROOT, "container-info.json"),
    JSON.stringify({ slug: SLUG, provider: PROVIDER, model: MODEL, workspace: "/tmp/e03-demo-workspace" }, null, 2) + "\n",
  );
  console.log(`[env-prepare] e03 prepared at ${ROOT} (provider=${PROVIDER} model=${MODEL})`);
}

function writeText(file, content) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
  try {
    chmodSync(file, 0o600);
  } catch {
    /* ignore */
  }
}

function writeRel(base, rel, content) {
  const file = path.join(base, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
}

async function post() {
  console.log("[env-prepare] e03 post: nothing to seed (all scenes are recorded live)");
}

const args = parseArgs(process.argv.slice(2));
const profile = args.profile || "e03";
const phase = args.phase || "pre";
if (profile !== "e03") {
  console.error(`[env-prepare] unknown profile: ${profile}`);
  process.exit(2);
}
if (!["pre", "post"].includes(phase)) {
  console.error(`[env-prepare] unknown phase: ${phase}`);
  process.exit(2);
}
try {
  if (phase === "pre") pre();
  else await post();
} catch (err) {
  console.error("[env-prepare] ERROR:", err?.message || err);
  process.exit(1);
}
