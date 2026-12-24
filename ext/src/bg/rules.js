// Network rules: which lists are on, sites where Umbra is off, unsafe sites, own rules.
import { api, hostOf, isOn } from '../../lib/shared.js';
import { GRAB_NAME, HOME, maybe, SPY } from '../../lib/grab.js';
import { ASK, PLACES } from '../../lib/where.js';
import { data, getCfg, groupOn, serial } from './state.js';
const dnr = api.declarativeNetRequest;
// REST: everything but the page itself. Not a list of kinds: every browser has its own, and one that is missing would slip through.
const TOP = 2000000, REST = { excludedResourceTypes: ['main_frame'] };

export const applyRules = serial(async () => {
  const c = await getCfg(), { groups } = await data('data/groups.json'), on = isOn(c);
  const want = new Set(on ? groups.filter(g => groupOn(c, g)).map(g => g.id) : []);
  const have = new Set(await dnr.getEnabledRulesets());
  const enableRulesetIds = [...want].filter(x => !have.has(x)), disableRulesetIds = [...have].filter(x => !want.has(x));
  if (enableRulesetIds.length || disableRulesetIds.length) await dnr.updateEnabledRulesets({ enableRulesetIds, disableRulesetIds });

  const rules = []; let id = 1; const sites = c.grabOk.filter(x => !x.includes('/')), pages = c.grabOk.filter(x => x.includes('/'));
  const add = r => rules.push({ id: id++, ...r });
  if (on) {
    const off = [...c.off, ...(c.yt.on ? [] : ['youtube.com', 'youtube-nocookie.com'])];
    if (off.length) add({ priority: TOP, action: { type: 'allowAllRequests' }, condition: { requestDomains: off, resourceTypes: ['main_frame'] } });
    if (c.channels.length) add({ priority: TOP, action: { type: 'allowAllRequests' }, condition: { urlFilter: '||youtube.com/*umbra=off', resourceTypes: ['main_frame'] } });
    if (c.gpc) add({ priority: 1, action: { type: 'modifyHeaders', requestHeaders: [{ header: 'Sec-GPC', operation: 'set', value: '1' }] }, condition: { resourceTypes: ['main_frame', 'sub_frame', 'xmlhttprequest', 'script', 'image', 'ping', 'other'] } });
    // Links you ticked "do not warn again" for. Only that one link, not the rest of the site.
    for (const x of pages) for (const what of /[*|^]/.test(x) ? [{ regexFilter: '^https?://' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([?].*)?$' }] : [{ urlFilter: '||' + x + '|' }, { urlFilter: '||' + x + '?' }]) add({ priority: 115, action: { type: 'allow' }, condition: { ...what, isUrlFilterCaseSensitive: true, resourceTypes: ['main_frame'] } });
    const { dyn } = await api.storage.local.get('dyn');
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
      if (ads.length) add({ priority: 90, action: { type: 'redirect', redirect: { regexSubstitution: chrome.runtime.getURL('blocked.html') + '?ad#\\0' } }, condition: { regexFilter: '^https?://.*', requestDomains: ads, ...(pass.length || sites.length ? { excludedRequestDomains: [...pass, ...sites] } : {}), ...(from.length ? { excludedInitiatorDomains: from } : {}), resourceTypes: ['main_frame'] } });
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
export const partOn = (c, want, p) => p.kind === 'custom' || (p.kind === 'list' ? c.lists.some(l => l.url === p.url && l.on) : want.has(p.id));

// "Allow" or "Open anyway" on the warning page: this once, in this tab. As soon as the tab is somewhere else, the warning is back.
const ofTab = async tab => (await dnr.getSessionRules()).filter(r => r.condition.tabIds?.includes(tab));
const drop = async rules => { if (rules.length) await dnr.updateSessionRules({ removeRuleIds: rules.map(r => r.id) }); };
// One at a time, otherwise two answers at the same moment take the same number.
let line = Promise.resolve(); const forNow = make => line = line.catch(() => {}).then(async () => { const n = Math.max(0, ...(await dnr.getSessionRules()).map(r => r.id)); await dnr.updateSessionRules({ addRules: make.map((r, i) => ({ id: n + 1 + i, ...r })) }); });
export async function allowOnce(host, tab) {
  await drop(await ofTab(tab)); await forNow([{ priority: TOP, action: { type: 'allow' }, condition: { requestDomains: [host], tabIds: [tab], resourceTypes: ['main_frame'] } }]);
}
// A yes in a private window: until the browser closes, and written down nowhere.
export const lookupForNow = host => forNow(ASK.map(what => ({ priority: 112, action: { type: 'allow' }, condition: { ...what, initiatorDomains: [host], ...REST } })));
export function watchOnce() {
  api.webNavigation.onCommitted.addListener(async d => { if (d.frameId === 0) await drop((await ofTab(d.tabId)).filter(r => r.condition.requestDomains[0] !== hostOf(d.url))); });
  api.tabs.onRemoved.addListener(async id => drop(await ofTab(id)));
}
