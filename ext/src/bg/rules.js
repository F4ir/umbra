// Network rules: which lists are on, sites where Umbra is off, unsafe sites, own rules.
import { api, hostOf, isOn, PRIVATE } from '../../lib/shared.js';
import { GRAB_NAME, hidden, HOME, maybe, SPY } from '../../lib/grab.js';
import { ASK, PLACES } from '../../lib/where.js';
import { data, getCfg, groupOn, serial } from './state.js';
import { saved } from './saved.js';
const SEARCH = [...'com nl be de fr es it pl pt co.uk com.tr at ch'.split(' ').map(x => 'google.' + x), 'bing.com', 'duckduckgo.com', 'startpage.com', 'ecosia.org', 'qwant.com', 'search.brave.com', 'search.yahoo.com'];
const dnr = api.declarativeNetRequest;
// REST: everything but the page itself. Not a list of kinds: every browser has its own, and one that is missing would slip through.
const TOP = 2000000, REST = { excludedResourceTypes: ['main_frame'] };

export const applyRules = serial(async () => {
  const c = await getCfg(), { groups } = await data('data/groups.json'), on = isOn(c);
  const want = new Set(on ? groups.filter(g => groupOn(c, g)).map(g => g.id) : []);
  const have = new Set(await dnr.getEnabledRulesets());
  const enableRulesetIds = [...want].filter(x => !have.has(x)), disableRulesetIds = [...have].filter(x => !want.has(x));
  // All extensions together share one amount of rules. Did another ad blocker take it all, then as many lists as still fit, and everything below goes on.
  if (enableRulesetIds.length || disableRulesetIds.length) await dnr.updateEnabledRulesets({ enableRulesetIds, disableRulesetIds }).catch(async () => {
    await dnr.updateEnabledRulesets({ disableRulesetIds }).catch(() => {}); for (const x of enableRulesetIds) await dnr.updateEnabledRulesets({ enableRulesetIds: [x] }).catch(() => {});
  });

  const rules = []; let id = 1; const sites = c.grabOk.filter(x => !x.includes('/')), pages = c.grabOk.filter(x => x.includes('/'));
  const add = r => rules.push({ id: id++, ...r });
  if (on) {
    const off = [...c.off, ...(c.yt.on ? [] : ['youtube.com', 'youtube-nocookie.com'])];
    if (off.length) add({ priority: TOP, action: { type: 'allowAllRequests' }, condition: { requestDomains: off, resourceTypes: ['main_frame'] } });
    if (c.channels.length) add({ priority: TOP, action: { type: 'allowAllRequests' }, condition: { urlFilter: '||youtube.com/*umbra=off', resourceTypes: ['main_frame'] } });
    if (c.gpc) add({ priority: 1, action: { type: 'modifyHeaders', requestHeaders: [{ header: 'Sec-GPC', operation: 'set', value: '1' }] }, condition: { resourceTypes: ['main_frame', 'sub_frame', 'xmlhttprequest', 'script', 'image', 'ping', 'other'] } });
    // Links you ticked "do not warn again" for. Only that one link, not the rest of the site.
    for (const x of pages) for (const what of /[*|^]/.test(x) ? [{ regexFilter: '^https?://' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([?].*)?$' }] : [{ urlFilter: '||' + x + '|' }, { urlFilter: '||' + x + '?' }]) add({ priority: 115, action: { type: 'allow' }, condition: { ...what, isUrlFilterCaseSensitive: true, resourceTypes: ['main_frame'] } });
    const dyn = await saved('dyn');
    if (want.has('malware') && c.warn) {
      const hosts = dyn?.docs ?? (await data('data/hosts.txt')).split('\n');
      if (hosts.length) add({ priority: 100, action: { type: 'redirect', redirect: { regexSubstitution: chrome.runtime.getURL('blocked.html') + '#\\0' } }, condition: { regexFilter: '^https?://.*', requestDomains: hosts, resourceTypes: ['main_frame'] } });
    }
    // IP grabbers: stopped before anything is sent, so they never see your address. Also as a hidden picture on another site.
    if (c.grab) {
      const hosts = [...new Set([...(await data('data/grab.txt')).split('\n'), ...(dyn?.grab ?? [])])], to = { type: 'redirect', redirect: { regexSubstitution: chrome.runtime.getURL('blocked.html') + '?ip#\\0' } }, name = GRAB_NAME + '.*';
      add({ priority: 110, action: to, condition: { regexFilter: '^https?://.*', requestDomains: hosts, resourceTypes: ['main_frame'] } });
      add({ priority: 110, action: to, condition: { regexFilter: name, resourceTypes: ['main_frame'] } });
      add({ priority: 110, action: { type: 'block' }, condition: { requestDomains: [...hosts, ...SPY], domainType: 'thirdParty', ...REST } });
      add({ priority: 110, action: { type: 'block' }, condition: { regexFilter: name, domainType: 'thirdParty', ...REST } });
      for (const r of maybe(chrome.runtime.getURL('blocked.html'))) add({ priority: 80, ...r, condition: { ...r.condition, ...(sites.length ? { excludedRequestDomains: sites } : {}) } });
      for (const r of hidden(c.soft, sites)) add({ priority: 1, ...r });
      add({ priority: 81, action: { type: 'allow' }, condition: { regexFilter: HOME, resourceTypes: ['main_frame'] } });
    }
    // Looking up your IP address: not without asking, see where.js.
    if (c.loc) {
      const not = [...PLACES, ...c.soft, ...c.locYes];
      for (const what of ASK) add({ priority: 111, action: { type: 'block' }, condition: { ...what, domainType: 'thirdParty', excludedInitiatorDomains: [...not, 'discord.com', 'telegram.org'], ...REST } });
      // Yes means yes, also when one of the filter lists would stop it.
      if (c.locYes.length) for (const what of ASK) add({ priority: 112, action: { type: 'allow' }, condition: { ...what, initiatorDomains: c.locYes, ...REST } });
    }
    const { regex, popup } = await data('data/net.json');
    // The tab itself is sent to an advertising network, directly or through a detour. Not the "privacy" group: shops use those links.
    if (c.popups) {
      const live = Object.entries(popup).filter(([g]) => want.has(g) && g !== 'privacy' && g !== 'malware').map(([, v]) => v), pass = live.flatMap(v => v.allow), from = [...c.off, ...c.soft], ads = [...new Set(live.flatMap(v => v.block))];
      if (ads.length) add({ priority: 90, action: { type: 'redirect', redirect: { regexSubstitution: chrome.runtime.getURL('blocked.html') + '?ad#\\0' } }, condition: { regexFilter: '^https?://.*', requestDomains: ads, ...(pass.length || sites.length ? { excludedRequestDomains: [...pass, ...sites] } : {}), ...(from.length ? { excludedInitiatorDomains: from } : {}), ...(FIREFOX ? {} : { domainType: 'thirdParty' }), resourceTypes: ['main_frame'] } });
      if (sites.length) add({ priority: 60, action: { type: 'allow' }, condition: { requestDomains: sites, initiatorDomains: sites, ...REST } });
      // A search result you click is your own choice too. With a question mark in the address it may be an ad between the results.
      if (ads.length) add({ priority: 91, action: { type: 'allow' }, condition: { regexFilter: '^https?://[^/?#]+/[^?]*$', requestDomains: ads, initiatorDomains: SEARCH, excludedInitiatorDomains: ['mail.google.com', 'docs.google.com', 'sites.google.com', 'groups.google.com', 'drive.google.com'], resourceTypes: ['main_frame'] } });
    }
    const extra = [...Object.entries(regex).filter(([g]) => want.has(g)).flatMap(([, r]) => r), ...(dyn?.parts ?? []).filter(p => partOn(c, want, p)).flatMap(p => p.kind === 'custom' ? p.rules.map(r => ({ ...r, priority: (r.priority ?? 1) + 100 })) : p.rules)];
    const safe = r => r.action.type === 'block' || r.action.type === 'allow' || r.action.type === 'allowAllRequests';
    let unsafe = 0, rx = 0;
    for (const r of extra) {
      if (rules.length > 29000) continue;
      if (r.condition.regexFilter && ++rx > 950) continue;
      if (!safe(r) && ++unsafe > 4900) continue;
      const { id: _, ...rest } = r; add(rest);
    }
  }
  const old = (await dnr.getDynamicRules()).map(r => r.id);
  // One rule the browser refuses must not break the rest, and may not leave you without rules in the meantime. So ask first, and only then swap.
  const fits = await Promise.all(rules.map(r => !r.condition.regexFilter || dnr.isRegexSupported({ regex: r.condition.regexFilter, isCaseSensitive: !!r.condition.isUrlFilterCaseSensitive }).then(x => x.isSupported)));
  const good = rules.filter((r, i) => fits[i]);
  try { await dnr.updateDynamicRules({ removeRuleIds: old, addRules: good }); }
  catch {
    // Still one that does not fit: halve until only that one is left out.
    await dnr.updateDynamicRules({ removeRuleIds: old, addRules: [] });
    const put = async part => { try { await dnr.updateDynamicRules({ addRules: part }); } catch { if (part.length > 1) { const n = part.length >> 1; await put(part.slice(0, n)); await put(part.slice(n)); } } };
    await put(good);
  }
});
// Lists you want but that did not fit. Just after the start they may simply not be on yet, so then try first.
const missing = async () => { const c = await getCfg(), { groups } = await data('data/groups.json'), have = new Set(await dnr.getEnabledRulesets()); return isOn(c) ? groups.filter(g => groupOn(c, g) && !have.has(g.id)).map(g => g.id) : []; };
export const noRoom = async () => { if (!(await missing()).length) return []; await applyRules().catch(() => {}); return missing(); };
export const partOn = (c, want, p) => p.kind === 'custom' || (p.kind === 'list' ? c.lists.some(l => l.url === p.url && l.on) : want.has(p.id));

// Many companies and shops are on the ad list because other sites send you there. If you go there yourself, by typing it, with a bookmark or by loading it again, then it is just a site. The browser tells how a tab got somewhere, a page cannot fake that.
const trip = new Map(), SELF = ['typed', 'auto_bookmark', 'generated', 'keyword', 'reload'];
export async function chosen(host, tab) {
  let x; for (let i = 0; i < 12 && !(x = trip.get(tab))?.to?.startsWith(chrome.runtime.getURL('blocked.html')); i++) { x = null; await new Promise(y => setTimeout(y, 25)); }
  if (!x || !host || hostOf(x.from) !== host || x.how.includes('client_redirect')) return false;
  const { picked = [] } = await api.storage.session.get('picked'); if (!SELF.includes(x.type) && !(x.how.includes('forward_back') && picked.includes(host))) return false;
  if (!picked.includes(host)) await api.storage.session.set({ picked: [...picked, host].slice(-100) }); return true;
}

// "Allow" or "Open anyway" on the warning page: this once, in this tab. As soon as the tab is somewhere else, the warning is back.
const ofTab = async tab => (await dnr.getSessionRules()).filter(r => r.condition.tabIds?.includes(tab));
export const allowed = async (host, tab) => (await ofTab(tab)).some(r => r.priority === TOP && r.condition.requestDomains?.includes(host));
const drop = async rules => { if (rules.length) { await dnr.updateSessionRules({ removeRuleIds: rules.map(r => r.id) }); await tidy(rules.map(r => r.condition.requestDomains[0])); } };
// A site you let through once can leave a service worker in your browser. That answers by itself the next time, and then no rule gets to see it. So it goes when you leave, or at the next start. A private window forgets everything by itself.
let tidying = Promise.resolve(); const once = fn => tidying = tidying.catch(() => {}).then(async () => { const old = await saved('once') ?? [], now = await fn(old); if (now) await (now.length ? api.storage.local.set({ once: now }) : api.storage.local.remove('once')); });
export const forget = async origins => { if (STORE) return; const hosts = [...new Set(origins.map(hostOf))].filter(Boolean); if (hosts.length) await api.browsingData.remove(FIREFOX ? { hostnames: hosts } : { origins }, { serviceWorkers: true, ...(FIREFOX ? {} : { cacheStorage: true }) }).catch(() => {}); };
export const tidy = hosts => PRIVATE ? undefined : once(async old => { const go = hosts ? old.filter(x => hosts.includes(hostOf(x))) : old; if (!go.length) return; await forget(go); return old.filter(x => !go.includes(x)); });
// One at a time, otherwise two answers at the same moment take the same number.
let line = Promise.resolve(); const forNow = make => line = line.catch(() => {}).then(async () => { const n = Math.max(0, ...(await dnr.getSessionRules()).map(r => r.id)); await dnr.updateSessionRules({ addRules: make.map((r, i) => ({ id: n + 1 + i, ...r })) }); });
export async function allowOnce(host, tab, origin, ad) {
  await drop(await ofTab(tab)); if (!PRIVATE && hostOf(origin)) await once(old => [...new Set([...old, origin])].slice(-200)); await forNow([{ priority: TOP, action: { type: 'allow' }, condition: { requestDomains: [host], tabIds: [tab], resourceTypes: ['main_frame'] } },
    // A site on the ad list also needs its own pictures and style. Above the lists, below unsafe sites and grabbers.
    ...(ad ? [{ priority: 60, action: { type: 'allow' }, condition: { requestDomains: [host], initiatorDomains: [host], tabIds: [tab], ...REST } }] : [])]);
}
// A yes in a private window: until the browser closes, and written down nowhere.
export const lookupForNow = host => forNow(ASK.map(what => ({ priority: 112, action: { type: 'allow' }, condition: { ...what, initiatorDomains: [host], ...REST } })));
export function watchOnce() {
  api.webNavigation.onBeforeNavigate.addListener(d => { if (d.frameId === 0) trip.set(d.tabId, { from: d.url }); });
  api.webNavigation.onCommitted.addListener(d => { if (d.frameId) return; const x = trip.get(d.tabId); trip.set(d.tabId, { from: x && !x.to ? x.from : d.url, to: d.url, type: d.transitionType, how: d.transitionQualifiers ?? [] }); });
  api.webNavigation.onCommitted.addListener(async d => { if (d.frameId === 0) await drop((await ofTab(d.tabId)).filter(r => r.condition.requestDomains[0] !== hostOf(d.url))); });
  api.tabs.onRemoved.addListener(async id => { trip.delete(id); drop(await ofTab(id)); });
}
