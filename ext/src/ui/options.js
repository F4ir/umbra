import { CATS, cleanHost, day, isOn } from '../../lib/shared.js';
import { locale, num, t, time } from '../../lib/i18n.js';
import { DONATE, DOWNLOAD } from '../../lib/links.js';
import { inside, keep, kept, may, own, replace } from '../../lib/folder.js';
import { fetchNew } from '../../lib/renew.js';
import { accents, eclipse, h, icon, look, s, send, toggle } from './base.js';

let cfg, info, full = [], dyn, version, news, ytInfo, stats, query = '', days = 30, table = false, notes = {}, draft = null, welcome = false;
const PAGES = [['home', 'home'], ['block', 'shield', 'in_block'], ['calm', 'calm'], ['privacy', 'lock'], ['yt', 'play'], ['sites', 'globe', 'in_own'], ['rules', 'wand'], ['look', 'look'], ['app', 'reload']];
const now = () => { const p = location.hash.slice(1); return PAGES.some(x => x[0] === p) ? p : 'home'; };
const set = async c => { cfg = await send({ what: 'set', cfg: c }); if (c.groups || 'on' in c) { const x = (await send({ what: 'get', full: true })).full; if (x.length !== full.length) { full = x; draw(); } } };
const opt = (title, hint, ctl) => h('.opt', h('div', h('b', title), hint ? h('p', hint) : null), ctl);
const flip = (key, title, hint) => opt(title, hint, toggle(cfg[key], title, async v => { await set({ [key]: v }); }));
const groupOn = id => cfg.groups[id] ?? info.groups.find(g => g.id === id).on;
const group = (id, title, hint) => opt(title, hint, toggle(groupOn(id), title, async v => { await set({ groups: { [id]: v } }); }));
const say = (key, text, cls = '') => { notes[key] = [text, cls]; const el = document.querySelector(`[data-msg=${key}]`); if (el) { el.textContent = text; el.className = 'msg ' + cls; } };
const msg = key => h('p.msg' + (notes[key]?.[1] ? '.' + notes[key][1] : ''), { 'data-msg': key, role: 'status' }, notes[key]?.[0] ?? '');
const seg = (items, cur, fn) => h('.seg', items.map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(v === cur), onclick: () => fn(v) }, n)));
const date = (d, o = { day: 'numeric', month: 'long' }) => new Date(d + 'T12:00').toLocaleDateString(locale, o);

