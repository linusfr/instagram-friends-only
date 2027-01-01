<p align="center"><img src="assets/logo.svg" width="128" alt="Logo"></p>

# instagram-friends-only

[![CI](https://github.com/linusfr/instagram-friends-only/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/linusfr/instagram-friends-only/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/linusfr/instagram-friends-only)](LICENSE)
[![Last checked](https://img.shields.io/badge/last%20checked-2026--12--31-blue)](#when-something-slips-through)

A Brave and uBlock Origin filter list that reduces Instagram web to your friends' posts.

What it changes:

- **For you** is renamed **Recents** and shows only your friends' new posts, up to "You're all caught up"; see [Recents](#recents).
- **Suggested posts** are hidden. Instagram puts a Follow button on every account you don't follow and labels the rest "Suggested for you"; either is enough.
- **Feed ads** are hidden. They carry no readable "Sponsored" label, only an ad redirect link.
- **Reels** disappears from the sidebar and the mobile bottom bar without leaving a gap.
- **Explore** keeps its search field and account results; its grid of suggested posts is hidden.
- **"Also from Meta"** (Meta AI, AI Studio, WhatsApp, Threads, Facebook) leaves the desktop More menu.
- **"Use the app"** bar on phones is hidden.
- **Desktop footer and sidebar**: links and copyright line are hidden; the language picker, your profile row and the suggested accounts stay.
- **Loading spinner** under the feed is hidden, so a finished feed looks finished.

Hidden posts leave an empty gap instead of vanishing: when posts disappear outright, Instagram's feed jumps while you scroll. Create, DMs, Stories and profiles are untouched.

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

Unsubscribe from other Instagram lists that hide the whole feed, such as Anti-Doom Scrolling: they take your friends with them. Also remove Instagram rules you once pasted into Brave's custom filters: they stay active next to every list and can undo this one, for example by hiding Explore.

Built and tested with Instagram set to English only. Several rules match on-screen text such as "Follow" and "Suggested for you", so in other languages suggested posts and other parts will likely slip through. Switch Instagram to English (language picker at the bottom of the page) for the intended result.

## When something slips through

Instagram changes its markup often. The *last checked* badge says when the list was last tested against instagram.com, in desktop and phone layout with the English interface; the older it is, the more likely something slips through. To report it, or to fix it yourself:

1. Open the logged-in feed in Chrome, scroll until an ad is on screen, open DevTools (`Cmd+Opt+I`), and paste [`scripts/snapshot.js`](scripts/snapshot.js) into the console. For mobile, turn on device mode (`Cmd+Shift+M`) and reload first. The script downloads an anonymized skeleton of the page as `ig-snapshot.html`: no names, captions, images or counts.
2. `just fixture mobile` (or `desktop`) moves it from `~/Downloads` to `tests/fixtures/`.
3. `just test` runs the list through Brave's filter engine (adblock-rs) against the fixtures: ads and suggestions must be hidden, friends, Create and DMs must stay.

Development needs [Hermit](https://cashapp.github.io/hermit/) (`. bin/activate-hermit`) and pnpm; `just setup` installs the rest.
