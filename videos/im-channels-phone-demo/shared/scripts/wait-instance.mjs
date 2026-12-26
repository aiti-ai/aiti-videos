// Wait until the managed cc-connect instance restarted with a new pid and its
// management API answers again (no fixed sleep guesswork).
const API_BASE = process.env.AITI_IM_API_BASE || "http://127.0.0.1:30141";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function run(ctx) {
  const beforePid = String(ctx.getVar("instancePid") || "");
  const deadline = Date.now() + 45000;
  let last = {};
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${API_BASE}/api/extensions/aiti-channels/status?instance=default`);
      last = await res.json();
      const pid = last && last.pid ? String(last.pid) : "";
      const restarted = !beforePid || pid !== beforePid;
      if (last && last.running && last.port9820 && last.version && !last.mgmtError && restarted) {
        ctx.setVar("instancePid", pid);
        ctx.log(`instance restarted pid=${pid} version=${last.version}`);
        return { ok: true, pid, version: last.version };
      }
    } catch (e) {
      last = { error: String(e?.message || e).slice(0, 120) };
    }
    await sleep(700);
  }
  throw new Error(
    `instance did not restart cleanly: ${JSON.stringify({ beforePid, pid: last.pid, running: last.running, mgmt: last.mgmtError, version: last.version })}`,
  );
}