function chart(list) {
  const W = 800, H = 190, B = 22, L = 44, max = Math.max(...list.map(x => x[1]), 1);
  const step = [1, 2, 5].flatMap(m => [1, 10, 100, 1e3, 1e4, 1e5, 1e6].map(p => m * p)).sort((a, b) => a - b).find(x => max / x <= 3) ?? max, top = Math.max(step, Math.ceil(max / step) * step);
  const y = v => (H - B - 8) * (1 - v / top) + 8, w = (W - L) / list.length, bw = Math.min(26, Math.max(2, w - Math.max(2, w * .28)));
  const tip = h('.tip', { hidden: true }), wrap = h('.plot');
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': t.graph });
  for (let v = 0; v <= top; v += step) svg.append(s('line', { class: 'grid', x1: L, x2: W, y1: y(v), y2: y(v) }), s('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, num(v)));
  const every = Math.ceil(list.length / 7);
  for (const [i, [d, v]] of list.entries()) {
    const x = L + i * w + (w - bw) / 2, yy = y(v), hh = y(0) - yy, r = Math.min(4, bw / 2, hh);
    const show = () => { tip.replaceChildren(h('b', num(v)), date(d)); tip.hidden = false; tip.style.left = Math.min(92, Math.max(8, (x + bw / 2) / W * 100)) + '%'; tip.style.top = (yy / H * wrap.clientHeight - 8) + 'px'; };
    svg.append(s('g', { tabindex: 0, 'aria-label': `${date(d)}: ${num(v)}`, onpointerenter: show, onfocus: show, onpointerleave: () => { tip.hidden = true; }, onblur: () => { tip.hidden = true; } },
      s('rect', { class: 'hit', x: L + i * w, y: 0, width: w, height: H - B }), hh > 0 ? s('path', { class: 'bar', d: `M${x} ${y(0)}V${yy + r}Q${x} ${yy} ${x + r} ${yy}H${x + bw - r}Q${x + bw} ${yy} ${x + bw} ${yy + r}V${y(0)}Z` }) : null));
    if ((list.length - 1 - i) % every === 0) svg.append(s('text', { x: Math.min(W - 18, Math.max(L + 14, x + bw / 2)), y: H - 4, 'text-anchor': 'middle' }, date(d, { day: 'numeric', month: 'short' })));
  }
  wrap.append(svg, tip); return wrap;
}
function pageHome() {
  const S = stats ?? {}, T = S.total ?? {}, today = S.days?.[day()]?.b ?? 0;
  const list = Array.from({ length: days }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (days - 1 - i)); return [day(d), S.days?.[day(d)]?.b ?? 0]; });
  const tops = Object.entries(S.who ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 8), most = tops[0]?.[1] ?? 1;
  const facts = [[T.c, t.s_c, num], [T.p, t.s_p, num], [T.s, t.s_s, time], [T.m, t.s_m, num]].filter(x => x[0]);
  return [
    welcome ? h('.card.hi', eclipse(150), h('div', h('h1', t.hi), h('p', t.hiT), h('p', t.hiPin), h('p', t.hiOther)), h('button.btn.go', { type: 'button', onclick: async () => { welcome = false; await set({ welcomed: true }); location.hash = 'block'; draw(); } }, t.hiGo)) : h('h1', t.nav_home),
    news && !welcome ? h('.card.newrow', h('b', t.nvYes(news)), h('button.btn.go', { type: 'button', onclick: () => go('app') }, t.nvOpen)) : null,
    h('.card.nums', h('.big', eclipse(104, [], isOn(cfg)), h('div', h('b', num(T.b ?? 0)), h('p', t.s_b), h('p', `${t.today}: ${num(today)}`))), facts.length ? h('.facts2', facts.map(([v, n, f]) => h('div', h('b', f(v)), h('span', n)))) : T.b ? null : h('.facts2', h('p.mut', t.noStats))),
    h('.card', h('.head', h('h2', t.graph), h('button.btn.bare', { type: 'button', onclick: () => { table = !table; draw(); } }, table ? t.chart : t.table), seg([[14, t.d14], [30, t.d30], [90, t.d90]], days, v => { days = v; draw(); })),
      table ? h('.scroll', h('table', h('thead', h('tr', h('th', t.dayCol), h('th', t.countCol))), h('tbody', list.toReversed().map(([d, v]) => h('tr', h('td', date(d)), h('td', num(v))))))) : chart(list)),
    h('.card', h('.head', h('h2', t.tops), stats ? h('button.btn.bare', { type: 'button', onclick: async () => { if (!confirm(t.clearSure)) return; await send({ what: 'clearStats' }); stats = undefined; draw(); } }, t.clearStats) : null),
      tops.length ? h('.tops', tops.map(([n, v]) => h('div', h('span', { title: n }, n), h('i', { style: `width:${v / most * 100}%` }), h('em', num(v))))) : h('p.empty', t.topsNone)),
  ];
}
const top = p => [h('h1', t['nav_' + p]), h('p.lead', t['t_' + p])];
const opts = (title, hint, ...rows) => h('.card.opts', h('h2', title), hint ? h('p.under', hint) : null, rows);
const pageBlock = () => [
  ...top('block'),
  opts(t.c_ads, '', group('ads', t.ads, t.adsH), opt(t.popupwin, t.popupwinH, toggle(cfg.popups && cfg.windows, t.popupwin, v => set({ popups: v, windows: v })))),
  h('.card', h('h2', t.g_lang), h('p', t.g_langH), h('.chips', h('button.chip', { type: 'button', 'aria-pressed': String(groupOn('ads')), disabled: true, title: t.l_enH }, t.l_en), info.groups.filter(g => g.lang).map(g => h('button.chip', { type: 'button', 'aria-pressed': String(groupOn(g.id)), onclick: async () => { await set({ groups: { [g.id]: !groupOn(g.id) } }); draw(); } }, t['l_' + g.id])))),
];
const pageCalm = () => [
  ...top('calm'),
  opts(t.c_look, '', flip('cookies', t.cookies, t.cookiesH), group('popups', t.popups, t.popupsH), opt(t.notify, t.notifyH, toggle(cfg.notify, t.notify, v => set({ notify: v, groups: { notify: v } })))),
  opts(t.c_parts, t.c_partsH, flip('autoplay', t.autoplay, t.autoplayH), group('social', t.social, t.socialH), group('chat', t.chat, t.chatH)),
  opts(t.c_search, '', flip('results', t.results, t.resultsH), group('ai', t.ai, t.aiH)),
];
const pagePrivacy = () => [
  ...top('privacy'),
  opts(t.c_safe, '', flip('grab', t.grab, t.grabH), flip('fake', t.fake, t.fakeS), flip('paste', t.paste, t.pasteH), flip('loc', t.loc, t.locH), group('malware', t.malware, t.malwareH)),
  opts(t.c_track, '', group('privacy', t.privacy, t.privacyH), group('params', t.params, t.paramsH), flip('links', t.links, t.linksH), flip('gpc', t.gpc, t.gpcH)),
  opts(t.c_more, t.c_moreH, flip('webrtc', t.webrtc, t.webrtcH), flip('thirdParty', t.third, t.thirdH)),
];
const ago = x => { const m = Math.round((Date.now() - x) / 6e4), f = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }); return m < 2 ? t.justNow : m < 60 ? f.format(-m, 'minute') : m < 2880 ? f.format(-Math.round(m / 60), 'hour') : f.format(-Math.round(m / 1440), 'day'); };
// Does YouTube work, and what did Umbra repair by itself?
function ytStatus() {
  const y = ytInfo ?? {}, calm = y.calm > Date.now(), last = Math.max(y.stuck ?? 0, y.ad ?? 0), state = calm ? 'Calm' : last > (y.ok ?? 0) ? 'Fix' : y.ok ? 'Good' : 'Wait';
  const lines = [[t.stOk, y.ok], [t.stCheck, y.checked], [t.stNew, y.changed], [t.stTrouble, last || 0]].filter(x => x[1]);
  return h('.card', h('.head', { style: 'margin-bottom:4px' }, h('h2.state' + (calm || state === 'Fix' ? '.calm' : ''), t['st' + state]), h('button.btn', { type: 'button', onclick: async e => { e.currentTarget.disabled = true; say('yt', t.updBusy); let good = true; try { await send({ what: 'ytNow' }); } catch { good = false; } await refresh(); say('yt', good ? t.stDone : t.updBad, good ? 'ok' : 'bad'); } }, icon('reload'), t.stNow)),
    h('p.mut', calm ? t.stCalmH : state === 'Fix' ? t.stFixH : t.stGoodH), lines.length ? h('.facts2', { style: 'margin-top:12px' }, lines.map(([n, v]) => h('div', h('b', ago(v)), h('span', n)))) : null, msg('yt'));
}
function pageYt() {
  const yt = (k, title, hint) => opt(title, hint, toggle(cfg.yt[k], title, async v => { await set({ yt: { [k]: v } }); draw(); }));
  return [
    h('h1', t.nav_yt),
    opts(t.c_yt, '', yt('on', t.ytOn, t.ytOnH), cfg.yt.on ? [yt('skip', t.ytSkip, t.ytSkipH), yt('sponsor', t.sponsor, t.sponsorH),
      cfg.yt.sponsor ? h('.opt', h('div', h('b', { style: 'margin-bottom:8px' }, t.cats), h('.chips', CATS.slice(1).map(c => h('button.chip', { type: 'button', 'aria-pressed': String(cfg.yt.cats.includes(c)), onclick: async () => { await set({ yt: { cats: cfg.yt.cats.includes(c) ? cfg.yt.cats.filter(x => x !== c) : [...cfg.yt.cats, c] } }); draw(); } }, t['cat_' + c]))))) : null] : null),
    cfg.yt.on ? [ytStatus(), STORE ? null : opts(t.watch, '', opt(t.quality, t.qualityH, seg([['', t.qAuto], ['hd720', '720p'], ['hd1080', '1080p'], ['hd1440', '1440p'], ['hd2160', '4K']], cfg.yt.quality, async v => { await set({ yt: { quality: v } }); draw(); })), yt('noNext', t.noNext, t.noNextH), yt('awake', t.awake, t.awakeH)),
      opts(t.c_hide, '', yt('shorts', t.shorts, t.shortsH), yt('comments', t.comments, t.commentsH), yt('focus', t.focus, t.focusH))] : null,
    h('.card', h('h2', t.channels), h('p', t.channelsH), cfg.channels.length ? h('.items', cfg.channels.map(c => h('.item', h('span', c.name), h('button.btn.bare', { type: 'button', onclick: async () => { await set({ channels: cfg.channels.filter(x => x.id !== c.id) }); draw(); } }, t.remove)))) : h('p.empty', t.channelsNone)),
  ];
}
function pageSites() {
  const input = h('input', { type: 'text', placeholder: t.sitePh, 'aria-label': t.addSite, autocomplete: 'off', spellcheck: false });
  const add = async e => { e.preventDefault(); const x = cleanHost(input.value); if (!x || !x.includes('.')) { say('site', t.badSite, 'bad'); return; } delete notes.site; cfg = await send({ what: 'site', host: x, off: true }); draw(); document.querySelector('main input')?.focus(); };
  const lists = (title, all) => { const some = all.filter(([k]) => cfg[k].length); return some.length ? [h('h2.part', title), some.map(([k, n, x]) => h('.card', h('h2', n), h('p', x), h('.items', cfg[k].toSorted().map(d => h('.item', h('span', d), h('button.btn.bare', { type: 'button', onclick: async () => { await set({ [k]: cfg[k].filter(y => y !== d) }); draw(); } }, t.remove))))))] : []; };
  const more = [...lists(t.c_allow, [['pops', t.popsT, t.popsTH], ['locYes', t.locYes, t.locYesH], ['locNo', t.locNo, t.locNoH], ['grabOk', t.grabOk, t.grabOkH], ['grabNo', t.grabNo, t.grabNoH], ['fakeOk', t.fakeOk, t.fakeOkH], ['pasteOk', t.pasteOk, t.pasteOkH]]), ...lists(t.c_page, [['noHits', t.noHits, t.noHitsH], ['soft', t.softT, t.softTH], ...(STORE ? [] : [['dark', t.darkPage, t.darkT], ['unlock', t.unlock, t.unlockT]])])];
  return [...top('sites'), h('.card', h('h2', t.sitesT), h('p', t.sitesH),
    cfg.off.length ? h('.items', cfg.off.toSorted().map(x => h('.item', h('span', x), h('button.btn.bare', { type: 'button', onclick: async () => { cfg = await send({ what: 'site', host: x, off: false }); draw(); } }, t.remove)))) : h('p.empty', t.sitesNone),
    h('form.form', { onsubmit: add }, input, h('button.btn', { type: 'submit' }, t.add)), msg('site')), ...(more.length ? more : [h('p.note', t.sitesMore)])];
}
async function saveText(text, key = 'text') {
  say(key, t.saving);
  try { const r = await send({ what: 'filters', text }); cfg.filters = text; draft = null; say(key, t.saved(r.network, r.hide, r.scripts), 'ok'); } catch { say(key, t.err, 'bad'); }
}
function pageRules() {
  const lines = cfg.filters.split('\n'), own = lines.map((l, i) => [l, i]).filter(([l]) => /^[^!#\s][^#\s]*##[^+^]/.test(l)).map(([l, i]) => [l.slice(0, l.indexOf('##')), l.slice(l.indexOf('##') + 2), i]);
  const area = h('textarea', { spellcheck: false, value: draft ?? cfg.filters, 'aria-label': t.textT, oninput: () => { draft = area.value; } });
  const url = h('input', { type: 'url', placeholder: t.listPh, 'aria-label': t.listsT, required: true });
  const add = async e => { e.preventDefault(); const u = url.value.trim(); if (!/^https?:\/\/.+/.test(u)) return; say('list', t.loading); try { await send({ what: 'addList', url: u }); delete notes.list; await refresh(); } catch (x) { say('list', x.message === 'empty' ? t.listEmpty : t.listBad, 'bad'); } };
  return [...top('rules'),
    h('.card', h('h2', t.rulesT), h('p', t.rulesH), own.length ? h('.items', own.map(([site, sel, i]) => h('.item', h('span', site, h('small', h('code', sel))), h('button.btn.bare', { type: 'button', onclick: async () => { const typed = draft; await saveText(lines.filter((_, x) => x !== i).join('\n'), 'own'); if (typed !== null) draft = typed.split('\n').filter(l => l !== lines[i]).join('\n'); await refresh(); } }, t.remove)))) : h('p.empty', t.rulesNone), msg('own')),
    h('.card', h('h2', t.listsT), h('p', t.listsH), cfg.lists.length ? h('.items', cfg.lists.map(l => h('.item', h('span', l.name, h('small', t.listN(num(l.count)) + ' · ' + l.url)), h('button.btn.bare', { type: 'button', onclick: async () => { await send({ what: 'removeList', url: l.url }); await refresh(); } }, t.remove), toggle(l.on, l.name, v => send({ what: 'toggleList', url: l.url, on: v }))))) : null, h('form.form', { onsubmit: add }, url, h('button.btn', { type: 'submit' }, t.add)), msg('list')),
    h('.card', h('h2', t.textT), h('p', t.textH), area, h('.form', { style: 'justify-content:flex-end;margin-top:10px' }, h('div', { style: 'flex:1' }, msg('text')), h('button.btn.go', { type: 'button', onclick: async () => { await saveText(area.value); await refresh(); } }, t.save))),
  ];
}
function pageLook() {
  const lk = async c => { await set(c); draw(); };
  return [h('h1', t.nav_look),
    h('.card.opts', opt(t.theme, '', seg([['dark', t.dark], ['light', t.light], ['auto', t.auto]], cfg.theme, v => lk({ theme: v }))), opt(t.accent, '', h('.chips', Object.entries(accents).map(([k, a]) => h('button.sw', { type: 'button', 'aria-label': k, 'aria-pressed': String(cfg.accent === k), style: `background-color:${a[0]}`, onclick: () => lk({ accent: k }) })))), opt(t.lang, '', seg([['', t.langAuto], ['nl', 'Nederlands'], ['en', 'English']], cfg.lang, v => lk({ lang: v }))), flip('badge', t.badge, t.badgeH)),
  ];
}
// A new version of Umbra itself. The filter rules do not need this, they come by themselves.
// Umbra may only write in its own folder after you pointed at it. Firefox and Brave cannot do this at all, there it stays by hand.
const ONE = !FIREFOX && !STORE && typeof showDirectoryPicker === 'function' && !chrome.extension.inIncognitoContext;
let folder, busy = false;
async function pick() {
  const x = await showDirectoryPicker({ id: 'umbra', mode: 'readwrite' }).catch(e => { throw e.name === 'AbortError' ? new Error('stop') : e; }); say('rn', t.rnLook); const dir = await inside(x); if (!dir) throw new Error('wrong');
  folder = dir; await keep(dir);
}
async function renew(other) {
  if (busy) return; busy = true; const v = news, step = x => say('rn', x);
  try {
    if (!folder || other === true) await pick(); else { if (!await may(folder)) throw new Error('no'); if (!await own(folder).catch(() => false)) { folder = undefined; await keep(); throw new Error('wrong'); } }
    if (!v) { step(''); busy = false; draw(); return; }
    step(t.rnGet(0)); const files = await fetchNew(v, n => step(t.rnGet(n)));
    step(t.rnPut); await replace(folder, files);
    step(t.rnAgain); await chrome.storage.local.set({ again: v }); await send({ what: 'restart' }); return;
  } catch (e) { say('rn', e.message === 'stop' ? '' : e.name === 'NotAllowedError' ? t.rn_no : t['rn_' + e.message] ?? t.rn_bad, 'bad'); }
  busy = false; draw();
}
function versionCard() {
  // From a store the browser itself does the updates.
  if (STORE) return h('.card.opts', h('.opt', h('div', h('b', t.version(version)), h('p', t.byStore))));
  const see = async e => { e.currentTarget.disabled = true; say('nv', t.nvBusy); let good = true; try { await send({ what: 'newest' }); } catch { good = false; } await refresh(); say('nv', good ? news ? '' : t.nvNo : t.nvBad, good ? 'ok' : 'bad'); };
  const hand = news ? [opt(t.nvZipT, t.nvZip, h('button.btn', { type: 'button', onclick: () => chrome.tabs.create({ url: DOWNLOAD }) }, t.nvGet)), FIREFOX ? null : opt(t.restartT, t.restartH, h('button.btn', { type: 'button', onclick: () => send({ what: 'restart' }) }, icon('reload'), t.restart))] : null;
  const one = ONE ? h('.opt', h('div', h('b', news ? t.rnT : t.rnF), h('p', folder ? news ? t.rnH : t.rnKnown : t.rnFirst), msg('rn')), h('button.btn' + (news ? '.go' : ''), { type: 'button', disabled: busy, onclick: () => renew(!news) }, folder ? news ? t.nvOpen : t.rnOther : t.rnPick)) : null;
  return h('.card.opts' + (news ? '.new' : ''), h('h2', news ? t.nvYes(news) : t.nv), news ? one : null, news && one ? h('details.hand', h('summary', t.rnHand), hand) : hand,
    h('.opt', h('div', h('b', t.version(version)), msg('nv')), h('button.btn', { type: 'button', onclick: see }, icon('reload'), t.nvLook)), news ? null : one, flip('tellNew', t.nvTell, t.nvTellH));
}
const donate = () => chrome.tabs.create({ url: DONATE });
function pageApp() {
  const when = dyn?.time ? t.updLast(new Date(dyn.time).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })) : t.updNever(date(info.built, { day: 'numeric', month: 'long', year: 'numeric' }));
  const upd = async e => { const b = e.currentTarget; b.disabled = true; say('upd', t.updBusy); try { const r = await send({ what: 'update' }); say('upd', t.updDone(r.lines), 'ok'); } catch { say('upd', t.updBad, 'bad'); } await refresh(); };
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { try { const x = JSON.parse(await file.files[0].text()); if (x?.umbra !== 1) throw 0; say('bak', t.loading); await send({ what: 'restore', cfg: x.cfg }); draft = null; say('bak', t.importOk, 'ok'); await refresh(); } catch { say('bak', t.importBad, 'bad'); } } });
  const exp = () => { const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ umbra: 1, cfg }, null, 2)], { type: 'application/json' })), download: `umbra-${day()}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
  return [h('h1', t.nav_app), versionCard(),
    h('.card.opts', flip('updates', t.upd, t.updH), h('.opt', h('div', h('b', when), msg('upd')), h('button.btn', { type: 'button', onclick: upd }, icon('reload'), t.updNow))),
    h('.card', h('h2', t.backup), h('p', t.backupH), h('.chips', h('button.btn', { type: 'button', onclick: exp }, t.export), h('button.btn', { type: 'button', onclick: () => file.click() }, t.import), file), msg('bak')),
    DONATE ? h('.card.opts', opt(t.give, t.giveH, h('button.btn', { type: 'button', onclick: donate }, icon('heart'), t.giveGo))) : null,
    h('.card', h('h2', t.about), h('p', t.aboutT), h('p.mut', t.aboutCredit)),
  ];
}
const BODY = { home: pageHome, block: pageBlock, calm: pageCalm, privacy: pagePrivacy, yt: pageYt, sites: pageSites, rules: pageRules, look: pageLook, app: pageApp };
const go = id => { query = ''; if (now() === id) draw(); else location.hash = id; };
// Settings with these words, from every page. The switches work right here.
function found() {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean), has = e => { const x = e.textContent.toLowerCase(); return words.every(w => w.length > 3 ? x.includes(w) : x.split(/[^\p{L}\d]+/u).some(y => y.startsWith(w))); };
  const out = PAGES.slice(1).flatMap(([id]) => {
    const cards = BODY[id]().flat(9).filter(x => x?.matches?.('.card')), rows = cards.flatMap(c => c.matches('.opts') ? [...c.querySelectorAll('.opt')].filter(has) : [...c.children].filter(x => x.matches('h2,h2+p,.head')).some(has) ? [opt(c.querySelector('h2').textContent, c.querySelector('p')?.textContent, h('button.btn', { type: 'button', onclick: () => go(id) }, t.open))] : []);
    return rows.length ? [h('.card.opts', h('h2', h('button.link', { type: 'button', onclick: () => go(id) }, t['nav_' + id])), rows)] : [];
  });
  return [h('h1', t.findT), ...(out.length ? out : [h('p.empty', t.findNone)])];
}
const body = p => h('main', full.length ? h('.card.newrow', { role: 'status' }, h('div', h('b', t.full), h('p', t.fullH))) : '', (query.trim() ? found() : BODY[p]()).flat(9).filter(Boolean));
function draw() {
  look(cfg); document.title = 'Umbra'; const p = now(), on = isOn(cfg), y = scrollY, typing = document.activeElement?.matches('.find');
  const search = h('input.find', { type: 'search', placeholder: t.find, 'aria-label': t.find, value: query, autocomplete: 'off', spellcheck: false, oninput: () => { query = search.value; document.querySelector('main').replaceWith(body(now())); for (const b of document.querySelectorAll('.nav')) if (query.trim()) b.removeAttribute('aria-current'); else if (b.dataset.id === now()) b.setAttribute('aria-current', 'page'); }, onkeydown: e => { if (e.key === 'Escape') { query = ''; draw(); } } });
  document.body.replaceChildren(h('.app', h('nav', h('.brand', eclipse(34, [], on), 'Umbra'), search, PAGES.map(([id, ic, part]) => [part ? h('.part', t[part]) : null, h('button.nav', { type: 'button', 'data-id': id, 'aria-current': id === p && !query.trim() ? 'page' : undefined, onclick: () => go(id) }, icon(ic), h('span', t['nav_' + id]), id === 'app' && news ? h('i.new', { title: t.nvYes(news) }) : null)]),
    h('.power', h('span', on ? t.masterOn : cfg.on ? t.paused : t.masterOff), toggle(on, t.master, async v => { await set({ on: v, pauseUntil: 0 }); draw(); })), h('.by', 'made by F4ir', DONATE ? [' · ', h('button.link', { type: 'button', onclick: donate }, t.give)] : null)), body(p)));
  scrollTo(0, y); if (typing) { search.focus(); search.setSelectionRange(query.length, query.length); }
}
async function refresh() { ({ cfg, info, dyn, version, news, full, yt: ytInfo } = await send({ what: 'get', full: true })); if (now() === 'home') stats = (await send({ what: 'stats' })) ?? undefined; if (stats && !stats.total) stats = undefined; draw(); }
addEventListener('hashchange', async () => { notes = {}; query = ''; scrollTo(0, 0); await refresh(); });
// Something changed somewhere else, in the menu or in a second window: work on with that, so nothing gets lost.
chrome.storage.onChanged.addListener((x, area) => {
  const now = area === 'local' && x.cfg?.newValue; if (!now || !cfg) return; const was = cfg.filters; cfg = now;
  if (draft !== null && now.filters !== was && now.filters.startsWith(was.trimEnd())) draft = draft.trimEnd() + '\n' + now.filters.slice(was.trimEnd().length).trimStart();
  if (!document.hasFocus() && !document.activeElement?.matches('input,textarea')) draw(); else if (draft !== null) { const a = document.querySelector('main textarea'); if (a && a.value !== draft) a.value = draft; }
});
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => cfg && look(cfg));
document.addEventListener('visibilitychange', () => { if (!document.hidden && draft === null && !document.activeElement?.matches('input,textarea')) refresh(); });
(async () => { welcome = location.hash === '#welkom'; if (ONE) folder = await kept(); await refresh(); if (location.search === '?new') { history.replaceState(null, '', location.pathname + location.hash); say(ONE ? 'rn' : 'nv', t.rnDone(version), 'ok'); } if (cfg.welcomed) { if (welcome) { welcome = false; draw(); } } })();
