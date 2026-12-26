import { hostOf, inList, isOn, noWww } from '../../lib/shared.js';
import { cats } from '../../lib/companies.js';
import { num, t, time } from '../../lib/i18n.js';
import { darkNow, float, isDark, speed, video, volume } from './video.js';
import { eclipse, h, icon, look, send, toggle } from './base.js';

const COLOR = { a: 'var(--ca)', t: 'var(--ct)', s: 'var(--cs)', c: 'var(--cc)' }, color = c => COLOR[c] ?? 'var(--co)';
let cfg, news, inc, busy, tab, data, channel, kinds, open = new Set(), menu = '', vid = null, note = '', may = true;
const host = () => noWww(hostOf(tab?.url ?? ''));
const reload = () => chrome.tabs.reload(tab.id);

// Can be set per extension in the browser itself.
const allow = async () => { may = await chrome.permissions.request({ origins: ['<all_urls>'] }).catch(() => false); if (may) { send({ what: 'set', cfg: {} }).catch(() => {}); if (host()) reload(); } draw(); };
async function load() {
  may = !host() || await chrome.permissions.contains({ origins: [`${new URL(tab.url).protocol}//${new URL(tab.url).hostname}/*`] }).catch(() => true);
  data = await send({ what: 'tab', id: tab.id });
  // Unknown companies: see if the lists call them advertising or tracking.
  const who = Object.values(data.who ?? {});
  if (who.some(w => w.c === 'o' && w.b)) {
    kinds ??= await fetch('data/kinds.json').then(r => r.json()).then(k => ({ ads: new Set(k.ads), track: new Set(k.track) }));
    const has = (set, d) => { for (let x = d; x.includes('.'); x = x.slice(x.indexOf('.') + 1)) if (set.has(x)) return true; return false; };
    for (const w of who) if (w.c === 'o' && w.b) w.c = w.d.some(d => has(kinds.ads, d)) ? 'a' : w.d.some(d => has(kinds.track, d)) ? 't' : 'o';
  }
}
function groups() {
  const g = {}; for (const w of Object.values(data.who ?? {})) { const x = g[w.c] ??= { c: w.c, b: 0, a: 0, list: [] }; x.b += w.b; x.a += w.a; x.list.push(w); }
  return cats.filter(c => g[c]).map(c => g[c]).sort((x, y) => y.b - x.b || y.a - x.a);
}
const YT = /(^|\.)youtube(-nocookie)?\.com$/;
const list = async (key, on) => { const h = host(); cfg = await send({ what: 'set', cfg: { [key]: on ? [...cfg[key].filter(x => x !== h), h] : cfg[key].filter(x => !(h === x || h.endsWith('.' + x))) } }); };
const openMenu = async name => { menu = menu === name ? '' : name; note = ''; if (!STORE && menu === 'tools') vid = await video(tab.id); draw(); };
// Speed, volume and more for the page you are on.
function tools() {
  const hst = host(), pick = (label, items, cur, fn) => h('.pickr', h('span', label), h('.seg', items.map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(Math.abs(v - cur) < .01), onclick: async () => { await fn(tab.id, v); vid = await video(tab.id); draw(); } }, n))));
  const flipRow = (key, title, hint, fn) => h('.row', h('span', title, h('small', hint)), toggle(inList(hst, cfg[key]), title, fn));
  return h('section', ...(vid ? [pick(t.speed, [.25, .5, .75, 1, 1.25, 1.5, 2, 3].map(x => [x, num(x)]), vid.rate, speed), vid.loud ? pick(t.volume, [[1, t.normal], [1.5, '150%'], [2, '200%'], [3, '300%'], [4, '400%']], vid.gain, volume) : '',
    vid.pip ? h('button.row', { type: 'button', onclick: async () => { await float(tab.id); setTimeout(async () => { vid = await video(tab.id); draw(); }, 400); } }, icon('pip'), h('span', vid.inPip ? t.pipOff : t.pip)) : ''] : [h('.row.mut', t.noVideo)]),
    flipRow('dark', t.darkPage, note || t.darkPageH, async v => { if (v && await isDark(tab.id)) { note = t.darkAlready; draw(); return; } await list('dark', v); if (v) await darkNow(tab.id); else reload(); draw(); }),
    flipRow('unlock', t.unlock, t.unlockH, async v => { await list('unlock', v); reload(); draw(); }));
}
// Incognito mode: on at once, off only after you saw what goes away.
function incog() {
  if (STORE || !inc && inc !== null || tab?.incognito) return '';
  const off = async () => { busy = true; draw(); try { ({ inc } = await send({ what: 'incognito', on: false })); } finally { busy = false; menu = ''; } draw(); };
  if (busy) return h('section', h('.row', icon('mask'), h('span', t.incBusy)));
  if (inc && menu === 'inc') return h('section.help', h('p', t.incAsk(inc.tabs)), h('.two', h('button.btn.go', { type: 'button', onclick: off }, t.incStop), h('button.btn', { type: 'button', onclick: () => { menu = ''; draw(); } }, t.incStay)));
  return h('section', h('.row.inc', icon('mask'), h('span', t.inc, h('small', inc ? t.incOn(new Date(inc.since).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) : t.incH)), toggle(!!inc, t.inc, async v => { if (v) ({ inc } = await send({ what: 'incognito', on: true })); else menu = 'inc'; draw(); })));
}
// The site does not work: first only without the page scripts, then without Umbra.
function help() {
  const hst = host(), soft = inList(hst, cfg.soft), yt = YT.test(hst);
  const set = async on => { await list('soft', on); menu = ''; reload(); draw(); }, off = async () => { cfg = await send({ what: 'site', host: hst, off: true }); menu = ''; reload(); draw(); };
  return h('section.help', h('p', yt ? t.helpYt : soft ? t.helpSoft : t.help), h('.two', yt ? h('button.btn.go', { type: 'button', onclick: () => { menu = ''; send({ what: 'ytNow' }).catch(() => {}).then(reload); draw(); } }, t.fixYt) : soft ? h('button.btn', { type: 'button', onclick: () => set(false) }, t.softOff) : h('button.btn.go', { type: 'button', onclick: () => set(true) }, t.softOn), h('button.btn', { type: 'button', onclick: off }, t.offSite)));
}
// A redraw in the middle of a click would swallow it, and one while you use the keyboard would lose your place.
let held = false; addEventListener('pointerdown', () => { held = true; }, true); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => setTimeout(() => { held = false; }), true);
chrome.storage.onChanged.addListener((x, area) => { if (area === 'local' && x.cfg?.newValue && cfg) cfg = x.cfg.newValue; });
function draw() {
  const all0 = [...document.querySelectorAll('button')], focus = all0.indexOf(document.activeElement), label0 = document.activeElement?.textContent;
  const hst = host(), all = isOn(cfg), off = !!hst && inList(hst, cfg.off), on = all && !!hst && !off && may, gs = hst ? groups() : [];
  const ring = on ? gs.filter(g => g.b).map(g => ({ n: g.b, color: color(g.c) })) : [];
  const flip = async () => { if (all && !may) await allow(); else if (!all) { cfg = await send({ what: 'set', cfg: { on: true, pauseUntil: 0 } }); } else if (hst) cfg = await send({ what: 'site', host: hst, off: !off }); else return; draw(); if (hst && may) reload(); };
  const label = !all || off ? t.turnOn : may ? t.turnOff : t.mayGo;
  const hero = h('.hero', h('button.disc' + (on || (!hst && all) ? '' : '.off'), { type: 'button', title: hst || !all ? label : '', 'aria-label': label, disabled: !hst && all, onclick: flip }, eclipse(176, ring, all && !off),
    h('div', on ? [h('b', num(data.blocked ?? 0)), h('small', t.blockedN)] : !all || off ? t.turnOn : may ? '' : t.mayGo)),
    h('h1', !all ? (cfg.on ? t.paused : t.allOff) : hst || t.nothing), !all ? h('p.mut', cfg.on ? t.until(new Date(cfg.pauseUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) : '') : hst ? h('div.st' + (off || !may ? '.off' : ''), !may ? t.may : off ? t.offHere : inList(hst, cfg.soft) ? t.softHere : t.onHere) : h('p.mut', t.nothingHint));
  const facts = [];
  if (on) { if (data.cookie) facts.push(t.cookieNo(data.cookie)); if (data.popups) facts.push(t.popupNo(data.popups)); if (data.skipped) facts.push(t.sponsorNo(time(data.skipped))); const f = data.found; if (f) facts.push(f.n ? t.foundN(f.n) : f.off.length ? t.foundOff(f.off.map(c => t['cat_' + c] ?? c).join(', ')) : t.foundNo); }
  const rows = on ? gs.flatMap(g => {
    const ex = open.has(g.c);
    const row = h('button.row', { type: 'button', 'aria-expanded': String(ex), onclick: () => { ex ? open.delete(g.c) : open.add(g.c); draw(); } }, h('i.dot', { style: `background:${color(g.c)}` }), h('span', t['cat_' + g.c]), g.b ? h('b', num(g.b)) : h('span.mut', { style: 'flex:none' }, t.passedN(num(g.a))), icon('chev'));
    if (!ex) return [row];
    return [row, h('.det', g.list.sort((a, b) => b.b - a.b || b.a - a.a).map(w => h('div' + (w.b ? '' : '.pass'), { title: w.d.join('\n') }, h('span', w.n), h('em', w.b ? num(w.b) : t.passed))))];
  }) : [];
  const old = document.querySelector('.list')?.scrollTop ?? 0;
  // A browser never shows more than 600 pixels, so the big ring makes room for the tools.
  document.body.classList.toggle('low', on && menu === 'tools' || menu === 'inc');
  document.body.classList.toggle('full', gs.length > 1 && !menu); document.body.classList.toggle('tight', gs.length > 1 && !menu && on && !!channel && facts.length > 0);
  document.body.replaceChildren(...[
    h('header', eclipse(26), h('span', 'Umbra', h('small.by', 'made by F4ir')), h('button.btn.bare', { type: 'button', title: t.dash, 'aria-label': t.dash, onclick: () => page('home') }, icon('chart')), h('button.btn.bare', { type: 'button', title: t.settings, 'aria-label': t.settings, onclick: () => page('block') }, icon('gear'))),
    news ? h('button.upd', { type: 'button', onclick: () => page('app') }, h('span', t.nvYes(news)), h('b', t.nvOpen)) : '',
    hero, may ? '' : h('section.help', h('p', t.mayH), h('.two', h('button.btn.go', { type: 'button', onclick: allow }, t.mayGo))), facts.length ? h('.facts', facts.map(f => h('span', f))) : '',
    on && channel && !['tools', 'help'].includes(menu) ? h('section', h('.row.chan', { title: channel.name }, h('span', t.channel(channel.name), h('small', t.channelHint)), toggle(cfg.channels.some(c => c.id === channel.id), t.channel(channel.name), async v => { cfg = await send({ what: 'set', cfg: { channels: v ? [...cfg.channels, channel] : cfg.channels.filter(c => c.id !== channel.id) } }); reload(); }))) : '',
    !STORE && on && menu === 'tools' ? tools() : on && menu === 'help' ? help() : on && menu === 'pause' ? '' : on ? h('section', rows.length ? h('.list', rows) : h('.row.mut', t.clean)) : off ? h('.facts', t.offHint) : '',
    ['tools', 'help'].includes(menu) ? '' : incog(),
    h('.acts', on ? h('button.btn', { type: 'button', onclick: async () => { await send({ what: 'pick', id: tab.id }); close(); } }, icon('target'), t.hidePart) : '',
      all ? h('button.btn' + (on ? '' : '.wide'), { type: 'button', 'aria-expanded': String(menu === 'pause'), onclick: () => openMenu('pause') }, icon('pause'), t.pause) : '',
      all && menu === 'pause' ? h('.menu', [[t.pause30, () => ({ pauseUntil: Date.now() + 18e5 })], [t.pauseDay, () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(7, 0, 0, 0); return { pauseUntil: +d }; }], [t.pauseEver, () => ({ on: false })]].map(([n, f]) => h('button.btn', { type: 'button', onclick: async () => { cfg = await send({ what: 'set', cfg: f() }); menu = ''; draw(); if (hst) reload(); } }, n))) : '',
      on && !STORE ? h('button.btn', { type: 'button', 'aria-expanded': String(menu === 'tools'), onclick: () => openMenu('tools') }, icon('tools'), t.tools) : '',
      on ? h('button.btn' + (STORE ? '.wide' : ''), { type: 'button', 'aria-expanded': String(menu === 'help'), onclick: () => openMenu('help') }, icon('help'), t.broken) : ''),
  ].filter(x => x !== ''));
  const l = document.querySelector('.list'); if (l) l.scrollTop = old;
  if (focus >= 0) { const all1 = [...document.querySelectorAll('button')]; (all1[focus]?.textContent === label0 ? all1[focus] : all1.find(b => b.textContent === label0))?.focus({ preventScroll: true }); }
}
const page = async p => { await chrome.tabs.create({ url: chrome.runtime.getURL('options.html#' + p) }); close(); };
(async () => {
  // ?tab= is used by the tests, a normal popup looks at the tab in front.
  const id = +new URLSearchParams(location.search).get('tab');
  tab = id ? await chrome.tabs.get(id) : (await chrome.tabs.query({ active: true, currentWindow: true })).filter(x => !x.url?.startsWith(chrome.runtime.getURL('popup.html')))[0] ?? { id: -1, url: '' };
  ({ cfg, news, inc } = await send({ what: 'get' })); look(cfg);
  await load();
  if (/(^|\.)youtube\.com$/.test(hostOf(tab?.url ?? ''))) channel = await chrome.tabs.sendMessage(tab.id, { what: 'channel' }, { frameId: 0 }).catch(() => null);
  draw();
  let last = JSON.stringify(data) + tab?.url + may;
  setInterval(async () => { if (held) return; tab = await chrome.tabs.get(tab.id).catch(() => tab); await load(); const s = JSON.stringify(data) + tab.url + may; if (s !== last && !held) { last = s; draw(); } }, 1000);
})();
