/**
 * Fill the composer prompt in one step (keeps recording length deterministic;
 * press Enter is a separate scene step with narration).
 */
export async function fillPrompt(ctx) {
  const text = String(ctx.args?.text || "");
  if (!text) throw new Error("fillPrompt: args.text required");
  const ta = ctx.page.locator("textarea.chat-input-textarea");
  await ta.click();
  await ta.fill(text);
  // Wait until the host send control is enabled (React state consumed the value).
  await ctx.page.waitForFunction(() => {
    const btn = [...document.querySelectorAll("button")].find((b) => {
      const s = (b.getAttribute("aria-label") || "") + " " + (b.innerText || "");
      return /^(Send|发送)/.test(s.trim()) || /Send|发送/.test(b.getAttribute("aria-label") || "");
    });
    return !!btn && !btn.disabled;
  }, { timeout: 5000 }).catch(() => {});
  return true;
}
