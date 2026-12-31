import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const SCRIPT = readFileSync(new URL('../instagram-following.user.js', import.meta.url), 'utf8');
const FIXTURE = readFileSync(new URL('./fixtures/desktop.html', import.meta.url), 'utf8');
const BASE = 'https://www.instagram.com';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(SCRIPT);
  await page.route('**/*', (route) =>
    new URL(route.request().url()).origin === BASE
      ? route.fulfill({ contentType: 'text/html', body: FIXTURE })
      : route.abort(),
  );
});

test('instagram.com opens Following', async ({ page }) => {
  await page.goto(`${BASE}/`);
  await expect(page).toHaveURL(`${BASE}/?variant=following`);
});

test('the feed picker stays reachable', async ({ page }) => {
  for (const url of [`${BASE}/?variant=home`, `${BASE}/?variant=favorites`]) {
    await page.goto(url);
    await expect(page).toHaveURL(url);
  }
});

test('Home opens Following without a detour over For you', async ({ page }) => {
  await page.goto(`${BASE}/?variant=favorites`);
  // Instagram moves between feeds without loading "/", so the redirect on load
  // never sees a Home click; the click itself has to be taken over.
  const loaded = [];
  page.on('request', (r) => r.isNavigationRequest() && loaded.push(new URL(r.url()).pathname + new URL(r.url()).search));
  await page.locator('a[href="/"]:has(svg[aria-label="Home"])').first().dispatchEvent('click', { button: 0 });
  await expect(page).toHaveURL(`${BASE}/?variant=following`);
  expect(loaded).toEqual(['/?variant=following']);
});
