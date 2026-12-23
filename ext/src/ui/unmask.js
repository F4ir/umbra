// Where does an IP grabber send you? Another service opens the link, so the grabber sees that service and not you.
// Only services that do not pass on your address: test/services.mjs checks that.
import { hostOf } from '../../lib/shared.js';
const ask = async u => { const r = await fetch(u, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
const services = [
  async url => { const r = await ask('https://unshorten.me/json/' + encodeURIComponent(url)); return r.success ? r.resolved_url : null; },
  // Slower, but a real browser: also follows a page that sends you on with a script.
  async url => (await ask('https://api.microlink.io/?filter=url&url=' + encodeURIComponent(url))).data?.url,
];
const site = u => hostOf(u).replace(/^www\./, '');
// The address it ends up at. 'stays': it does not send you on. 'down': nobody could tell. Never opens the link itself.
export async function unmask(url) {
  let heard = false;
  for (const s of services) try { const to = await s(url); if (!to) continue; heard = true; if (/^https?:\/\//.test(to) && site(to) && site(to) !== site(url)) return { to }; } catch { }
  return { why: heard ? 'stays' : 'down' };
}
