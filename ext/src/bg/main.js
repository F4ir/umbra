import { CATS, api, cleanHost, hostOf, inList, isNl, isOn, noWww, withDefaults, PRIVATE } from '../../lib/shared.js';
import { change, data, getCfg, onCfg } from './state.js';
import { allowOnce, applyRules, chosen, forget, noRoom, tidy, watchOnce } from './rules.js';
import { applyPrivacy, applyScripts } from './scripts.js';
import { forgetHide, generic, insert, loadCosmetic, procedural, runScripts } from './hide.js';
import { count, flush, icons, tab, watch } from './tabs.js';
import { openPopup, watchPopups } from './popups.js';
import { answer, askPlace } from './where.js';
import { consent, isConsent, refused } from './consent.js';
import { checkYoutube, fine, trouble, ytState } from './youtube.js';
import { cleanLink } from '../../lib/clean.js';
import { fake } from '../../lib/fake.js';
import { engine } from '../../lib/search.js';
import { watchFake } from './fake.js';
import { openLink, whereTo } from './linkcheck.js';
import { pasteAsk, pasted } from './paste.js';
import { firstLook, incognito, startIncognito, stopIncognito, watchIncognito } from './incognito.js';
import { checkSelf, loosen, restart } from './self.js';
import { saved } from './saved.js';
import { checkVersion, news, renewed, watchVersion } from './version.js';
import { addList, afterInstall, removeList, saveFilters, takeJob, update } from './updates.js';
const remember = async (x, yes) => { await change(c => { c.grabOk = c.grabOk.filter(y => y !== x); c.grabNo = c.grabNo.filter(y => y !== x); (yes ? c.grabOk : c.grabNo).push(x); }); await applyRules(); };

async function applyAll() { forgetHide(); await Promise.all([applyRules(), applyScripts(), applyPrivacy(), icons(), timers()]); }
async function timers() {
  if (PRIVATE) return;
  if (!FIREFOX && !STORE && !(await api.alarms.get('self'))) await api.alarms.create('self', { periodInMinutes: 30 });
  const c = await getCfg();
  if (!STORE && c.tellNew) { if (!(await api.alarms.get('version'))) await api.alarms.create('version', { delayInMinutes: 2, periodInMinutes: 1440 }); } else await api.alarms.clear('version');
  if (c.on && c.pauseUntil > Date.now()) await api.alarms.create('resume', { when: c.pauseUntil + 500 }); else await api.alarms.clear('resume');
  if (c.updates) { if (!(await api.alarms.get('yt'))) await api.alarms.create('yt', { delayInMinutes: 1, periodInMinutes: 180 }); if (!(await api.alarms.get('update'))) await api.alarms.create('update', { delayInMinutes: 3, periodInMinutes: 1440 }); } else { await api.alarms.clear('update'); await api.alarms.clear('yt'); }
}
async function menus() {
  await new Promise(r => api.contextMenus.removeAll(() => r()));
  const m = (id, title, o = {}) => api.contextMenus.create({ id, title, documentUrlPatterns: ['http://*/*', 'https://*/*'], ...o }, () => void chrome.runtime.lastError);
  const c = await getCfg(), nl = isNl(c);
  m('pick', nl ? 'Verberg dit met Umbra' : 'Hide this with Umbra', { contexts: ['all'] });
  m('where', nl ? 'Waar gaat deze link heen?' : 'Where does this link go?', { contexts: ['link'], targetUrlPatterns: ['http://*/*', 'https://*/*'] });
  m('copy', nl ? 'Kopieer schone link' : 'Copy clean link', { contexts: ['page', 'link', 'image', 'video'] });
}
// Copies in the page itself, that needs no extra permission.
const copyLink = async (tab, url) => api.scripting.executeScript({ target: { tabId: tab }, args: [cleanLink(url), isNl(await getCfg()) ? 'Schone link gekopieerd' : 'Clean link copied'], func: async (url, text) => {
  let ok = false; try { await navigator.clipboard.writeText(url); ok = true; } catch { const a = document.createElement('textarea'); a.value = url; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); }
  if (!ok) return; const d = document.createElement('div'); d.textContent = text; d.style.cssText = 'all:initial;position:fixed;left:20px;bottom:20px;z-index:2147483647;padding:11px 16px;border-radius:12px;background:#17141f;color:#f0edf8;border:1px solid #8b5cf6;font:500 14px system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.4)'; document.documentElement.append(d); setTimeout(() => d.remove(), 1800);
} }).catch(() => {});
const pick = async tabId => { await api.scripting.executeScript({ target: { tabId }, args: [isNl(await getCfg())], func: nl => { self.umbraNl = nl; } }).catch(() => {}); await api.scripting.executeScript({ target: { tabId }, files: ['content/picker.js'] }).catch(() => {}); };
async function toggleSite(host, off) {
  host = noWww(String(host ?? '')); if (!host) return;
  await change(c => { const now = inList(host, c.off); if (off === now) return; c.off = off ?? !now ? [...c.off, host] : c.off.filter(h => !(host === h || host.endsWith('.' + h))); });
  await applyAll();
}

