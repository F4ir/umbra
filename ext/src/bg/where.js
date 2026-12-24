// A site wants to know where you are. It gets nothing until you say yes.
import { api, hostOf, inList, isNl, isOn, noWww } from '../../lib/shared.js';
import { HOOK, isPlace, LOOKUP } from '../../lib/where.js';
import { applyRules, lookupForNow } from './rules.js';
import { applyScripts } from './scripts.js';
import { change, getCfg } from './state.js';
import { toast } from './toast.js';
const T = {
  nl: { geo: ['Deze site wil je locatie weten', ''], ip: ['Deze site zoekt je IP-adres op', 'Dat doen IP-grabbers, maar ook gewone sites die je land willen weten. Umbra hield het tegen.'], hook: ['Misschien een IP-grabber', 'Deze site wil iets naar iemands chat sturen. Zo werken veel IP-grabbers, maar het kan ook een contactformulier zijn. Umbra hield het tegen.'], yes: 'Toestaan', no: 'Niet toestaan', x: 'Sluiten, niet toestaan' },
  en: { geo: ['This site wants to know your location', ''], ip: ['This site is looking up your IP address', 'IP grabbers do that, but so do normal sites that want to know your country. Umbra stopped it.'], hook: ['Possibly an IP grabber', 'This site wants to send something to somebody\'s chat. Many IP grabbers work like that, but it can also be a contact form. Umbra stopped it.'], yes: 'Allow', no: 'Do not allow', x: 'Close, do not allow' },
};
const waiting = new Map(), quiet = new Map();
// Answers from private windows. In the memory of the browser only, gone when it closes.
const secret = async () => (await api.storage.session.get('where')).where ?? {};
const open = (c, url, host) => !c.loc || !isOn(c) || !host || inList(host, [...c.off, ...c.soft, ...c.locYes]) || isPlace(url, host);
function ask(tab, host, kind, c) {
  const old = waiting.get(tab.id); if (old?.host === host) return old.p; old?.done(false);
  const w = { host, kind }; w.p = new Promise(y => { w.done = v => { clearTimeout(w.t); if (waiting.get(tab.id) === w) waiting.delete(tab.id); y(v); }; }); waiting.set(tab.id, w); w.t = setTimeout(() => w.done(false), 28000);
  const t = isNl(c) ? T.nl : T.en, m = yes => ({ what: 'where', yes, host });
  toast(tab.id, { title: t[kind][0], host, text: t[kind][1], buttons: [[t.yes, 'go', m(true)], [t.no, 'no', m(false)]], cross: m(false), crossLabel: t.x, gone: m(null), ms: 20000 }).then(ok => { if (!ok) w.done(false); });
  return w.p;
}
// Yes and no are remembered. No answer counts as no for now, and Umbra asks again another time.
export async function answer(m, s) {
  const w = waiting.get(s.tab.id), host = noWww(hostOf(s.tab.url ?? '')); if (!w || w.host !== m.host || host !== m.host) return;
  if (m.yes === null) { if (quiet.size > 500) quiet.clear(); quiet.set(host, Date.now()); w.done(false); return; }
  if (s.tab.incognito) { const all = Object.entries(await secret()).filter(x => x[0] !== host).slice(-200); await api.storage.session.set({ where: Object.fromEntries([...all, [host, m.yes === true]]) }); if (m.yes && w.kind !== 'geo') await lookupForNow(host); w.done(m.yes === true); if (m.yes && w.kind !== 'geo') api.tabs.reload(s.tab.id); return; }
  await change(c => { for (const k of ['locYes', 'locNo']) c[k] = c[k].filter(h => h !== host); c[m.yes ? 'locYes' : 'locNo'].push(host); });
  await Promise.all([applyRules(), applyScripts()]); w.done(m.yes === true);
  if (m.yes && w.kind !== 'geo') api.tabs.reload(s.tab.id);
}
export async function askPlace(s) {
  const c = await getCfg(), url = s.tab.url ?? '', host = noWww(hostOf(url));
  if (open(c, url, host)) return { go: true };
  const mine = s.tab.incognito ? (await secret())[host] : undefined; if (mine !== undefined) return { go: mine };
  return { go: !inList(host, c.locNo) && await ask(s.tab, host, 'geo', c) };
}
const hook = new RegExp(HOOK);
export async function stopped(d) {
  const kind = hook.test(d.url) ? 'hook' : inList(hostOf(d.url), LOOKUP) ? 'ip' : ''; if (!kind || d.tabId < 0) return;
  const c = await getCfg(), tab = await api.tabs.get(d.tabId).catch(() => null), url = tab?.url ?? '', host = noWww(hostOf(url));
  if (!tab || open(c, url, host) || inList(host, c.locNo) || Date.now() - (quiet.get(host) ?? 0) < 6e5) return;
  if (tab.incognito && (await secret())[host] !== undefined) return;
  ask(tab, host, kind, c);
}
