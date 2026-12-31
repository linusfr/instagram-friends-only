<p align="center"><img src="assets/logo.svg" width="128" alt="Velvet rope logo"></p>

# instagram-friends-only

[![CI](https://github.com/linusfr/instagram-friends-only/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/linusfr/instagram-friends-only/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/linusfr/instagram-friends-only)](LICENSE)

The bouncer for Instagram web. Friends get past the rope; strangers, promoters and the algorithm wait outside.

**Last checked:** 2026-12-31, against instagram.com in desktop and phone layout with the English interface. Instagram changes its markup often; if this date is months old and something slips through, see [When the bouncer misses someone](#when-the-bouncer-misses-someone).

- **The algorithm** (the For you feed, renamed Recents). Your friends' new posts get in, up to "You're all caught up"; see [Recents](#recents).
- **Strangers** (suggested posts). Instagram puts a Follow button on every account you don't follow, and labels the rest "Suggested for you". Either gets a post turned away.
- **Promoters** (feed ads). They show no Follow button and no readable "Sponsored" label, only an ad redirect link, and that is enough.
- **The back rooms** (Reels and Explore). The Reels link disappears from the sidebar and the mobile bottom bar without leaving a gap. Search still works: the Explore page keeps its search field and account results, but its grid of suggested posts is gone.
- **The side entrance** ("Also from Meta" in the desktop More menu). Meta AI, AI Studio, WhatsApp, Threads and Facebook leave the menu; Settings, Saved and the rest stay.
- **The flyer guy** ("Use the app" bar on phones). Gone, Close button and all.
- **The small print** (desktop footer). About, Blog, Jobs and the other links go, and so does the copyright line; the language picker stays.

Turned-away posts leave an empty gap instead of vanishing: when posts disappear outright, Instagram's feed jumps while you scroll. Create, DMs, Stories and profiles stay open. The loading spinner goes too, so a finished feed looks finished.

## Recents

instagram.com opens **For you**. It starts with your friends' posts from the last few days, then shows "You're all caught up", then switches to posts Instagram picks. This list keeps the first part, renames the feed **Recents**, and drops everything after "You're all caught up", so the page ends there.

For more than the last few days, switch to the other feeds at the top:

- **All** (Following): everyone you follow, newest first, as far back as you scroll. On phones the page itself is still titled Following, because Favorites uses the same title markup.
- **Favorites** (phones): only the accounts you marked as favorites.

## Install

Subscribe to this URL. Your blocker refreshes it by itself.

```
https://raw.githubusercontent.com/linusfr/instagram-friends-only/main/instagram-friends-only.txt
```

| Where | Steps |
|---|---|
| Brave desktop | `brave://settings/shields/filters` → **Add custom filter lists** → paste the URL → **Add** |
| Brave Android | Settings → Brave Shields & privacy → Content filtering → **Add custom filter lists** |
| uBlock Origin | Dashboard → **Filter lists** → **Import…** at the bottom → paste the URL → **Apply changes** |

Unsubscribe from other Instagram lists that hide the whole feed, such as Anti-Doom Scrolling: they take your friends with them.

Built and tested with Instagram set to English only. Several rules match on-screen text such as "Follow" and "Suggested for you", so in other languages suggested posts and other parts will likely slip through. Switch Instagram to English (language picker at the bottom of the page) for the intended result.

## Optional: Home opens Following (desktop)

For those who'd rather start on the full timeline than on Recents. A filter list can only hide things, not change where a link goes. The userscript [`instagram-following.user.js`](instagram-following.user.js) does that one job: instagram.com, the Home button and the Instagram logo open Following. The back arrow on Following and Favorites still leads to the feed picker.

1. Install [Violentmonkey](https://violentmonkey.github.io/) (or Tampermonkey) in Brave, Chrome or Firefox.
2. Open the [raw script](https://raw.githubusercontent.com/linusfr/instagram-friends-only/main/instagram-following.user.js) and confirm **Install**. It updates from there.

Brave on Android runs no extensions; on phones, bookmark [instagram.com/?variant=following](https://www.instagram.com/?variant=following) instead.

## When the bouncer misses someone

Instagram changes its markup often. To report it, or to fix it yourself:

1. Open the logged-in feed in Chrome, scroll until an ad is on screen, open DevTools (`Cmd+Opt+I`), and paste [`scripts/snapshot.js`](scripts/snapshot.js) into the console. For mobile, turn on device mode (`Cmd+Shift+M`) and reload first. The script downloads an anonymized skeleton of the page as `ig-snapshot.html`: no names, captions, images or counts.
2. `just fixture mobile` (or `desktop`) moves it from `~/Downloads` to `tests/fixtures/`.
3. `just test` runs the list through Brave's filter engine (adblock-rs) against the fixtures: ads and suggestions must be hidden, friends, Create and DMs must stay.

Development needs [Hermit](https://cashapp.github.io/hermit/) (`. bin/activate-hermit`) and pnpm; `just setup` installs the rest.
