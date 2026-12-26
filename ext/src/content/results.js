// Search results: a button next to each result to never see that site again. What you hid stays away.
import { chain, inList, isNl, isOn, withDefaults } from '../../lib/shared.js';
import { EDGE, engine, hostOfLink, LINKS, OTHER, whole } from '../../lib/search.js';
import { read, tell } from './tell.js';
(async () => {
  const kind = engine(location.hostname); if (!kind) return;
  let cfg = withDefaults((await read(['cfg']))?.cfg), all = false;
  // Turned off while this page is open: then everything comes back.
  const live = () => cfg.results && isOn(cfg) && !inList(location.hostname, cfg.off) && !inList(location.hostname, cfg.soft);
  const nl = isNl(cfg), hidden = new Set(); let blocks = new Map();
  const T = nl ? { hide: h => `${h} niet meer tonen`, gone: h => `${h} staat niet meer in je zoekresultaten.`, old: 'Dat lukte niet. Ververs de pagina en probeer het opnieuw.', back: 'Terug', n: n => n === 1 ? 'Umbra verbergt hier 1 resultaat.' : `Umbra verbergt hier ${n} resultaten.`, show: 'Toon', less: 'Verberg weer' }
    : { hide: h => `Never show ${h}`, gone: h => `${h} is gone from your search results.`, old: 'That did not work. Reload the page and try again.', back: 'Undo', n: n => n === 1 ? 'Umbra hides 1 result here.' : `Umbra hides ${n} results here.`, show: 'Show', less: 'Hide again' };
  const el = (n, css, text) => { const e = document.createElement(n); if (css) e.style.cssText = css; if (text) e.textContent = text; return e; };
  const box = css => { const e = el('div', 'all:initial;' + css), r = e.attachShadow({ mode: 'closed' }); return [e, r]; };
  const FONT = 'font:500 13px/1.35 system-ui,sans-serif;';

  // The sites you hid. A long list must not make a page slow.
  // In a private window: what you hid there, which is never saved.
  let here = []; try { if (chrome.extension?.inIncognitoContext) here = await tell({ what: 'noHits' }) ?? []; } catch { }
  let no = new Set([...cfg.noHits, ...here]); const gone = host => chain(host).some(h => no.has(h));
  // The block of one result: as far up as it holds nothing of another site. Results stand in order, so only the nearest one of another site on both sides counts.
  const links = (r = document) => [...r.querySelectorAll(LINKS[kind])];
  const hostFor = a => hostOfLink(a.href, location.href, (a.querySelector('cite') ?? a.closest('li,article,.result')?.querySelector('cite,.result__url'))?.textContent, kind === 'google' ? a.textContent.replace(a.querySelector('h3')?.textContent ?? '', () => '') : '');
  function block(a, stop) {
    let b = a; for (let p = a.parentElement; p && !p.matches(EDGE); p = p.parentElement) { if (stop.some(x => p.contains(x))) break; b = p; }
    return b.parentElement?.localName === 'li' ? b.parentElement : b;
  }

  // One line above the results, so nobody wonders where something went.
  const [line, lineIn] = box('display:block;margin:0 0 14px;'), words = el('span', FONT + 'color:inherit;opacity:.75'), turn = el('button', 'all:unset;cursor:pointer;text-decoration:underline;margin-left:8px;' + FONT);
  turn.addEventListener('click', e => { if (!e.isTrusted) return; all = !all; paint(); }); lineIn.append(words, turn);
  function paint() {
    let n = 0; const on = live();
    for (const b of hidden) if (!blocks.has(b)) { hidden.delete(b); b.style.removeProperty('display'); }
    for (const [b, host] of blocks) {
      const out = on && gone(host); if (out) n++;
      if (out && !all) { if (b.style.getPropertyValue('display') !== 'none') b.style.setProperty('display', 'none', 'important'); hidden.add(b); } else if (hidden.delete(b)) b.style.removeProperty('display');
    }
    if (!n) { line.remove(); return; }
    words.textContent = T.n(n); turn.textContent = all ? T.less : T.show;
    if (line.isConnected) return;
    const at = [...blocks.keys()][0]?.closest('#rso,#b_results,ol,.results'); if (!at) return;
    line.style.color = getComputedStyle(at).color; if (kind === 'bing') at.prepend(line); else at.before(line);
  }
  // From scratch every time: a block with one result can get a second one while the page is still loading.
  function scan() {
    blocks = new Map(); const all = links(), hosts = all.map(hostFor), other = [...document.querySelectorAll(OTHER)], before = [], after = [];
    for (let i = 0; i < all.length; i++) before[i] = i && (hosts[i - 1] === hosts[i] ? before[i - 1] : all[i - 1]);
    for (let i = all.length - 1; i >= 0; i--) after[i] = i < all.length - 1 && (hosts[i + 1] === hosts[i] ? after[i + 1] : all[i + 1]);
    for (let i = 0; i < all.length; i++) if (hosts[i]) blocks.set(block(all[i], [before[i], after[i], ...other].filter(Boolean)), hosts[i]);
    paint();
    // The mouse was already there before the result was: no new event comes for that.
    if (under?.isConnected && !now) over({ target: under });
  }

  // One button that moves along with the mouse. The results themselves are left alone.
  const [tip, tipIn] = box('display:none;position:absolute;z-index:2147483000;'), hide = el('button');
  tipIn.append(el('style', '', `button{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:7px;height:30px;padding:0 7px;border-radius:15px;cursor:pointer;background:#17141f;color:#cdbcff;border:1px solid #3a3350;${FONT}white-space:nowrap}button span{display:none}button:hover span,button:focus-visible span{display:inline}button:hover{border-color:#8b5cf6;color:#f0edf8;padding-right:12px}button:focus-visible{outline:2px solid #8b5cf6;outline-offset:2px}svg{flex:none}`), hide);
  hide.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.7 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a13 13 0 0 1-1.7 2.7M6.6 6.6A13 13 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2M2 2l20 20"/></svg><span></span>';
  let now = '', later, last, under = null;
  const away = () => { clearTimeout(later); later = setTimeout(() => { tip.style.display = 'none'; now = ''; }, 350); };
  const near = (b, host) => {
    clearTimeout(later); const h = whole(host); if (gone(host)) return away();
    if (now !== h) { now = h; hide.setAttribute('aria-label', T.hide(h)); hide.lastChild.textContent = T.hide(h); }
    const r = b.getBoundingClientRect(), wide = document.documentElement.clientWidth, left = Math.min(r.right + 4, wide - 40);
    tip.style.top = r.top + scrollY + 'px'; tip.style.left = left + scrollX + 'px'; tip.style.display = 'block';
    // Not enough room for the words on the right: then the button grows to the left.
    tip.style.transform = left + 60 + T.hide(h).length * 8 > wide ? 'translateX(calc(-100% + 32px))' : '';
    if (!tip.isConnected) document.documentElement.append(tip);
  };
  const over = e => {
    if (!live() || e.target === tip) { clearTimeout(later); return; }
    under = e.target;
    for (let x = e.target; x && x !== document.body; x = x.parentElement) if (blocks.has(x)) return near(x, blocks.get(x));
    if (tip.style.display !== 'none') away();
  };
  addEventListener('pointerover', over, { passive: true }); addEventListener('focusin', over); document.addEventListener('pointerleave', () => { under = null; });

  const save = async (host, on) => { const was = no; no = new Set(was); on ? no.add(host) : no.delete(host); paint(); if ((await tell({ what: 'noHit', host, on }))?.ok) { if (chrome.extension?.inIncognitoContext) here = [...here.filter(x => x !== host), ...(on ? [host] : [])]; return true; } no = was; paint(); return false; };
  hide.addEventListener('click', e => {
    if (!e.isTrusted || !now) return; const host = now; under = null; clearTimeout(later); tip.style.display = 'none'; now = ''; all = false; const saved = save(host, true); last?.remove();
    const [note, r] = box('position:fixed;left:20px;bottom:20px;z-index:2147483647;'), d = el('div', FONT + 'display:flex;gap:14px;align-items:center;max-width:min(420px,calc(100vw - 72px));padding:11px 16px;border-radius:12px;background:#17141f;color:#f0edf8;border:1px solid #8b5cf6;box-shadow:0 8px 30px rgba(0,0,0,.4)'), back = el('button', 'all:unset;cursor:pointer;color:#b79bff;font-weight:600', T.back);
    const say = el('span', 'overflow-wrap:anywhere', T.gone(host)); last = note; d.setAttribute('role', 'status'); d.append(say, back); saved.then(ok => { if (!ok) { say.textContent = T.old; back.remove(); } }); r.append(d); document.documentElement.append(note);
    const end = setTimeout(() => note.remove(), 7000); back.addEventListener('click', x => { if (!x.isTrusted) return; clearTimeout(end); note.remove(); save(host, false); });
  });
  // Changed in the settings or in another tab.
  const fresh = c => { cfg = withDefaults(c); no = new Set([...cfg.noHits, ...here]); paint(); if (!live()) tip.style.display = 'none'; };
  try { chrome.storage.onChanged.addListener((x, area) => { if (area === 'local' && x.cfg?.newValue) fresh(x.cfg.newValue); }); } catch { }
  // Back to a page the browser kept: it heard nothing in the meantime.
  addEventListener('pageshow', async e => { if (!e.persisted) return; const c = (await read(['cfg']))?.cfg; if (c) fresh(c); });

  let busy = false; const soon = () => { if (busy) return; busy = true; const f = () => { busy = false; scan(); }; document.hidden || document.readyState === 'complete' ? setTimeout(f, 80) : requestAnimationFrame(f); };
  new MutationObserver(soon).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] }); soon();
})();
