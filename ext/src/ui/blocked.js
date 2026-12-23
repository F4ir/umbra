import { hostOf } from '../../lib/shared.js';
import { t } from '../../lib/i18n.js';
import { h, icon, look, send } from './base.js';
const back = () => { if (history.length > 1) history.back(); else chrome.tabs.getCurrent().then(x => chrome.tabs.remove(x.id)); };
// You opened an IP grabber anyway and it sends you on. Wait here until you say where to.
function next(url, from) {
  document.title = t.nextT;
  document.body.append(h('.warn', icon('warn'), h('h1', t.nextT), h('p', h('code', from), ' ', t.nextH, ' ', h('code', hostOf(url)), '.'), h('p', url.length > 160 ? url.slice(0, 160) + '...' : url), h('div',
    h('button.btn.go', { type: 'button', onclick: async () => { await send({ what: 'next' }); location.replace(url); } }, t.nextYes),
    h('button.btn', { type: 'button', onclick: back }, t.nextNo)), h('p', t.nextSure)));
}
(async () => {
  const url = location.hash.slice(1), host = hostOf(url), ad = location.search === '?ad', ip = location.search === '?ip', why = new URLSearchParams(location.search).get('maybe');
  look((await send({ what: 'get' })).cfg); const from = new URLSearchParams(location.search).get('next'); if (from) return next(url, from); const title = why ? t.mayT : ip ? t.ipT : ad ? t.adT : t.warnT; document.title = title;
  // A known grabber or unsafe site has links of many people, so there only this one link. Otherwise the whole site.
  const site = !!why || ad, tick = h('input', { type: 'checkbox' });
  const page = () => { const u = new URL(url); return u.hostname + u.pathname; };
  document.body.append(h('.warn', icon('warn'), h('h1', title), h('p', h('code', host), ' ', why ? t.mayH[why] ?? t.mayH.look : ip ? t.ipH : ad ? t.adH : t.warnH), h('div',
    h('button.btn.go', { type: 'button', onclick: back }, t.back),
    h('button.btn', { type: 'button', disabled: !host, onclick: async () => { await send({ what: 'anyway', host, keep: tick.checked ? (site ? host : page()) : '', hold: (ip || !!why) && !tick.checked }); location.replace(url); } }, t.anyway)),
    h('label.tick', tick, site ? t.keepSite : t.keepPage), why || ip ? h('p', why ? t.maySure : t.ipAny) : ''));
  send({ what: 'warned', ad }).catch(() => {});
})();
