// Runs the list through adblock-rs, the engine Brave Shields uses, so the tests
// see exactly the rules Brave would keep.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { Engine, FilterSet } = createRequire(import.meta.url)('adblock-rs');

export const LIST = new URL('../instagram-friends-only.txt', import.meta.url);
export const PAGE = 'https://www.instagram.com/';

export const rules = () =>
  readFileSync(LIST, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('!'));

export const cosmetics = (filters, url = PAGE) => {
  const set = new FilterSet(true);
  set.addFilters(filters, {});
  return new Engine(set).urlCosmeticResources(url);
};
