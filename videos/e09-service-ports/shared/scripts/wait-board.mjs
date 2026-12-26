/**
 * After portal sign-in, wait for the gomoku board; reload once if the
 * localtunnel edge dropped a module request (net::ERR_NETWORK_CHANGED).
 */
export async function ensureBoard(ctx) {
  const page = ctx.page;
  await page.waitForURL((u) => !u.pathname.includes("/login"), { timeout: 20000 }).catch(() => {});
  await page.waitForLoadState("domcontentloaded", { timeout: 15000 }).catch(() => {});
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      await page.locator(".board").waitFor({ state: "visible", timeout: 10000 });
      return true;
    } catch (e) {
      if (typeof ctx.log === "function") ctx.log(`board not ready (attempt ${attempt + 1}), reloading`);
      await page.reload({ waitUntil: "domcontentloaded", timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(800);
    }
  }
  throw new Error("gomoku board did not render after sign-in");
}
