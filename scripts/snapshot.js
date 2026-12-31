// Paste into the DevTools console on a logged-in, scrolled instagram.com feed.
// Downloads an anonymized skeleton of the page as ig-snapshot.html: tags, roles and
// links survive, account names, captions, images and counts do not. Each feed
// post gets data-expect so the tests know what the list should do with it.
(() => {
  const TEXT = /^(Follow|Following|Suggested for you|Suggested posts|Sponsored|Paid partnership.*|Learn more|Sign up|Apply now|See details|Shop now|Install now|Book now|Download|Contact us|Watch more|Get offer|Order now|Create|Home|Search|Explore|Reels|Messages|Notifications|Profile|More|For you|Also from Meta|Settings|Use the app|See all|Switch|You're all caught up|You've seen all new posts from the past \d+ days\.|Suggested Posts|View older posts)$/;
  const LABEL = /^(Home|Search|Explore|Reels|Messages|Direct|Notifications|Create|New post|Post|Profile|Settings|More|More options|Like|Unlike|Comment|Share|Save|Remove|Repost|Verified|Video player|Play|Pause|Next|Previous|Go back|Audio is muted|Adjust volume|Loading\.\.\.|Down chevron icon|Right chevron|Left chevron|Instagram|Close)$/;
  const META = /^https:\/\/(www\.meta\.ai|aistudio\.instagram\.com|www\.whatsapp\.com|www\.threads\.com|www\.facebook\.com|help\.instagram\.com)\/$/;
  const FIXED = new Set(['/accounts/edit/', '/explore/people/', '/', '/explore/', '/reels/', '/direct/inbox/', '/notifications/', '/create/select/', '/create/style/']);
  const DROP = 'script,style,link,meta,noscript,img,video,canvas,iframe,picture,source,path,circle,rect,line,polyline,polygon,g,defs,title,use';

  const href = (h) => {
    if (h.includes('/ads/ig_redirect')) return 'https://www.facebook.com/ads/ig_redirect/?d=REDACTED';
    let p;
    try { p = new URL(h, location.origin); } catch { return '#'; }
    if (META.test(p.origin + p.pathname)) return p.origin + '/';
    if (p.origin !== location.origin) return '#';
    if (FIXED.has(p.pathname)) return p.pathname;
    const m = p.pathname.match(/^\/(?:[\w.]+\/)?(p|reel)\/[\w-]+\/$/);
    if (m) return `/${m[1]}/POST/`;
    if (/^\/[\w.]+\/$/.test(p.pathname)) return '/user/';
    return '#';
  };

  const kind = (a) => {
    if (a.querySelector('a[href*="/ads/ig_redirect"]')) return 'ad';
    const followBtn = [...a.querySelectorAll('button,[role="button"]')].some((b) => b.innerText.trim() === 'Follow');
    if (followBtn || /Suggested for you/i.test(a.innerText)) return 'suggested';
    return 'friend';
  };

  const root = document.body.cloneNode(true);
  // innerText needs a laid-out node, so classify on the live page and copy over.
  const live = [...document.querySelectorAll('main article')];
  [...root.querySelectorAll('main article')].forEach((a, i) => live[i] && a.setAttribute('data-expect', kind(live[i])));

  root.querySelectorAll(DROP).forEach((e) => e.remove());
  const walk = (el) => {
    for (const attr of [...el.attributes]) {
      const { name, value } = attr;
      if (name === 'href') el.setAttribute('href', href(value));
      else if (name === 'aria-label') { if (!LABEL.test(value)) el.removeAttribute(name); }
      else if (!['role', 'aria-selected', 'data-reel-type', 'data-expect', 'type'].includes(name)) el.removeAttribute(name);
    }
    for (const n of [...el.childNodes]) {
      if (n.nodeType === Node.TEXT_NODE) { if (!TEXT.test(n.textContent.trim())) n.remove(); }
      else if (n.nodeType === Node.ELEMENT_NODE) walk(n);
      else n.remove();
    }
    if (!el.attributes.length && !el.childNodes.length && el !== root) el.remove();
  };
  walk(root);

  const html = `<!doctype html>\n<!-- ${new Date().toISOString().slice(0, 10)} ${innerWidth}px ${navigator.userAgentData?.mobile ? 'mobile' : 'desktop'} ${location.pathname}${location.search} -->\n<html><body>${root.innerHTML}</body></html>\n`;
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(new Blob([html], { type: 'text/html' })),
    download: 'ig-snapshot.html',
  });
  a.click();
  const counts = {};
  root.querySelectorAll('[data-expect]').forEach((a) => { counts[a.dataset.expect] = (counts[a.dataset.expect] || 0) + 1; });
  console.log('Downloaded ig-snapshot.html,', html.length, 'bytes', counts);
})();
