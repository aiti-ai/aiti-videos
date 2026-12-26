// Prepare a clean isolated pi agent directory for a recording run.
// Reads a prepared pi models file and copies only the provider configuration
// into the demo agent directory (mode 0600). Credentials are never printed.
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function prepareAgent({ modelsFile, outDir, provider, model, thinking = "", allProviders = false, packages = [] }) {
  if (!modelsFile || !outDir || !provider || !model) {
    throw new Error("prepareAgent: modelsFile, outDir, provider and model are required");
  }
  if (!existsSync(modelsFile)) {
    throw new Error(
      `models file not found: ${modelsFile} (prepare a pi models file, default ~/.pi/agent/models.json, or set AITI_MODELS_FILE)`,
    );
  }
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(modelsFile, "utf8"));
  } catch {
    throw new Error(`invalid JSON in models file: ${modelsFile}`);
  }
  const providers = parsed && typeof parsed.providers === "object" && parsed.providers ? parsed.providers : {};
  const names = Object.keys(providers);
  if (!names.length) throw new Error(`models file has no providers: ${modelsFile}`);
  if (!providers[provider]) {
    throw new Error(`provider "${provider}" not found in ${modelsFile}; available providers: ${names.join(", ")}`);
  }
  mkdirSync(outDir, { recursive: true });
  const selected = allProviders ? providers : { [provider]: providers[provider] };
  const modelsPath = join(outDir, "models.json");
  writeFileSync(modelsPath, JSON.stringify({ ...parsed, providers: selected }, null, 2) + "\n");
  chmodSync(modelsPath, 0o600);
  const settings = {
    defaultProvider: provider,
    defaultModel: model,
    packages: packages.filter(Boolean),
  };
  if (thinking) settings.defaultThinkingLevel = thinking;
  writeFileSync(join(outDir, "settings.json"), JSON.stringify(settings, null, 2) + "\n");
  return { providers: Object.keys(selected).length, packages: settings.packages.length };
}
