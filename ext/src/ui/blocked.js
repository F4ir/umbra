import { hostOf } from '../../lib/shared.js';
import { t } from '../../lib/i18n.js';
import { h, icon, look, send } from './base.js';
(async () => {
  const url = location.hash.slice(1), host = hostOf(url), ad = location.search === '?ad', ip = location.search === '?ip', title = ip ? t.ipT : ad ? t.adT : t.warnT;
  look((await send({ what: 'get' })).cfg); document.title = title;
  document.body.append(h('.warn', icon('warn'), h('h1', title), h('p', h('code', host), ' ', ip ? t.ipH : ad ? t.adH : t.warnH), h('div',
    h('button.btn.go', { type: 'button', onclick: () => { if (history.length > 1) history.back(); else chrome.tabs.getCurrent().then(x => chrome.tabs.remove(x.id)); } }, t.back),
    h('button.btn', { type: 'button', title: t.anywayH, disabled: !host, onclick: async () => { await send({ what: 'anyway', host }); location.replace(url); } }, t.anyway)), h('p', ip ? t.ipAny : t.anywayH)));
  send({ what: 'warned', ad }).catch(() => {});
})();
