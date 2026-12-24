// A page wanted to put a command on your clipboard, see content/paste.js. You decide.
import { api, hostOf, inList, isNl, isOn, noWww } from '../../lib/shared.js';
import { applyScripts } from './scripts.js';
import { change, getCfg } from './state.js';
import { count } from './tabs.js';
import { toast } from './toast.js';
const T = {
  nl: ['Pas op: deze site wil je iets laten plakken', 'Dit is een opdracht die iets van internet haalt en op je pc uitvoert. Vraagt de site om Windows + R of plakken in een zwart venster? Doe dat niet, zo krijg je een virus. Umbra heeft het niet gekopieerd.', 'Niet kopiëren', 'Toch kopiëren', 'Altijd op deze site', 'Sluiten'],
  en: ['Careful: this site wants you to paste something', 'This is a command that gets something from the internet and runs it on your computer. Does the site ask for Windows + R, or to paste it in a black window? Do not do that, it is how you get a virus. Umbra did not copy it.', 'Do not copy', 'Copy anyway', 'Always on this site', 'Close'],
};
const open = new Map();
export async function pasteAsk(m, s) {
  const c = await getCfg(), tab = s.tab, host = noWww(hostOf(tab.url ?? '')), text = String(m.text ?? ''); if (!isOn(c) || !c.paste || !text || inList(host, [...c.off, ...c.soft, ...c.pasteOk])) return;
  // A page that keeps on trying gets one message, not a new one every time.
  const old = open.get(tab.id); if (old && old.host === host && Date.now() - old.time < (old.shut ? 3000 : 30000)) return;
  open.set(tab.id, { host, time: Date.now() }); count('m');
  const t = isNl(c) ? T.nl : T.en, say = yes => ({ what: 'pasted', yes, host }), cut = text.replace(/\s+/g, ' ').trim();
  await toast(tab.id, { title: t[0], host, text: t[1], code: cut.length > 160 ? cut.slice(0, 160) + '…' : cut, copy: text, buttons: [[t[2], 'go', say(false)], [t[3], 'no', say(true)], [t[4], 'bare', say('always')]], cross: say(false), crossLabel: t[5], gone: say(null), ms: 60000 });
}
export async function pasted(m, s) {
  const old = open.get(s.tab.id); if (old) { old.shut = true; old.time = Date.now(); }
  const host = noWww(hostOf(s.tab.url ?? '')); if (m.yes !== 'always' || !host || host !== m.host) return;
  await change(c => { if (!c.pasteOk.includes(host)) c.pasteOk.push(host); }); await applyScripts();
}
api.tabs.onRemoved.addListener(id => open.delete(id));
// On a new page the old message is gone too.
api.webNavigation.onCommitted.addListener(d => { if (d.frameId === 0) open.delete(d.tabId); });
