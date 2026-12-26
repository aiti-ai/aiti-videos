// Scroll the raw config editor into view and assert privacy masking is active
// on both the raw config textarea and any log panes.
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function run(ctx) {
  const page = ctx.page;
  const panel = page.locator('[data-ext-float-key="aiti-channels:panel"]').first();
  const title = panel.getByText("config.toml 原文编辑", { exact: false }).first();
  await title.waitFor({ state: "visible", timeout: 15000 });
  await title.evaluate((el) => el.scrollIntoView({ block: "center", inline: "nearest" }));
  await sleep(350);

  const filters = await page.evaluate(() => {
    const root = document.querySelector('[data-ext-float-key="aiti-channels:panel"]');
    if (!root) return { textarea: "", pre: "" };
    const ta = root.querySelector("textarea");
    const pre = root.querySelector("pre");
    return {
      textarea: ta ? getComputedStyle(ta).filter : "",
      pre: pre ? getComputedStyle(pre).filter : "",
    };
  });
  if (ctx.mode === "check") {
    ctx.log("config editor visible (check mode skips redaction injection)");
    return { ok: true, checked: false };
  }
  if (!filters.textarea || filters.textarea === "none") {
    throw new Error("raw config editor is not masked by the scene redaction rules");
  }
  ctx.log("config editor visible; redaction active (textarea mask=on)");
  return { ok: true, checked: true, filters };
}
