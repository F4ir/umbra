// Where does an IP grabber send you? Another service opens the link, so the grabber sees that service and not you.
// Only services that do not pass on your address: test/services.mjs checks that. Always a plain GET: with a POST the browser adds the number of your Umbra. When one is down, busy or gone, the next one takes over.
import { hostOf, noWww, site } from '../../lib/shared.js';
import { HOME } from '../../lib/grab.js';
const E = encodeURIComponent, WAIT = 4000, LIMIT = 15000;
const same = (a, b) => noWww(hostOf(a)) === noWww(hostOf(b));
// Each one gives the address where the link ends, or throws when it cannot tell. "page": also sees a page that sends you on, "script": also with a script.
export const SERVICES = [
  { host: 'unshorten.me', find: async (u, ask) => { const r = await ask('https://unshorten.me/json/' + E(u)); return r.success && r.resolved_url; } },
  { host: 'redirectcheck.org', page: true, find: async (u, ask) => { const r = (await ask('https://www.redirectcheck.org/api/check?url=' + E(u))).final_result; return seen(u, r?.final_url, r?.status_code); } },
  { host: 'domainee.dev', find: async (u, ask) => { const r = (await ask('https://api.domainee.dev/v1/tools/redirect-checker?url=' + E(u))).data; return seen(u, r?.finalUrl, r?.hops?.at(-1)?.status); } },
  // Slower, but a real browser: also follows a page that sends you on with a script.
  { host: 'microlink.io', page: true, script: true, find: async (u, ask) => (await ask('https://api.microlink.io/?filter=url&url=' + E(u))).data?.url },
];
// Refused by the link itself: then this service does not know whether it sends you on.
const seen = (from, to, status) => same(from, to) && !(status < 400) ? null : to;
// A service can end up at a cookie, robot or sign in page of the site you want. Go to the page behind it.
const GOOGLE = /^(google\.[a-z.]{2,6}|youtube\.com)$/, family = h => GOOGLE.test(site(h)) ? 'google' : site(h);
export function behind(to) {
  try {
    const u = new URL(to); if (!/^(consent|accounts)\./.test(u.hostname) && !/\/(sorry|consent|log-?in|sign-?in|challenge)\b/i.test(u.pathname)) return to;
    for (const k of ['continue', 'next', 'dest']) { const x = u.searchParams.get(k), v = x && new URL(x, u); if (v && /^https?:$/.test(v.protocol) && family(v.hostname) === family(u.hostname)) return v.href; }
  } catch { }
  return to;
}
// Never to something on your own network, such as your router.
const home = new RegExp(HOME), fits = to => typeof to === 'string' && to.length < 8000 && /^https?:/i.test(to) && hostOf(to).includes('.') && !home.test(new URL(to).href);
// A name and password in the link are nobody's business.
const bare = x => { const u = new URL(x); u.username = u.password = ''; return u.href; };
// The address it ends up at. 'stays': it does not send you on. 'down': nobody could tell for certain. 'offline': you have no internet. Never opens the link itself.
export function unmask(link, services = SERVICES) {
  const url = bare(link);
  const stop = new AbortController(), left = [...services]; let stays = false, sure = false, busy = 0;
  const ask = async u => { const r = await fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: AbortSignal.any([stop.signal, AbortSignal.timeout(LIMIT)]) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
  return new Promise(done => {
    const end = r => { stop.abort(); done(r); };
    const next = () => {
      // One of them saw that it stays: after that only ask those that can see more.
      let s; do s = left.shift(); while (s && stays && !s.page);
      if (s) run(s); else if (!busy) end({ why: sure ? 'stays' : navigator.onLine ? 'down' : 'offline' });
    };
    const run = async s => {
      busy++; let waiting = true; const slow = setTimeout(() => { waiting = false; next(); }, WAIT);
      const to = await s.find(url, ask).catch(() => null); clearTimeout(slow); busy--; if (stop.signal.aborted) return;
      if (fits(to)) { if (!same(to, url)) return end({ to: behind(to) }); stays = true; sure ||= !!s.script; }
      if (waiting || !busy) next();
    };
    next();
  });
}
