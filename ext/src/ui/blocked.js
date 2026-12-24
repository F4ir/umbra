import { hostOf, inList } from '../../lib/shared.js';
import { t } from '../../lib/i18n.js';
import { h, icon, look, send } from './base.js';
import { unmask } from './unmask.js';
const back = () => { if (history.length > 1) history.back(); else chrome.tabs.getCurrent().then(x => chrome.tabs.remove(x.id)); };
// Only as a page of its own. Inside another site somebody could make you press these buttons.
if (self === top) (async () => {
  const url = location.hash.slice(1), host = hostOf(url), ad = location.search === '?ad', ip = location.search === '?ip', why = new URLSearchParams(location.search).get('maybe');
  const { cfg } = await send({ what: 'get' }); look(cfg); const title = why ? t.mayT : ip ? t.ipT : ad ? t.adT : t.warnT; document.title = title;
  // A known grabber or unsafe site has links of many people, so there only this one link. Otherwise the whole site.
  const site = !!why || ad, tick = h('input', { type: 'checkbox' }), page = () => { const u = new URL(url); return u.hostname + u.pathname; }, key = !host ? '' : site ? host : page();
  const open = async () => { await send({ what: 'anyway', host, keep: tick.checked ? key : '' }); location.replace(url); };
  const say = h('p', { role: 'status' }), btn = (text, onclick, x = '') => h('button.btn' + x, { type: 'button', onclick, disabled: !host && onclick !== back }, text);
  if (ip || why) {
    // It has not seen your address yet, and only gets it after "Allow". "Do not allow" still brings you where the link goes.
    const around = async () => {
      for (const b of box.querySelectorAll('button:not(.bare)')) b.disabled = true; say.textContent = t.goBusy;
      if (tick.checked) await send({ what: 'refuse', keep: key }); const r = await unmask(url); if (r.to) { say.textContent = t.goTo + ' ' + hostOf(r.to); return location.replace(r.to); }
      for (const b of box.querySelectorAll('button')) b.disabled = false; say.textContent = r.why === 'stays' ? t.goStays : t.goDown;
    };
    const box = h('div', btn(t.ipNo, around, '.go'), btn(t.ipYes, open), btn(t.back, back, '.bare')); say.textContent = t.goHow;
    document.body.append(h('.warn', icon('warn'), h('h1', title), h('p', h('code', host), ' ', why ? t.mayH[why] ?? t.mayH.look : t.ipH), h('h2', t.ipAsk), box, h('label.tick', tick, site ? t.remSite : t.remPage), say, why ? h('p', t.maySure) : ''));
    if (host && (cfg.grabNo.includes(page()) || inList(host, cfg.grabNo))) around();
  } else document.body.append(h('.warn', icon('warn'), h('h1', title), h('p', h('code', host), ' ', ad ? t.adH : t.warnH), h('div', btn(t.back, back, '.go'), btn(t.anyway, open)), h('label.tick', tick, site ? t.keepSite : t.keepPage)));
  send({ what: 'warned', ad }).catch(() => {});
})();
