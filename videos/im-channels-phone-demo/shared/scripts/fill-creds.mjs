// Fill the DingTalk credential form from environment variables or a prepared
// JSON file. Values are never logged, never written to the scene, and the
// inputs stay visually masked while filled.
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

function loadSecrets() {
  const envId = process.env.AITI_IM_CLIENT_ID || process.env.IM_CLIENT_ID || "";
  const envSecret = process.env.AITI_IM_CLIENT_SECRET || process.env.IM_CLIENT_SECRET || "";
  if (envId && envSecret) return { clientId: envId, clientSecret: envSecret };

  const file = process.env.AITI_IM_SECRETS_FILE || join(homedir(), ".config", "aiti-videos", "im-channels-secrets.json");
  if (!existsSync(file)) {
    throw new Error(
      "missing DingTalk credentials: set AITI_IM_CLIENT_ID/AITI_IM_CLIENT_SECRET or provide AITI_IM_SECRETS_FILE " +
        "(default ~/.config/aiti-videos/im-channels-secrets.json)",
    );
  }
  let raw = {};
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    throw new Error(`invalid secrets JSON file: ${file}`);
  }
  const clientId = raw.clientId ?? raw.client_id ?? "";
  const clientSecret = raw.clientSecret ?? raw.client_secret ?? "";
  return { clientId: String(clientId), clientSecret: String(clientSecret) };
}

export async function run(ctx) {
  const page = ctx.page;
  const { clientId, clientSecret } = loadSecrets();
  if (!clientId || !clientSecret) throw new Error("DingTalk client_id / client_secret is empty");
  if (clientSecret.startsWith("rsec_")) throw new Error("placeholder credential is not allowed for recording");

  await page.evaluate(() => {
    if (!document.getElementById("__im_rec_cred_style")) {
      const st = document.createElement("style");
      st.id = "__im_rec_cred_style";
      st.textContent = "[data-cred-key]{filter:blur(18px) grayscale(1) brightness(.15) !important}";
      document.head.appendChild(st);
    }
  });

  const setValue = async (key, value) => {
    const el = page.locator(`[data-cred-key="${key}"]`).first();
    await el.waitFor({ state: "visible", timeout: 20000 });
    // Real focused keyboard input keeps React's controlled form state in sync.
    await el.click({ timeout: 15000 });
    await page.keyboard.press("Control+A");
    await page.keyboard.press("Backspace");
    await page.keyboard.type(value, { delay: 12 });
    const len = await el.evaluate((elm) => String(elm.value || "").length);
    if (!len) throw new Error(`fill verify failed for ${key}`);
    ctx.log(`filled ${key} len=${len}`);
  };

  await setValue("client_id", clientId);
  await setValue("client_secret", clientSecret);

  await ctx.sleep(200);
  const check = await page.evaluate(() => ({
    cid: document.querySelector('[data-cred-key="client_id"]')?.value?.length || 0,
    sec: document.querySelector('[data-cred-key="client_secret"]')?.value?.length || 0,
  }));
  if (!check.cid || !check.sec) throw new Error(`credential form not filled (${JSON.stringify(check)})`);
  return { ok: true, clientIdLen: check.cid, clientSecretLen: check.sec };
}
