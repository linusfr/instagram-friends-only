import { expect, test } from '@playwright/test';
import { cosmetics, rules } from './brave.js';

// adblock-rs drops a rule it cannot parse without saying so, so each rule is
// loaded on its own and must produce something for instagram.com. It does pass
// on selectors the browser rejects, so Chromium has to accept them too.
for (const rule of rules()) {
  test(`Brave keeps: ${rule}`, async ({ page }) => {
    expect(rule, 'only cosmetic rules are testable here').toMatch(/#@?#/);
    expect(rule, 'scriptlets need resources adblock-rs does not ship').not.toContain('##+js(');
    const r = cosmetics(rule);
    const produced = r.hide_selectors.length + r.procedural_actions.length + r.exceptions.length;
    expect(produced, 'Brave dropped this rule').toBeGreaterThan(0);

    const selectors = [
      ...r.hide_selectors,
      ...r.procedural_actions.flatMap((a) =>
        JSON.parse(a).selector.filter((s) => s.type === 'css-selector').map((s) => s.arg),
      ),
    ];
    for (const selector of selectors) {
      const valid = await page.evaluate((s) => {
        try { document.querySelector(s); return true; } catch { return false; }
      }, selector);
      expect(valid, `Chromium rejects ${selector}`).toBe(true);
    }
  });
}
