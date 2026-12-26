// Wait for the bridge web-admin reply through the management API, then open
// the created session in the workbench so the real reply bubble is visible.
const API_BASE = process.env.AITI_IM_API_BASE || "http://127.0.0.1:30141";
const PROJECT = process.env.AITI_IM_PROJECT || "aiti-ai";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function run(ctx) {
  const page = ctx.page;
  const panel = page.locator('[data-ext-float-key="aiti-channels:panel"]').first();
  const deadline = Date.now() + 90000;
  let replied = false;
  let sessionSummary = "";
  while (Date.now() < deadline) {
    try {
      const res = await fetch(
        `${API_BASE}/api/extensions/aiti-channels/mgmt/projects/${encodeURIComponent(PROJECT)}/sessions?instance=default`,
      );
      const body = await res.json();
      const detail = body && body.data ? body.data : body;
      const sessions = Array.isArray(detail?.sessions) ? detail.sessions : [];
      const hit = sessions.find(
        (s) =>
          s &&
          s.last_message &&
          s.last_message.role === "assistant" &&
          String(s.last_message.content || "").includes("收到") &&
          Number(s.history_count || 0) >= 2,
      );
      if (hit) {
        replied = true;
        sessionSummary = `${hit.platform || "im"} ${hit.history_count || 0} msgs`;
        break;
      }
    } catch {
      /* instance restarting or bridge still connecting */
    }
    await sleep(1000);
  }
  if (!replied) throw new Error("bridge session did not receive an assistant reply within 90s");
  ctx.log(`bridge reply ready: ${sessionSummary}`);

  await panel.locator('button:text-is("刷新")').first().click({ timeout: 15000 });
  const row = panel.locator("div").filter({ hasText: /^default/ }).last();
  await row.waitFor({ state: "visible", timeout: 15000 });
  await row.click({ timeout: 15000 });
  await panel.locator(':text-is("收到")').first().waitFor({ state: "visible", timeout: 15000 });
  const text = await panel.innerText();
  if (!text.includes("你好，请只回复两个字：收到") || !text.includes("收到")) {
    throw new Error("workbench did not show the full user/assistant exchange");
  }
  return { ok: true, sessionSummary };
}
