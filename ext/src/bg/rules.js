// Network rules: which lists are on, sites where Umbra is off, unsafe sites, own rules.
import { api, hostOf, isOn } from '../../lib/shared.js';
import { GRAB_NAME, HOME, maybe, SPY } from '../../lib/grab.js';
import { HOOK, LOOKUP, PLACES } from '../../lib/where.js';
import { data, getCfg, groupOn, serial } from './state.js';
const dnr = api.declarativeNetRequest;
const TOP = 2000000, REST = ['sub_frame', 'stylesheet', 'script', 'image', 'font', 'object', 'xmlhttprequest', 'ping', 'media', 'websocket', 'other'];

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
    for (const x of pages) add({ priority: 115, action: { type: 'allow' }, condition: { urlFilter: '||' + x.replace(/[|^]/g, '*') + (x.endsWith('/') ? '|' : '^'), isUrlFilterCaseSensitive: true, resourceTypes: ['main_frame'] } });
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
      add({ priority: 110, action: { type: 'block' }, condition: { requestDomains: [...hosts, ...SPY], domainType: 'thirdParty', resourceTypes: REST } });
      add({ priority: 110, action: { type: 'block' }, condition: { regexFilter: name, domainType: 'thirdParty', resourceTypes: REST } });
      for (const r of maybe(chrome.runtime.getURL('blocked.html'))) add({ priority: 80, ...r, condition: { ...r.condition, ...(sites.length ? { excludedRequestDomains: sites } : {}) } });
      add({ priority: 81, action: { type: 'allow' }, condition: { regexFilter: HOME, resourceTypes: ['main_frame'] } });
    }
    // Looking up your IP address: not without asking, see where.js.
    if (c.loc) {
      const not = [...PLACES, ...c.soft, ...c.locYes];
      add({ priority: 111, action: { type: 'block' }, condition: { requestDomains: LOOKUP, domainType: 'thirdParty', excludedInitiatorDomains: not, resourceTypes: REST } });
      add({ priority: 111, action: { type: 'block' }, condition: { regexFilter: HOOK, domainType: 'thirdParty', excludedInitiatorDomains: [...not, 'discord.com', 'telegram.org'], resourceTypes: REST } });
      // Yes means yes, also when one of the filter lists would stop it.
      if (c.locYes.length) for (const what of [{ requestDomains: LOOKUP }, { regexFilter: HOOK }]) add({ priority: 112, action: { type: 'allow' }, condition: { ...what, initiatorDomains: c.locYes, resourceTypes: REST } });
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
    const okRx = await Promise.all(extra.map(r => r.condition.regexFilter ? dnr.isRegexSupported({ regex: r.condition.regexFilter, isCaseSensitive: !!r.condition.isUrlFilterCaseSensitive }).then(x => x.isSupported) : true));
    for (const [i, r] of extra.entries()) {
      if (!okRx[i] || rules.length > 29000) continue;
      if (r.condition.regexFilter && ++rx > 950) continue;
      if (!safe(r) && ++unsafe > 4900) continue;
      const { id: _, ...rest } = r; add(rest);
    }
  }
  const old = (await dnr.getDynamicRules()).map(r => r.id);
  try { await dnr.updateDynamicRules({ removeRuleIds: old, addRules: rules }); }
  catch (e) {
    // One bad own rule must not break the rest: try them one by one.
    await dnr.updateDynamicRules({ removeRuleIds: old, addRules: [] });
    for (let i = 0; i < rules.length; i += 100) {
      const part = rules.slice(i, i + 100);
      try { await dnr.updateDynamicRules({ addRules: part }); } catch { for (const r of part) await dnr.updateDynamicRules({ addRules: [r] }).catch(() => {}); }
    }
  }
});
export const partOn = (c, want, p) => p.kind === 'custom' || (p.kind === 'list' ? c.lists.some(l => l.url === p.url && l.on) : want.has(p.id));

// "Open anyway" on the warning page: this once, in this tab. As soon as the tab is somewhere else, the warning is back.
// hold: an IP grabber may not send you on by itself. Where it wants to go is asked first, on blocked.html?next.
export async function allowOnce(host, tab, hold) {
  const have = await dnr.getSessionRules(), old = have.filter(r => !r.condition.tabIds || r.condition.tabIds.includes(tab)).map(r => r.id), id = Math.max(0, ...have.map(r => r.id)) + 1, here = { tabIds: [tab], resourceTypes: ['main_frame'] };
  await dnr.updateSessionRules({ removeRuleIds: old, addRules: [{ id, priority: TOP, action: { type: 'allow' }, condition: { ...here, requestDomains: [host] } },
    ...(hold ? [{ id: id + 1, priority: TOP, action: { type: 'redirect', redirect: { regexSubstitution: api.runtime.getURL('blocked.html') + '?next=' + encodeURIComponent(host) + '#\\0' } }, condition: { ...here, regexFilter: '^https?://.*', excludedRequestDomains: [host] } }] : [])] });
}
const ofTab = async tab => (await dnr.getSessionRules()).filter(r => r.condition.tabIds?.includes(tab)), away = async rules => { if (rules.length) await dnr.updateSessionRules({ removeRuleIds: rules.map(r => r.id) }); };
export const letGo = async tab => away(await ofTab(tab));
export function watchOnce() {
  const timers = new Map();
  api.webNavigation.onCommitted.addListener(async d => {
    if (d.frameId !== 0) return; clearTimeout(timers.get(d.tabId)); timers.delete(d.tabId); const rules = await ofTab(d.tabId); if (!rules.length) return;
    if (rules.find(r => r.condition.requestDomains)?.condition.requestDomains[0] !== hostOf(d.url)) return away(rules);
    // Still there after a while: then it is not a link that sends you on, and where you go next is your own choice.
    timers.set(d.tabId, setTimeout(async () => away((await ofTab(d.tabId)).filter(r => r.action.type === 'redirect')), 20000));
  });
  api.tabs.onRemoved.addListener(id => { clearTimeout(timers.get(id)); timers.delete(id); letGo(id); });
}
