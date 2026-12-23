// Remembers which link you really clicked, so that one may open, unless it looks like an advertisement.
import { hostOf, site } from '../../lib/shared.js';
let last;
const SIZES = new Set('300x250 336x280 250x250 728x90 970x90 970x250 468x60 160x600 120x600 300x600 320x50 320x100 300x50 300x100'.split(' '));
const ADDRESS = /[?&](zone_?id|banner_?id|ad_?zone|ad_?slot|pop_?under|cost_per_click|bidid)=|[/._-](popunder|popads?|adclick|ad-click|clickunder|adserver|adserve|adsrv)([/._?-]|$)/i;
const visible = a => { const r = a.getBoundingClientRect(), s = getComputedStyle(a); return r.width * r.height < innerWidth * innerHeight / 2 && +s.opacity > .1 && s.visibility !== 'hidden' && !!(a.innerText?.trim() || a.querySelector('img,svg,picture,video') || s.backgroundImage !== 'none' || a.getAttribute('aria-label')); };
// In a frame with the size of a banner, or an address only advertising uses.
const looksAd = url => {
  if (ADDRESS.test(url)) return true;
  if (self === top || !SIZES.has(innerWidth + 'x' + innerHeight)) return false;
  const to = site(hostOf(url)), a = location.ancestorOrigins, page = hostOf(a?.length ? a[a.length - 1] : document.referrer);
  return !!to && to !== site(page || '') && to !== site(location.hostname || '');
};
const note = e => {
  if (!e.isTrusted || (e.type === 'keydown' && e.key !== 'Enter')) return;
  const a = e.composedPath().find(n => (n.localName === 'a' || n.localName === 'area') && n.href), url = a && (a.localName === 'area' || visible(a)) ? String(a.href) : '';
  last = { time: Date.now(), menu: e.type === 'contextmenu', url, ad: !!url && looksAd(url), own: e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1 };
};
for (const n of ['mousedown', 'contextmenu', 'keydown']) addEventListener(n, note, true);
chrome.runtime.onMessage.addListener((m, s, reply) => { if (m?.what === 'clicked') { const ago = last ? Date.now() - last.time : 1e9, now = ago < 3000; reply({ url: now ? last.url : '', ad: now && last.ad, own: now && last.own, ago, menu: !!last?.menu && ago > 500 && ago < 60000 }); } });