watch(); watchPopups(); watchOnce(); watchFake(); if (!STORE) watchVersion();
const afterIncognito = async filters => { if (filters !== null) await saveFilters(filters).catch(() => {}); await applyAll(); }; if (!STORE) watchIncognito(afterIncognito);
api.webNavigation.onCommitted.addListener(runScripts);
api.alarms.onAlarm.addListener(a => { if (PRIVATE) return; if (a.name === 'resume') applyAll(); if (a.name === 'update') update().catch(() => {}); if (a.name === 'yt') checkYoutube().catch(() => {}); if (!STORE && a.name === 'self') checkSelf(); if (!STORE && a.name === 'version') checkVersion().catch(() => {}); });
api.contextMenus.onClicked.addListener((i, t) => { if (t && i.menuItemId === 'pick') pick(t.id); if (t && i.menuItemId === 'copy') copyLink(t.id, i.linkUrl ?? i.pageUrl ?? t.url); if (t && i.menuItemId === 'where' && i.linkUrl) whereTo(t, i.linkUrl).catch(() => {}); });
api.commands.onCommand.addListener(async (cmd, t) => { t ??= (await api.tabs.query({ active: true, lastFocusedWindow: true }))[0]; if (!t) return; if (cmd === 'pick') pick(t.id); else { await toggleSite(hostOf(t.url)); api.tabs.reload(t.id); } });

const setup = async () => { await afterInstall(); await loadCosmetic(); await applyAll(); await menus(); };
api.runtime.onInstalled.addListener(async d => { if (PRIVATE) return; loosen().catch(() => {}); await setup();
  // From before Umbra: what IP grabbers may have left in this browser.
  forget((await data('data/grab.txt')).split('\n').flatMap(x => ['http://' + x, 'https://' + x]));
  if (d.reason === 'install') api.tabs.create({ url: chrome.runtime.getURL('options.html#welkom') }); });
api.runtime.onStartup.addListener(() => { if (!PRIVATE) { tidy(); setup(); if (!STORE) stopIncognito(afterIncognito, true); } });
if (PRIVATE) { icons(); menus(); } else if (!STORE) { checkSelf(); renewed().catch(() => {}); }
// A setting changed in a private window also counts here, and the other way round. Rules and page scripts are shared already.
let soon; onCfg(() => { forgetHide(); clearTimeout(soon); soon = setTimeout(() => { icons(); applyPrivacy(); timers(); }, 200); });

