import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { LIST, cosmetics } from './brave.js';
import { applyProcedural } from './procedural.js';

// Fixtures are anonymized snapshots of the real feed (see scripts/snapshot.js).
// Each post carries data-expect: ad, suggested or friend. Every fixture is
// served as both feeds. The feeds differ only in their header, so that is
// switched to match what Instagram shows (checked live on 2026-12-31).
const FOR_YOU = 'https://www.instagram.com/?variant=home';
const FOLLOWING = 'https://www.instagram.com/?variant=following';

const setFeed = (forYou) => {
  // Desktop: two tabs, For you first.
  document.querySelectorAll('[role="tablist"] [role="tab"]').forEach((tab, i) =>
    tab.setAttribute('aria-selected', String((i === 0) === forYou)),
  );
  // Phones: Following and Favorites swap the picker title for a back arrow.
  const picker = document.querySelector('nav header h1');
  if (picker && !forYou) {
    const back = document.createElement('a');
    back.setAttribute('href', '/?variant=home');
    back.innerHTML = '<svg aria-label="Back" role="img"></svg><span>Following</span>';
    picker.replaceWith(back);
  }
};
const FIXTURES = new URL('./fixtures/', import.meta.url);
const resources = cosmetics(readFileSync(LIST, 'utf8'));
const files = readdirSync(FIXTURES).filter((f) => f.endsWith('.html'));

const shown = (page, selector) =>
  page.locator(selector).evaluateAll((els) => els.map((el) => el.checkVisibility({ visibilityProperty: true })));
// Posts after "You're all caught up": Instagram's picks, kept invisible.
const AFTER = 'main article ~ div:not(:has(a, button, [role="button"])) ~ article';
const label = (page, selector) =>
  page.locator(selector).evaluateAll((els) => els.map((el) => getComputedStyle(el, '::after').content));

test('fixtures exist', () => {
  expect(files, 'run scripts/snapshot.js and `just fixture <name>`').not.toHaveLength(0);
});

const load = async (page, file, url) => {
  const html = readFileSync(new URL(file, FIXTURES), 'utf8');
  await page.route('**/*', (route) =>
    route.request().url() === url ? route.fulfill({ contentType: 'text/html', body: html }) : route.abort(),
  );
  await page.goto(url);
  if (url === FOR_YOU || url === FOLLOWING) await page.evaluate(setFeed, url === FOR_YOU);
  await page.addStyleTag({
    content: resources.hide_selectors.map((s) => `${s} { display: none !important; }`).join('\n'),
  });
  await page.evaluate(applyProcedural, resources.procedural_actions);
};

// Snapshots name their page in the header comment; older ones are the feed.
const pageOf = (file) => readFileSync(new URL(file, FIXTURES), 'utf8').split('\n')[1].match(/ (\/\S*) -->/)?.[1] ?? '/';

for (const file of files.filter((f) => pageOf(f).startsWith('/explore/'))) {
  test(`${file}: Explore keeps search, loses the grid`, async ({ page }) => {
    await load(page, file, `https://www.instagram.com${pageOf(file)}`);
    await expect(page.locator('main a[href^="/p/"]')).not.toHaveCount(0);
    expect(await shown(page, 'main a[href^="/p/"], main a[href^="/reel/"]')).not.toContain(true);
    expect(await shown(page, 'input[type="search"]')).toEqual([true]);
  });

  test(`${file}: Explore's own tabs go and are not renamed`, async ({ page }) => {
    // Desktop Explore shows "For you | Not personalized" (seen live 2026-12-31).
    await load(page, file, `https://www.instagram.com${pageOf(file)}`);
    await page.evaluate(() => {
      const list = document.createElement('div');
      list.setAttribute('role', 'tablist');
      list.innerHTML = ['For you', 'Not personalized']
        .map((t) => `<div><div role="tab"><div><span>${t}</span></div></div></div>`)
        .join('');
      document.querySelector('main').append(list);
    });
    expect(await shown(page, 'main [role="tablist"]')).toEqual([false]);
    expect(await label(page, 'main [role="tablist"] span')).not.toContain('"Recents"');
  });
}

test('notifications stay, though the page lists suggested accounts', async ({ page }) => {
  // Phones show notifications as a page, with "Suggested for you" and its
  // See all link (/explore/people/) below them, and no feed posts.
  const html = `<!doctype html><section><main role="main"><div><div>
    <div><a href="/user/">friend</a> liked your post. <a href="/p/POST/">post</a></div>
    <div><span>Suggested for you</span><a href="/explore/people/">See all</a></div>
  </div></div></main></section>`;
  const url = 'https://www.instagram.com/notifications/';
  await page.route('**/*', (route) =>
    route.request().url() === url ? route.fulfill({ contentType: 'text/html', body: html }) : route.abort(),
  );
  await page.goto(url);
  await page.addStyleTag({
    content: resources.hide_selectors.map((s) => `${s} { display: none !important; }`).join('\n'),
  });
  await page.evaluate(applyProcedural, resources.procedural_actions);
  expect(await shown(page, 'main a[href="/user/"]')).toEqual([true]);
});

