import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { LIST, PAGE, cosmetics } from './brave.js';
import { applyProcedural } from './procedural.js';

// Fixtures are anonymized snapshots of the real feed (see scripts/snapshot.js).
// Each post carries data-expect: ad, suggested or friend.
const FIXTURES = new URL('./fixtures/', import.meta.url);
const resources = cosmetics(readFileSync(LIST, 'utf8'));
const files = readdirSync(FIXTURES).filter((f) => f.endsWith('.html'));

const shown = (page, selector) =>
  page.locator(selector).evaluateAll((els) => els.map((el) => el.checkVisibility()));

test('fixtures exist', () => {
  expect(files, 'run scripts/snapshot.js and `just fixture <name>`').not.toHaveLength(0);
});

for (const file of files) {
  test.describe(file, () => {
    test.beforeEach(async ({ page }) => {
      const html = readFileSync(new URL(file, FIXTURES), 'utf8');
      await page.route('**/*', (route) =>
        route.request().url() === PAGE
          ? route.fulfill({ contentType: 'text/html', body: html })
          : route.abort(),
      );
      await page.goto(PAGE);
      await page.addStyleTag({
        content: resources.hide_selectors.map((s) => `${s} { display: none !important; }`).join('\n'),
      });
      await page.evaluate(applyProcedural, resources.procedural_actions);
    });

    test('fixture has every kind of post', async ({ page }) => {
      for (const kind of ['ad', 'suggested', 'friend']) {
        await expect(page.locator(`article[data-expect="${kind}"]`), kind).not.toHaveCount(0);
      }
    });

    test('ads and suggested posts are hidden', async ({ page }) => {
      expect(await shown(page, 'article:not([data-expect="friend"])')).not.toContain(true);
    });

    test('posts from friends stay', async ({ page }) => {
      expect(await shown(page, 'article[data-expect="friend"]')).not.toContain(false);
    });

    test('Reels and Explore are hidden', async ({ page }) => {
      expect(await shown(page, 'a[href="/reels/"], a[href="/explore/"]')).not.toContain(true);
    });

    test('"Also from Meta" goes, the rest of the More menu stays', async ({ page }) => {
      test.skip(!(await page.locator('[role="dialog"] a[href="https://www.threads.com/"]').count()), 'More menu not open in this fixture');
      expect(await shown(page, '[role="dialog"] a[href^="https://"]')).not.toContain(true);
      expect(await shown(page, '[role="dialog"] a[href="/accounts/edit/"]')).toEqual([true]);
    });

    test('"Use the app" bar is hidden', async ({ page }) => {
      const button = page.locator('button', { hasText: /^Use the app$/ });
      test.skip(!(await button.count()), 'no app banner in this fixture');
      expect(await button.evaluateAll((els) => els.map((el) => el.checkVisibility()))).not.toContain(true);
    });

    test('Home, Create and DMs stay', async ({ page }) => {
      for (const selector of [
        'a[href="/"]:has(svg[aria-label="Home"])',
        ':is(a, [role="link"], [role="button"]):has(svg[aria-label="Create"], svg[aria-label="New post"], svg[aria-label="Post"])',
        'a[href="/direct/inbox/"]',
      ]) {
        const visible = await shown(page, selector);
        expect(visible, selector).not.toHaveLength(0);
        expect(visible, selector).not.toContain(false);
      }
    });
  });
}
