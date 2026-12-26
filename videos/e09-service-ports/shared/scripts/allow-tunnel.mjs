/**
 * Demo environment accommodation: localtunnel's third-party browser
 * interstitial ("Tunnel website ahead!") is bypassed for the recording
 * browser context with its documented bypass-tunnel-reminder header.
 */
export async function bypass(ctx) {
  await ctx.context.setExtraHTTPHeaders({ "bypass-tunnel-reminder": "true" });
  if (typeof ctx.log === "function") ctx.log("tunnel reminder header set on browser context");
  return true;
}