const page = {
  async get(m) { return { cfg: await getCfg(), info: await data('data/groups.json'), dyn: await (async () => { const dyn = await saved('dyn'); return dyn && { time: dyn.time, lines: dyn.lines }; })(), version: chrome.runtime.getManifest().version, news: STORE ? '' : await news(), full: m.full ? await noRoom() : [], inc: STORE ? null : await incognito(), yt: await (async () => { const { r, ...s } = await ytState(); return s; })() }; },
  async set(m) {
    // No longer allowed: then what that site left behind goes too.
    if (Array.isArray(m.cfg.grabOk) && !PRIVATE) { const gone = (await getCfg()).grabOk.filter(x => !m.cfg.grabOk.includes(x)).map(x => x.split('/')[0]); if (gone.length) await forget(gone.flatMap(x => ['http://' + x, 'https://' + x])); }
    await change(c => { for (const [k, v] of Object.entries(m.cfg)) c[k] = k === 'yt' || k === 'groups' ? { ...c[k], ...v } : v; });
    const k = Object.keys(m.cfg);
    if (k.some(x => !['theme', 'accent', 'badge', 'lang', 'welcomed', 'noHits'].includes(x))) await applyAll(); else { if (k.includes('badge')) await icons(); if (k.includes('lang')) await menus(); }
    return getCfg();
  },
  ytNow: () => checkYoutube(),
  newest: () => STORE ? null : checkVersion(false),
  async incognito(m) { if (STORE) return { inc: null }; if (m.on) { await startIncognito(); await applyAll(); } else await stopIncognito(afterIncognito); return { inc: await incognito() }; },
  async site(m) { await toggleSite(m.host, m.off); return getCfg(); },
  async tab(m) { return (await tab(m.id)) ?? null; },
  async pick(m) { await pick(m.id); },
  // Answer first: a question that gets no answer is asked again.
  restart() { setTimeout(restart, 50); },
  async stats() { await flush(); return saved('stats'); },
  async clearStats() { await flush(); await api.storage.local.remove('stats'); },
  filters: m => saveFilters(m.text),
  addList: m => addList(m.url),
  async toggleList(m) { await change(c => { const l = c.lists.find(x => x.url === m.url); if (l) l.on = m.on; }); await applyAll(); },
  removeList: m => removeList(m.url),
  update,
  async restore(m) {
    if (!m.cfg || typeof m.cfg !== 'object' || Array.isArray(m.cfg)) throw new Error('backup');
    // On, off and paused stay as they are now: a backup only brings back what you set up.
    const { filters, lists, on, pauseUntil, ...rest } = withDefaults(m.cfg);
    await change(c => { Object.assign(c, rest, { lists: [], welcomed: true }); });
    await saveFilters(filters);
    const failed = []; for (const l of lists) try { await addList(l.url); if (l.on === false) await change(c => { const x = c.lists.find(x => x.url === l.url); if (x) x.on = false; }); } catch { failed.push(l.url); }
    await applyAll(); return { failed };
  },
  async warned(m) { count(m.ad ? 'p' : 'm'); },
  // keep: the link or site you ticked "remember this" for. An IP grabber only gets your address after your yes.
  // Remembering writes all rules again. You do not have to wait for that.
  async chosen(m, s) { if (fake(m.host) || !await chosen(m.host, s.tab.id)) return false; await allowOnce(m.host, s.tab.id, m.origin, true); return true; },
  async anyway(m, s) { await allowOnce(m.host, s.tab.id, m.keep ? '' : m.origin, m.ad); if (m.keep && m.fake) await change(c => { if (!c.fakeOk.includes(m.keep)) c.fakeOk.push(m.keep); }); else if (m.keep) remember(m.keep, true).catch(() => {}); },
  async refuse(m) { await remember(m.keep, false); },
};
const noHitsHere = async () => (await api.storage.session.get('noHits')).noHits ?? [];
// Messages from a web page's scripts: only these, and only about the page itself.
const content = {
  generic, procedural: (m, s) => procedural(s),
  async insertCSS(m, s) { await insert(s, String(m.css)); },
  async removeCSS(m, s) { await api.scripting.removeCSS({ target: { tabId: s.tab.id, frameIds: [s.frameId] }, css: String(m.css), origin: 'USER' }).catch(() => {}); },
  async hide(m) { const line = String(m.line).replace(/[\r\n]/g, ' '); if (!/^[^#\s]+##[^+^]/.test(line)) throw new Error('line'); await saveFilters(old => old.split('\n').includes(line.trim()) ? old : (old.trimEnd() + '\n' + line).trim() + '\n'); },
  // A site you no longer want between your search results. From a private window that is known until the browser closes and never saved.
  async noHit(m, s) { const h = cleanHost(String(m.host ?? '')); if (!h.includes('.') || !engine(hostOf(s.url ?? ''))) return { ok: false }; const put = l => [...l.filter(x => x !== h), ...(m.on ? [h] : [])];
    if (s.tab.incognito) await api.storage.session.set({ noHits: put(await noHitsHere()) }); else await change(c => { c.noHits = put(c.noHits); }); return { ok: true };
  },
  noHits: async (m, s) => s.tab.incognito ? await noHitsHere() : [],
  async sponsor(m, s) { const n = Math.min(3600, Math.max(0, Math.round(+m.sec || 0))); count('s', n); const t = await tab(s.tab.id); if (t) t.skipped += n; },
  async consentOn(m, x) { const c = await getCfg(); return { on: isOn(c) && c.cookies && !inList(hostOf(x.tab.url ?? ''), [...c.off, ...c.soft]) }; },
  async refused(m, x) { refused(x); },
  async popup(m, s) { await openPopup(s.tab, m.always === true); },
  place: (m, s) => askPlace(s),
  async where(m, s) { await answer(m, s); },
  async adskip() { count('y'); },
  first: (m, s) => firstLook(m.empty, s), paste: pasteAsk, pasted, openLink, async closed() {},
  async found(m, s) { const t = await tab(s.tab.id); if (t && !s.frameId) t.found = m.n === null ? undefined : { n: +m.n || 0, off: CATS.filter(c => m.off?.includes?.(c)) }; },
  async segments(m) {
    const c = await getCfg(); if (!isOn(c) || !c.yt.sponsor || !/^[0-9a-f]{4}$/.test(m.prefix)) return [];
    const r = await fetch(`https://sponsor.ajay.app/api/skipSegments/${m.prefix}?categories=${encodeURIComponent(JSON.stringify(CATS))}&actionTypes=${encodeURIComponent('["skip"]')}`, { credentials: 'omit' }).catch(() => null);
    // Nothing known is an answer (404), no answer is not: then the page asks again.
    return r?.ok ? r.json().catch(() => null) : r?.status === 404 ? [] : null;
  },
  async yt() { const c = await getCfg(), { r, t, calm } = await ytState(); return { on: isOn(c) && c.yt.on, nl: isNl(c), ...c.yt, channels: c.channels, rules: { r, t, calm } }; },
  async trouble(m) { return m.why === 'ad' || m.why === 'stuck' ? trouble(m.why) : {}; },
  async fine() { await fine(); },
};
api.runtime.onMessage.addListener((m, s, reply) => {
  if (s.id !== chrome.runtime.id || m?.to === 'compile') return;
  if (m?.what === 'compile-job') { reply(takeJob()); return; }
  if (isConsent(m)) { consent(m, s); return; }
  const mine = s.url?.startsWith(chrome.runtime.getURL('')), fn = mine ? page[m?.what] : s.tab ? content[m?.what] : null;
  if (!Object.hasOwn(mine ? page : content, m?.what ?? '') || !fn) return;
  Promise.resolve().then(() => fn(m, s)).then(r => reply(r ?? {}), e => reply({ error: String(e?.message ?? e) }));
  return true;
});
