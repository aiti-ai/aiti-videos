/**
 * Fill the URL-expose dialog's SSH tunnel parameters in one deterministic step
 * (host, username, remote port; bind address stays at the schema default).
 */
export async function fill(ctx) {
  const root = ctx.page.locator('[data-ext-float="1"]');
  const host = root.locator('input[placeholder="目标服务器"], input[placeholder="target server"]').first();
  await host.waitFor({ state: "visible", timeout: 10000 });
  await host.fill("host.docker.internal");
  await root.locator('input[placeholder="wind"]').first().fill("user");
  const nums = root.locator('input[type="number"]');
  await nums.nth(2).fill("28080");
  return true;
}
