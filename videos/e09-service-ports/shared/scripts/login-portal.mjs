/**
 * Fill the service-tunnels portal login form from the external secrets file.
 * Values are never logged; the scene redacts the password input.
 */
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export async function signIn(ctx) {
  const file = process.env.E09_SECRETS_FILE || join(homedir(), ".config", "aiti-videos", "e09-service-ports.json");
  if (!existsSync(file)) throw new Error(`missing secrets file: ${file}`);
  const d = JSON.parse(readFileSync(file, "utf8"));
  const user = String(d.portalUser || "");
  const pass = String(d.portalPassword || "");
  if (!user || !pass) throw new Error("secrets file missing portalUser/portalPassword");
  const page = ctx.page;
  const userInput = page.locator('form#login input[name="username"]');
  await userInput.waitFor({ state: "visible", timeout: 15000 });
  await userInput.click();
  await userInput.pressSequentially(user, { delay: 45 });
  const pwInput = page.locator("form#login #pw");
  await pwInput.click();
  // Opaque visual cover over the credential field (scene redaction + live cover, belt and braces).
  await page.evaluate(() => {
    const el = document.querySelector("form#login #pw");
    if (!el || document.getElementById("__e09_cred_cover")) return false;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    const cov = document.createElement("div");
    cov.id = "__e09_cred_cover";
    cov.setAttribute("aria-hidden", "true");
    cov.style.cssText =
      `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;` +
      `background:#fff;border:1px solid ${cs.borderColor};border-radius:${cs.borderRadius};` +
      `z-index:2147483647;display:flex;align-items:center;padding:0 10px;box-sizing:border-box;` +
      `font:14px system-ui;color:#4b5563;letter-spacing:2px;pointer-events:none;`;
    cov.textContent = "••••••••••••••••";
    document.body.appendChild(cov);
    return true;
  });
  await pwInput.pressSequentially(pass, { delay: 38 });
  if (typeof ctx.log === "function") ctx.log(`typed portal credentials (user=${user.length}, password=${pass.length})`);
  return true;
}
