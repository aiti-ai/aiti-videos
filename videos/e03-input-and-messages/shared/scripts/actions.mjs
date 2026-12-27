/**
 * E03 deterministic UI helpers (trusted project scripts):
 * reload, clear composer, click last assistant paragraph / code line,
 * open the msg-smart action bar, click a msg-smart action, click a suggestion row.
 */
export async function reload(ctx) {
  await ctx.page.reload({ waitUntil: "domcontentloaded" });
  return true;
}

export async function clearComposer(ctx) {
  const ta = ctx.page.locator("textarea.chat-input-textarea").first();
  await ta.click();
  await ctx.page.keyboard.press("Control+A");
  await ctx.page.keyboard.press("Backspace");
  return true;
}

export async function clickLastParagraph(ctx) {
  const page = ctx.page;
  await page.evaluate(() => {
    const msgs = [...document.querySelectorAll('[data-chat-msg-role="assistant"]')];
    for (let mi = msgs.length - 1; mi >= 0; mi--) {
      const ps = [...msgs[mi].querySelectorAll("p")].filter(
        (p) => !p.closest("pre") && (p.innerText || "").trim().length > 4,
      );
      if (ps.length) {
        ps[ps.length - 1].scrollIntoView({ block: "center" });
        return true;
      }
    }
    return false;
  });
  await page.waitForTimeout(350);
  const box = await page.evaluate(() => {
    const msgs = [...document.querySelectorAll('[data-chat-msg-role="assistant"]')];
    for (let mi = msgs.length - 1; mi >= 0; mi--) {
      const ps = [...msgs[mi].querySelectorAll("p")].filter(
        (p) => !p.closest("pre") && (p.innerText || "").trim().length > 4,
      );
      if (ps.length) {
        const r = ps[ps.length - 1].getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      }
    }
    return null;
  });
  if (!box) throw new Error("clickLastParagraph: no assistant paragraph found");
  await page.mouse.click(box.x + Math.min(box.w / 2, 160), box.y + box.h / 2);
  return true;
}

export async function clickLastCodeLine(ctx) {
  const page = ctx.page;
  await page.evaluate(() => {
    const pres = [...document.querySelectorAll("pre")];
    if (pres.length) pres[pres.length - 1].scrollIntoView({ block: "center" });
  });
  await page.waitForTimeout(350);
  const box = await page.evaluate(() => {
    const pres = [...document.querySelectorAll("pre")];
    const pre = pres[pres.length - 1];
    if (!pre) return null;
    const r = pre.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  if (!box) throw new Error("clickLastCodeLine: no code block found");
  await page.mouse.click(box.x + Math.min(140, Math.max(40, box.w - 40)), box.y + 16);
  return true;
}

export async function openCodeMore(ctx) {
  const btn = ctx.page
    .locator('[role="button"], button')
    .filter({ hasText: /再点更多|click again for more/i })
    .first();
  await btn.waitFor({ state: "visible", timeout: 8000 });
  await btn.click();
  return true;
}

export async function clickMsgSmartKey(ctx) {
  const key = String(ctx.args?.key || "Q");
  const loc = ctx.page.locator(`[data-msg-smart-key="${key}"]:visible`).first();
  await loc.waitFor({ state: "visible", timeout: 8000 });
  await loc.click();
  return true;
}

export async function clickSuggestion(ctx) {
  const label = String(ctx.args?.label || "");
  if (!label) throw new Error("clickSuggestion: args.label required");
  const loc = ctx.page.locator("#aiti-suggest-popup").getByText(label, { exact: true }).first();
  await loc.waitFor({ state: "visible", timeout: 8000 });
  await loc.click();
  return true;
}

export async function showCodeActions(ctx) {
  const page = ctx.page;
  for (let attempt = 0; attempt < 2; attempt++) {
    await clickLastCodeLine(ctx);
    await page.waitForTimeout(450);
    const more = page
      .locator('[role="button"], button')
      .filter({ hasText: /再点更多|click again for more/i })
      .first();
    if (await more.isVisible().catch(() => false)) {
      await more.click();
      return true;
    }
  }
  throw new Error("showCodeActions: code action bar did not open");
}
