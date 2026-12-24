import { hostOf, inList, withDefaults } from '../../lib/shared.js';
import { t } from '../../lib/i18n.js';
import { h, icon, look, send } from './base.js';
import { fake } from '../../lib/fake.js';
import { unmask } from '../../lib/unmask.js';
const wait = ms => new Promise(y => setTimeout(y, ms)), me = () => chrome.tabs.getCurrent(), still = async () => (await me()).status !== 'loading';
let left = false;
// Back to where you were. Is there nothing to go back to, then this tab closes, but never your last one.
const back = async () => {
  left = true; if (history.length > 1) { history.back(); await wait(700); if (!await still()) return; }
  const x = await me(); if ((await chrome.tabs.query({ windowId: x.windowId })).length < 2) await chrome.tabs.create({ windowId: x.windowId }); chrome.tabs.remove(x.id);
};
// A yes only counts after a quiet moment. Somebody could let you click a few times and make this page appear, or jump forward, under your mouse.
let last = performance.now(), before = last, down = -1e4; const calm = () => performance.now() - last > 700, now = () => { before = last; last = performance.now(); };
document.addEventListener('visibilitychange', now); addEventListener('click', e => { if (!e.target.closest?.('.tick')) now(); });
// Your own click on this window also gives it the focus, just before or just after. That is no jump.
addEventListener('focus', () => { if (performance.now() - down > 50) now(); }); addEventListener('pointerdown', () => { down = performance.now(); if (down - last < 30) last = before; }, true);
// Only as a page of its own. Inside another site somebody could make you press these buttons.
if (self === top) (async () => {
  const url = location.hash.slice(1), host = hostOf(url), ad = location.search === '?ad', ip = location.search === '?ip', why = new URLSearchParams(location.search).get('maybe');
  // Worked out here again: a page can make up any address for this one.
  const real = location.search === '?fake' ? fake(host) : '';
  const cfg = (await send({ what: 'get' }).catch(() => null))?.cfg ?? withDefaults(); look(cfg); const title = real ? t.fakeT : why ? t.mayT : ip ? t.ipT : ad ? t.adT : t.warnT; document.title = title;
  // A known grabber or unsafe site has links of many people, so there only this one link. Otherwise the whole site.
  const site = !!why || ad || !!real, tick = h('input', { type: 'checkbox' }), page = () => { const u = new URL(url); return u.host + u.pathname; }, key = !host ? '' : site ? host : page();
  const btn = (text, onclick, x = '') => h('button.btn' + x, { type: 'button', onclick, disabled: !host && onclick !== back }, text), box = h('.warn'), code = (x = host) => h('code', x);
  const off = yes => { for (const b of box.querySelectorAll('button:not(.bare)')) b.disabled = yes; };
  // Says in big letters what went wrong, instead of leaving you on the same page.
  const result = (at, head, text, safe, tip, ...buttons) => {
    now(); document.title = head; const top = h('h1', { tabIndex: -1 }, head);
    box.className = 'warn fail'; box.replaceChildren(icon('warn'), top, h('p', code(at)), h('p', { role: 'alert' }, text), safe ? h('p.safe', icon('shield'), t.goSafe(host)) : '', tip ? h('p', tip) : '', h('div', ...buttons), buttons.some(b => b.dataset.yes) ? tickRow : ''); top.focus({ preventScroll: true });
  };
  // Goes to a page. A download or a site that does not work leaves you here, and then you have to know that.
  const go = async (to, again, safe) => { location.replace(to); do await wait(1000); while (!await still()); if (!left) result(hostOf(to), t.goSlowT, t.goSlow, safe, '', btn(t.again, again, '.go'), btn(t.back, back, '.bare')); };
  const open = async () => { if (!calm()) return; off(true); await send({ what: 'anyway', host, ad, fake: !!real, origin: new URL(url).origin, keep: tick.checked ? key : '' }).catch(() => {}); go(url, open, false); };
  const yes = () => { const b = btn(t.ipYes, open); b.dataset.yes = 1; return b; }, tickRow = h('label.tick', tick, ip || why ? site ? t.remSite : t.remPage : site ? t.keepSite : t.keepPage);
  // You went here yourself, so it is no ad.
  if (ad && host && await send({ what: 'chosen', host, origin: new URL(url).origin }).catch(() => false) === true) return go(url, open, false);
  if (ip || why) {
    // It has not seen your address yet, and only gets it after "Allow". "Do not allow" still brings you where the link goes.
    const say = h('p', { role: 'status' }, t.goHow);
    const around = async () => {
      off(true); if (!say.isConnected) box.append(say); say.textContent = t.goBusy; const slow = setTimeout(() => { say.textContent = t.goLong; }, 5000);
      if (tick.checked) send({ what: 'refuse', keep: key }).catch(() => {}); const r = await unmask(url); clearTimeout(slow); if (left) return;
      if (r.to) { say.textContent = t.goTo + ' ' + hostOf(r.to); return go(r.to, around, true); }
      if (r.why === 'stays') result(host, t.goStaysT, t.goStays, true, t.goStaysH, btn(t.back, back, '.go'), yes());
      else if (r.why === 'offline') result(host, t.goOffT, t.goOff, true, t.goOffH, btn(t.again, around, '.go'), btn(t.back, back, '.bare'));
      else result(host, t.goNoT, t.goDown, true, t.goDownH, btn(t.again, around, '.go'), yes(), btn(t.back, back, '.bare'));
    };
    box.append(icon('warn'), h('h1', title), h('p', code(), ' ', why ? t.mayH[why] ?? t.mayH.look : t.ipH), h('h2', t.ipAsk), h('div', btn(t.ipNo, around, '.go'), yes(), btn(t.back, back, '.bare')), tickRow, say, why ? h('p', t.maySure) : ''); document.body.append(box);
    // Two links that send you to each other may not keep you going round.
    if (host && (cfg.grabNo.includes(page()) || inList(host, cfg.grabNo))) { const was = (sessionStorage.went ?? '').split(' ').filter(x => Date.now() - x < 20000); if (was.length < 4) { sessionStorage.went = [...was, Date.now()].join(' '); around(); } }
  } else if (real) {
    box.append(icon('warn'), h('h1', title), h('p', code(), ' ', t.fakeH(real)), h('p', t.fakeW), h('div', btn(t.fakeGo(real), () => { off(true); location.replace('https://' + real + '/'); }, '.go'), btn(t.back, back), btn(t.anyway, open, '.bare')), tickRow); document.body.append(box);
  } else { box.append(icon('warn'), h('h1', title), h('p', code(), ' ', ad ? t.adH : t.warnH), h('div', btn(t.back, back, '.go'), btn(t.anyway, open)), tickRow); document.body.append(box); }
  send({ what: 'warned', ad }).catch(() => {});
})();