for (const file of files.filter((f) => !pageOf(f).startsWith('/explore/'))) {
  test.describe(`${file} as For you`, () => {
    test.beforeEach(({ page }) => load(page, file, FOR_YOU));

    test('friends\' new posts stay, ads and suggestions go', async ({ page }) => {
      expect(await shown(page, `article[data-expect="friend"]:not(${AFTER})`)).not.toContain(false);
      expect(await shown(page, `article:not([data-expect="friend"]):not(${AFTER})`)).not.toContain(true);
    });

    test('the page ends at "You\'re all caught up"', async ({ page }) => {
      const after = page.locator(AFTER);
      test.skip(!(await after.count()), 'feed end not in this fixture');
      const heights = await after.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
      expect(heights.filter(Boolean)).toEqual([]);
    });

    test('the feeds read Recents and All', async ({ page }) => {
      const tabs = await label(page, 'main [role="tablist"] [role="tab"] span, nav header h1 span');
      expect(tabs).toContain('"Recents"');
      if (await page.locator('main [role="tablist"]').count()) expect(tabs).toContain('"All"');
    });
  });

  test.describe(`${file} as Following`, () => {
    test.beforeEach(({ page }) => load(page, file, FOLLOWING));

    test('fixture has every kind of post', async ({ page }) => {
      for (const kind of ['ad', 'suggested', 'friend']) {
        await expect(page.locator(`article[data-expect="${kind}"]`), kind).not.toHaveCount(0);
      }
    });

    test('ads and suggested posts are hidden', async ({ page }) => {
      expect(await shown(page, `article:not([data-expect="friend"])`)).not.toContain(true);
    });

    test('hidden posts keep their space, so the page does not jump', async ({ page }) => {
      const collapsed = await page
        .locator(`main article:not([data-expect="friend"]):not(${AFTER})`)
        .evaluateAll((els) => els.filter((el) => !el.getBoundingClientRect().height).length);
      expect(collapsed).toBe(0);
    });

    test('posts from friends stay', async ({ page }) => {
      expect(await shown(page, `article[data-expect="friend"]:not(${AFTER})`)).not.toContain(false);
    });

    test('Reels and the loading spinner are hidden', async ({ page }) => {
      const hidden = 'a[href="/reels/"], main [role="progressbar"], main svg[aria-label="Loading..."]';
      expect(await shown(page, hidden)).not.toContain(true);
    });

    test('Search (the Explore link) stays', async ({ page }) => {
      const search = await shown(page, 'a[href="/explore/"]');
      expect(search).not.toHaveLength(0);
      expect(search).not.toContain(false);
    });

    test('nav bar keeps no empty slots', async ({ page }) => {
      // The row holding the DM link: every visible slot in it must still show a link.
      const empty = await page.locator('a[href="/direct/inbox/"]').first().evaluate((a) => {
        let row = a;
        while (row.parentElement && row.parentElement.children.length < 4) row = row.parentElement;
        row = row.parentElement;
        return [...row.children].filter(
          (slot) => slot.checkVisibility() && ![...slot.querySelectorAll('a, [role="link"], [role="button"]')].some((l) => l.checkVisibility()),
        ).length;
      });
      expect(empty).toBe(0);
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

    test('footer: links go, the language picker stays', async ({ page }) => {
      test.skip(!(await page.locator('footer[role="contentinfo"]').count()), 'no footer in this fixture');
      expect(await shown(page, 'footer[role="contentinfo"] a')).not.toContain(true);
      expect(await shown(page, 'footer[role="contentinfo"] svg[aria-label="Down chevron icon"]')).toEqual([true]);
    });

    test('sidebar: small print goes, suggested accounts and the profile row stay', async ({ page }) => {
      test.skip(!(await page.locator('main a[href="/explore/people/"]').count()), 'no sidebar in this fixture');
      expect(await shown(page, 'main a[href="https://help.instagram.com/"]')).not.toContain(true);
      expect(await shown(page, 'main a[href="/explore/people/"]')).toEqual([true]);
      const sw = page.locator('main', { hasText: 'Switch' }).getByText('Switch', { exact: true });
      expect(await sw.evaluateAll((els) => els.map((el) => el.checkVisibility()))).toEqual([true]);
    });

    test('end of feed: "Suggested Posts" goes, "all caught up" stays', async ({ page }) => {
      const heading = page.locator('main h3', { hasText: /^Suggested Posts$/ });
      test.skip(!(await heading.count()), 'feed end not in this fixture');
      expect(await heading.evaluateAll((els) => els.map((el) => el.checkVisibility()))).toEqual([false]);
      const caught = page.getByText("You're all caught up", { exact: true });
      expect(await caught.evaluateAll((els) => els.map((el) => el.checkVisibility()))).toEqual([true]);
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
