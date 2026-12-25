// Watches what a page asks for: which companies are there, what was blocked. Nothing leaves the browser.
import { api, day, hostOf, inList, isNl, isOn, PRIVATE, site } from '../../lib/shared.js';
import { company } from '../../lib/companies.js';
import { incognitoOn } from './incognito.js';
import { getCfg } from './state.js';
import { saved } from './saved.js';
import { stopped } from './where.js';

const tabs = new Map(); let ready;
const own = chrome.runtime.getURL(''), MOST = 300, KEEP = PRIVATE ? 'tabsPrivate' : 'tabs';
const restore = () => ready ??= api.storage.session.get(KEEP).then(r => { for (const [id, t] of r[KEEP] ?? []) if (!tabs.has(id)) tabs.set(id, t); }).catch(() => {});
let saveT;
const save = () => { saveT ??= setTimeout(async () => { saveT = undefined; await restore(); api.storage.session.set({ [KEEP]: [...tabs] }).catch(() => {}); }, 800); };
const blank = url => ({ url, host: hostOf(url), blocked: 0, who: {}, cookie: 0, popups: 0, skipped: 0 });
// From a private window only the number is kept, never a name.
const fresh = (id, url) => { const t = blank(url); t.priv = tabs.get(id)?.priv; tabs.set(id, t); if (t.priv === undefined) api.tabs.get(id).then(x => { t.priv = x.incognito === true; }, () => {}); };
export async function tab(id) { await restore(); return tabs.get(id); }

// Statistics per day, saved in one go every few seconds.
let add = {}, statT;
export function count(kind, n = 1, name) {
  add[kind] = (add[kind] ?? 0) + n;
  if (name) { add.who ??= Object.create(null); add.who[name] = (add.who[name] ?? 0) + n; }
  statT ??= setTimeout(flush, 3000);
}
let flushing = Promise.resolve();
export function flush() {
  clearTimeout(statT); statT = undefined;
  const a = add; add = {};
  if (!Object.keys(a).length) return flushing;
  return flushing = flushing.then(async () => {
    const stats = await saved('stats') ?? { since: day(), total: {}, days: {}, who: {} };
    const d = stats.days[day()] ??= {};
    for (const [k, v] of Object.entries(a)) if (k === 'who') for (const [n, x] of Object.entries(v)) stats.who[n] = (Object.hasOwn(stats.who, n) ? stats.who[n] : 0) + x;
      else { d[k] = (d[k] ?? 0) + v; stats.total[k] = (stats.total[k] ?? 0) + v; }
    const keys = Object.keys(stats.days).sort(); for (const k of keys.slice(0, -120)) delete stats.days[k];
    const top = Object.entries(stats.who).sort((x, y) => y[1] - x[1]); if (top.length > 400) stats.who = Object.fromEntries(top.slice(0, 300));
    await api.storage.local.set({ stats });
  }).catch(() => {});
}

const badges = new Map(); let badgeT;
function badge(id) {
  badges.set(id, 1);
  badgeT ??= setTimeout(async () => {
    badgeT = undefined; const c = await getCfg(), quiet = await incognitoOn(), ids = [...badges.keys()]; badges.clear();
    for (const i of ids) { const t = tabs.get(i); show(i, t, c, quiet); }
  }, 250);
}
function show(id, t, c, quiet) {
  const off = !isOn(c) || (t && inList(t.host, c.off));
  const text = off ? (isOn(c) ? '-' : '') : c.badge && t?.blocked ? (t.blocked > 999 ? '1k+' : String(t.blocked)) : quiet ? '\u25cf' : '';
  api.action.setBadgeText({ tabId: id, text }).catch(() => {});
}
export async function icons() {
  const c = await getCfg(), on = isOn(c), p = on ? 'icons/' : 'icons/off-';
  await api.action.setIcon({ path: { 16: p + '16.png', 32: p + '32.png', 48: p + '48.png' } }).catch(() => {});
  const quiet = await incognitoOn(); await api.action.setTitle({ title: quiet ? isNl(c) ? 'Umbra, incognito-stand staat aan' : 'Umbra, incognito mode is on' : 'Umbra' }).catch(() => {});
  await api.action.setBadgeBackgroundColor({ color: quiet ? '#a85f06' : '#6d3bff' }).catch(() => {});
  await api.action.setBadgeTextColor?.({ color: '#ffffff' })?.catch(() => {});
  await restore(); for (const id of tabs.keys()) badge(id);
}

function note(d, blocked) {
  const t = tabs.get(d.tabId); if (!t) return;
  const host = hostOf(d.url); if (!host) return;
  const s = site(host), foreign = s !== site(t.host);
  if (!foreign && !blocked) return;
  const co = company(host), key = '=' + (co ? co.name + '|' + co.cat : s);
  // A page can invent as many names as it likes, a real one never gets this far.
  if (!t.who[key] && Object.keys(t.who).length >= MOST) { if (blocked) { t.blocked++; count('b'); badge(d.tabId); } return; }
  const w = t.who[key] ??= { n: co?.name ?? s, c: co?.cat ?? 'o', d: [], b: 0, a: 0 };
  if (!w.d.includes(host) && w.d.length < 12) w.d.push(host);
  if (blocked) { w.b++; t.blocked++; incognitoOn().then(on => count('b', 1, t.priv === false && !on ? w.n : undefined)); badge(d.tabId); } else w.a++;
  save();
}
const later = (d, blocked) => { if (d.tabId < 0) return; if (ready && tabs.has(d.tabId)) note(d, blocked); else restore().then(() => note(d, blocked)); };
export function watch() {
  const all = { urls: ['<all_urls>'] };
  api.webRequest.onBeforeRequest.addListener(d => {
    if (d.type !== 'main_frame' || d.tabId < 0) return;
    ready ??= restore(); fresh(d.tabId, d.url); badge(d.tabId); save();
  }, all);
  api.webRequest.onCompleted.addListener(d => { if (d.type !== 'main_frame') later(d, false); }, all);
  const isBlock = e => e === 'net::ERR_BLOCKED_BY_CLIENT' || e === 'NS_ERROR_ABORT' && FIREFOX;
  api.webRequest.onErrorOccurred.addListener(d => { if (d.type !== 'main_frame' && isBlock(d.error)) { later(d, true); stopped(d); } }, all);
  api.webRequest.onBeforeRedirect.addListener(d => { if (d.type !== 'main_frame' && (d.redirectUrl.startsWith(own) || /^(chrome|moz)-extension:/.test(d.redirectUrl))) later(d, true); }, all);
  api.tabs.onRemoved.addListener(async id => { await restore(); tabs.delete(id); save(); });
  // Pages from the back/forward cache or without a request keep the right name.
  api.webNavigation.onCommitted.addListener(async d => {
    if (d.frameId !== 0) return; await restore();
    const t = tabs.get(d.tabId); if (!t || hostOf(d.url) !== t.host) fresh(d.tabId, d.url); else t.url = d.url;
    badge(d.tabId); save();
  });
}
