/**
 * Click a result URL button that calls window.open(...). Waits for the popup
 * page event, retries once if a re-render swallowed the click, then switches
 * the recording to the popup page.
 */
export async function open(ctx) {
  const page = ctx.page;
  const selector = String(ctx.args?.selector || "");
  if (!selector) throw new Error("open-popup: args.selector required");
  for (let attempt = 0; attempt < 4; attempt++) {
    const popupP = ctx.context.waitForEvent("page", { timeout: 6000 }).catch(() => null);
    await page.locator(selector).first().click();
    const popup = await popupP;
    if (popup) {
      await popup.waitForLoadState("domcontentloaded", { timeout: 20000 }).catch(() => {});
      await ctx.switchPage("last");
      return true;
    }
    if (typeof ctx.log === "function") ctx.log(`popup did not open (attempt ${attempt + 1}), retrying`);
    await page.waitForTimeout(600);
  }
  throw new Error(`open-popup: popup did not open for ${selector}`);
}
