// Wait for the clean demo workspace session and capture the managed
// cc-connect pid so later steps can prove hot-apply keeps the same process.
const API_BASE = process.env.AITI_IM_API_BASE || "http://127.0.0.1:30141";
const DEMO_SESSION_MARKER = process.env.AITI_IM_SESSION_MARKER || "这是一个仅用于演示的干净工作区";

export async function run(ctx) {
  const page = ctx.page;
  await page
    .locator('button[title*="手机访问"], button[title*="Phone access"]')
    .first()
    .waitFor({ state: "visible", timeout: 45000 });
  await page
    .getByText(DEMO_SESSION_MARKER, { exact: false })
    .first()
    .waitFor({ state: "visible", timeout: 45000 });

  const skip = page.getByRole("button", { name: /^(Not now|暂不|稍后)$/ }).first();
  if (await skip.isVisible().catch(() => false)) {
    await skip.click();
  }

  // Recording-only visual privacy layer: opaque dark blocks cover credential
  // inputs, channel option text, QR images and raw config/log panes. The scene
  // redaction rules add blur on top; values are never shown or logged.
  await page.evaluate(() => {
    if (!document.getElementById("__im_privacy_style")) {
      const st = document.createElement("style");
      st.id = "__im_privacy_style";
      st.textContent = `
nextjs-portal { display: none !important; }
button[title*="Fatal"] { display: none !important; }
input[placeholder*="/home/"]::placeholder, textarea[placeholder*="/home/"]::placeholder { color: transparent !important; }
[data-cred-key] { background:#111827 !important; color:transparent !important; caret-color:transparent !important; filter:blur(22px) !important; }
[data-ext-float-key="service-tunnels:mobile"] .mono { background:#111827 !important; color:transparent !important; border-radius:6px; filter:blur(16px) !important; }
[data-ext-float-key="service-tunnels:mobile"] img { filter:blur(26px) grayscale(1) brightness(.25) !important; }
[data-ext-float-key="aiti-channels:panel"] textarea,
[data-ext-float-key="aiti-channels:panel"] pre { background:#111827 !important; color:transparent !important; filter:blur(22px) !important; }
[data-ext-float-key="aiti-channels:panel"] input[type="password"] { background:#111827 !important; color:transparent !important; filter:blur(22px) !important; }
`;
      document.head.appendChild(st);
    }
    // Hide the dev crash-drill test button from recorded chrome.
    for (const b of document.querySelectorAll("button")) {
      if (String(b.innerText || "").trim() === "Fatal") b.style.display = "none";
    }
  });

  try {
    const res = await fetch(`${API_BASE}/api/extensions/aiti-channels/status?instance=default`);
    const body = await res.json();
    if (body && body.running && body.pid) {
      ctx.setVar("instancePid", String(body.pid));
      ctx.log(`demo instance ready pid=${body.pid}`);
    }
  } catch (e) {
    ctx.log(`instance probe skipped: ${String(e?.message || e).slice(0, 120)}`);
  }
  return { ok: true };
}
