// "Where does this link go?" Another service opens the link, so the site behind it does not see you.
import { api, chain, hostOf, isNl, noWww, site } from '../../lib/shared.js';
import { target } from '../../lib/clean.js';
import { fake } from '../../lib/fake.js';
import { GRAB_NAME, HOME, SPY, TUNNEL } from '../../lib/grab.js';
import { unmask } from '../../lib/unmask.js';
import { data, getCfg } from './state.js';
import { toast } from './toast.js';
import { saved } from './saved.js';
const T = {
  nl: { busy: 'Even kijken waar deze link heen gaat', busyT: 'Een andere dienst opent hem voor je. De site ziet jou niet.', to: h => `Deze link gaat naar ${h}`, stays: 'Deze link gaat nergens anders heen', home: 'Deze link blijft op je eigen netwerk', down: 'Dat is nu niet te zien', downT: 'Geen van de diensten kon de link openen. Hij is niet geopend.', off: 'Je hebt geen internet',
    grab: 'Let op: deze link is een IP-grabber. Hij slaat het adres op van wie hem opent.', spy: 'Let op: deze link laat iemand misschien zien wie hem opent.', bad: 'Niet openen: die site staat op een lijst met gevaarlijke sites.', fake: r => `Let op: dat adres lijkt op ${r}, maar het is een andere site.`, open: 'Openen', direct: 'Direct daarheen', close: 'Sluiten' },
  en: { busy: 'Looking where this link goes', busyT: 'Another service opens it for you. The site does not see you.', to: h => `This link goes to ${h}`, stays: 'This link does not go anywhere else', home: 'This link stays on your own network', down: 'Cannot tell right now', downT: 'None of the services could open the link. It was not opened.', off: 'You have no internet',
    grab: 'Careful: this link is an IP grabber. It stores the address of whoever opens it.', spy: 'Careful: this link may show somebody who opens it.', bad: 'Do not open it: that site is on a list of dangerous sites.', fake: r => `Careful: that address looks like ${r}, but it is another site.`, open: 'Open', direct: 'Go straight there', close: 'Close' },
};
const own = u => new RegExp(HOME).test(u) || !hostOf(u).includes('.') || /(^|\.)(localhost|local|lan|internal|home\.arpa)$/.test(hostOf(u)) || /^\[/.test(hostOf(u)) || /^0\./.test(hostOf(u));
// What Umbra knows about an address: 'bad', 'grab', 'spy', 'fake' or ''.
async function kind(url) {
  const host = hostOf(url), names = chain(host), dyn = await saved('dyn'), any = list => { const s = new Set(list); return names.some(h => s.has(h)); };
  if (any(dyn?.docs ?? []) || any((await data('data/hosts.txt')).split('\n'))) return 'bad';
  if (any((await data('data/grab.txt')).split('\n')) || any(dyn?.grab ?? []) || new RegExp(GRAB_NAME, 'i').test(url)) return 'grab';
  if (any([...SPY, ...TUNNEL]) || /^[\d.]+$/.test(host)) return 'spy'; return fake(host) ? 'fake' : '';
}
// The last question counts. An answer that comes in late, or after you went to another page, stays away.
const asked = new Map(); api.tabs.onRemoved.addListener(id => asked.delete(id)); api.webNavigation.onCommitted.addListener(d => { if (d.frameId === 0) asked.delete(d.tabId); });
export async function whereTo(tab, link) {
  const mine = {}; asked.set(tab.id, mine);
  const c = await getCfg(), t = isNl(c) ? T.nl : T.en; let url; try { const u = new URL(target(link) ?? link); u.username = u.password = ''; url = u.href; } catch { return; }
  // A PDF or a page of the browser itself has no room for a message. Then it comes at the bottom right of the screen.
  const say = async (title, at, text, buttons = []) => { if (asked.get(tab.id) !== mine) return; const no = { what: 'closed' }; if (!await toast(tab.id, { title, host: at.length > 220 ? at.slice(0, 220) + '…' : at, text, buttons: [...buttons, [t.close, buttons.length ? 'no' : 'go', no]], cross: no, crossLabel: t.close, ms: 45000 }) && title !== t.busy) await api.notifications.create({ type: 'basic', iconUrl: chrome.runtime.getURL('icons/128.png'), title, message: [at.slice(0, 220), text].filter(Boolean).join('\n') }); };
  const go = (text, to, look = 'go') => [text, look, { what: 'openLink', yes: true, url: to }];
  if (own(url)) return say(t.home, url, '', [go(t.open, url)]);
  const first = await kind(url), note = (k, u) => k === 'fake' ? t.fake(fake(hostOf(u))) : k ? t[k] : '';
  await say(t.busy, noWww(hostOf(url)), t.busyT); const r = await unmask(url);
  if (!r.to) { const warn = note(first, url); return r.why === 'stays' ? say(t.stays, url, warn, warn ? [] : [go(t.open, url)]) : say(r.why === 'offline' ? t.off : t.down, url, [r.why === 'offline' ? '' : t.downT, warn].filter(Boolean).join(' ')); }
  const last = await kind(r.to), text = [first && site(hostOf(url)) !== site(hostOf(r.to)) ? note(first, url) : '', note(last, r.to)].filter(Boolean).join(' ');
  return say(t.to(noWww(hostOf(r.to))), r.to, text, last && last !== 'spy' ? [] : [go(first ? t.direct : t.open, r.to)]);
}
export const openLink = async (m, s) => { if (/^https?:\/\//.test(m.url)) await api.tabs.create({ url: m.url, index: s.tab.index + 1, openerTabId: s.tab.id, windowId: s.tab.windowId }); };
