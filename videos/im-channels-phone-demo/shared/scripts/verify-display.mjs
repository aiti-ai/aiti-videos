// Verify the output-format save was hot-applied: config reports compact and
// the managed instance kept the exact same pid (no restart).
const API_BASE = process.env.AITI_IM_API_BASE || "http://127.0.0.1:30141";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function run(ctx) {
  const beforePid = String(ctx.getVar("instancePid") || "");
  const page = ctx.page;
  await page
    .locator('[data-ext-float-key="service-tunnels:mobile"] button:has-text("IM 输出格式 · compact")')
    .first()
    .waitFor({ state: "visible", timeout: 15000 });

  const deadline = Date.now() + 15000;
  let last = {};
  while (Date.now() < deadline) {
    try {
      const [cfgRes, stRes] = await Promise.all([
        fetch(`${API_BASE}/api/extensions/aiti-channels/config-read?instance=default`),
        fetch(`${API_BASE}/api/extensions/aiti-channels/status?instance=default`),
      ]);
      const cfg = await cfgRes.json();
      const st = await stRes.json();
      last = { mode: cfg?.display?.mode, pid: st?.pid ? String(st.pid) : "" };
      if (last.mode === "compact" && (!beforePid || last.pid === beforePid)) {
        ctx.log(`display=compact pid=${last.pid} unchanged`);
        return { ok: true, mode: last.mode, pid: last.pid };
      }
    } catch (e) {
      last = { error: String(e?.message || e).slice(0, 120) };
    }
    await sleep(500);
  }
  throw new Error(`display hot-apply check failed: ${JSON.stringify({ beforePid, ...last })}`);
}
