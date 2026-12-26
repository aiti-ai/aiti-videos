// Return from the WeChat detail view, then stop the detached `weixin setup`
// child so the following instance restart never collides with it.
import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stopSetupProcesses(ctx) {
  const config = process.env.AITI_IM_CC_CONFIG || "/workspace/im-demo/cc-connect.toml";
  const pattern = `cc-connect weixin setup --config ${escapeRegex(config)}`;
  let out = "";
  try {
    out = execFileSync("pgrep", ["-f", pattern], { encoding: "utf8" });
  } catch {
    return 0;
  }
  let stopped = 0;
  for (const line of out.split(/\r?\n/)) {
    const pid = Number.parseInt(line.trim(), 10);
    if (!Number.isInteger(pid) || pid <= 1) continue;
    try {
      process.kill(pid, "SIGTERM");
      stopped += 1;
    } catch {
      /* already gone */
    }
  }
  if (stopped) ctx.log(`stopped weixin setup child(ren): ${stopped}`);
  return stopped;
}

export async function run(ctx) {
  const page = ctx.page;
  const root = page.locator('[data-ext-float-key="service-tunnels:mobile"]').first();
  await root.locator('button:has-text("返回通道列表")').first().click({ timeout: 15000 });
  await root.locator('button:has-text("绑定通道")').first().waitFor({ state: "visible", timeout: 15000 });
  stopSetupProcesses(ctx);
  // Remove the generated QR file too: the dialog's background setup-status
  // poll keeps reading it, and a stale payload would overwrite the next
  // credential form's React state. With the file gone the poll is inert.
  const qrFile = process.env.AITI_IM_QR_FILE || "/workspace/im-demo/data/weixin-qr.png";
  try {
    if (existsSync(qrFile)) {
      rmSync(qrFile, { force: true });
      ctx.log("removed generated QR file");
    }
  } catch (e) {
    ctx.log(`QR file cleanup skipped: ${String(e?.message || e).slice(0, 100)}`);
  }
  return { ok: true };
}
