// ==UserScript==
// @name         Instagram friends only: Home opens Following
// @namespace    https://github.com/linusfr/instagram-friends-only
// @version      1.0.0
// @description  instagram.com, the Home button and the Instagram logo open the Following feed instead of For you.
// @match        https://www.instagram.com/*
// @run-at       document-start
// @grant        none
// @homepageURL  https://github.com/linusfr/instagram-friends-only
// @downloadURL  https://raw.githubusercontent.com/linusfr/instagram-friends-only/main/instagram-following.user.js
// @updateURL    https://raw.githubusercontent.com/linusfr/instagram-friends-only/main/instagram-following.user.js
// ==/UserScript==

(() => {
  const FOLLOWING = '/?variant=following';

  // Plain instagram.com opens For you. ?variant=home is left alone: the back
  // arrow on Following and Favorites leads there, to the feed picker.
  if (location.pathname === '/' && !new URLSearchParams(location.search).has('variant')) {
    location.replace(FOLLOWING);
  }

  // Home and the logo link to "/". On phones Create does too, so only links
  // showing the Home or Instagram icon are taken over.
  document.addEventListener(
    'click',
    (event) => {
      const link = event.target.closest?.('a[href="/"]');
      if (!link?.querySelector('svg[aria-label="Home"], svg[aria-label="Instagram"]')) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      location.assign(FOLLOWING);
    },
    true,
  );
})();
