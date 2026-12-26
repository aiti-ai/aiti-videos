// Wait until cc-connect reports both WeChat and DingTalk channels connected
// after saving the DingTalk credentials, and record the new managed pid.
const API_BASE = process.env.AITI_IM_API_BASE || "http://127.0.0.1:30141";
const PROJECT = process.env.AITI_IM_PROJECT || "aiti-ai";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function run(ctx) {
  const page = ctx.page;
  const deadline = Date.now() + 90000;
  let lastPlatforms = [];
  let connected = [];
  while (Date.now() < deadline) {
    try {
      const res = await fetch(
        `${API_BASE}/api/extensions/aiti-channels/mgmt/projects/${encodeURIComponent(PROJECT)}?instance=default`,
      );
      const body = await res.json();
      const detail = body && body.data ? body.data : body;
      lastPlatforms = Array.isArray(detail?.platforms) ? detail.platforms : [];
      const set = new Set(lastPlatforms.filter((p) => p && p.connected && !p.degraded).map((p) => p.type));
      if (set.has("weixin") && set.has("dingtalk")) {
        connected = [...set].sort();
        break;
      }
    } catch (e) {
      lastPlatforms = [{ error: String(e?.message || e).slice(0, 120) }];
    }
    await sleep(1000);
  }
  if (!(connected.includes("weixin") && connected.includes("dingtalk"))) {
    const summary = lastPlatforms.map((p) => ({ type: p?.type, connected: !!p?.connected, degraded: !!p?.degraded })).slice(0, 8);
    throw new Error(`DingTalk channel did not come online: ${JSON.stringify(summary)}`);
  }

  // Wait for the form view to finish its restart + probe cycle.
  const saveBtn = page.locator('[data-ext-float-key="service-tunnels:mobile"] button:text-is("保存并绑定")').first();
  const uiDeadline = Date.now() + 20000;
  while (Date.now() < uiDeadline) {
    const visible = await saveBtn.isVisible().catch(() => false);
    const enabled = visible ? await saveBtn.isEnabled().catch(() => false) : false;
    if (enabled) break;
    await sleep(300);
  }
  const stRes = await fetch(`${API_BASE}/api/extensions/aiti-channels/status?instance=default`);
  const st = await stRes.json();
  if (st && st.pid) ctx.setVar("instancePid", String(st.pid));
  ctx.log(`channels online: ${connected.join(",")} pid=${st?.pid || "?"}`);
  return { ok: true, connected, pid: st?.pid || null };
}
