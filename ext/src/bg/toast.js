// The message at the bottom left of a page. It sits in a closed box the page cannot reach.
import { api } from '../../lib/shared.js';
// o: title, host, text, code (shown as it is), copy (put on the clipboard after a yes), buttons [[label, look, message]], cross (message for the cross), gone (message when nobody answers), ms
export const toast = (tabId, o) => api.scripting.executeScript({ target: { tabId }, func: show, args: [o] }).then(() => true, () => false);
function show(o) {
  globalThis.umbraToast?.();
  const box = document.createElement('div'), root = box.attachShadow({ mode: 'closed' }), el = (n, text, css) => { const e = document.createElement(n); e.textContent = text; e.style.cssText = css; return e; }; let timer, clear = true, place = '', still = Date.now();
  const end = m => { clearTimeout(timer); clearInterval(watch); eye.disconnect(); if (!box.isConnected && globalThis.umbraToast !== quit) return; box.remove(); if (globalThis.umbraToast === quit) globalThis.umbraToast = undefined; if (m) chrome.runtime.sendMessage(m).catch(() => {}); }, quit = () => end(o.gone); globalThis.umbraToast = quit;
  box.style.cssText = 'all:initial!important;position:fixed!important;left:20px!important;bottom:20px!important;right:auto!important;top:auto!important;z-index:2147483647!important;display:block!important';
  const card = el('div', '', 'position:relative;box-sizing:border-box;width:max-content;max-width:min(360px,calc(100vw - 40px));padding:14px 16px;border-radius:14px;background:#17141f;color:#f0edf8;border:1px solid #8b5cf6;font:500 14px/1.45 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.45)');
  const row = el('div', '', 'display:flex;flex-wrap:wrap;gap:8px;margin-top:11px'), B = 'all:unset;box-sizing:border-box;cursor:pointer;', LOOK = { go: 'background:#6d3bff;color:#fff', no: 'background:#2a2536;color:#f0edf8', bare: 'color:#b8b0cc' };
  // Above everything, also above a dialog: outside of an open one nothing can be clicked.
  const home = () => [...document.querySelectorAll('dialog')].filter(d => d.matches(':modal') && d.getClientRects().length).at(-1) ?? document.documentElement;
  const raise = () => { still = Date.now(); try { if (box.matches(':popover-open')) box.hidePopover(); } catch { } const to = home(); if (box.parentNode !== to) to.append(box); try { box.popover = 'manual'; box.showPopover(); } catch { } };
  // Only a real click counts, a page cannot press these buttons. Nor can it put something on top, or slide the message under your mouse: a yes only counts when you could see it, on the same spot, for a moment.
  const eye = new IntersectionObserver(x => { clear = x.at(-1).isVisible !== false; if (x.some(e => e.isVisible === false)) still = Date.now(); }, { trackVisibility: true, delay: 100 }), watch = setInterval(() => { if (box.parentNode !== home()) raise(); const r = card.getBoundingClientRect(), now = [r.x, r.y, r.width].map(Math.round).join(); if (now !== place) { place = now; still = Date.now(); } }, 60);
  const seen = m => { if (!m || m.yes === false || m.yes === null) return true; if (clear && Date.now() - still > 500) return true; if (!clear) raise(); return false; };
  const btn = (text, css, m) => { const b = el('button', text, B + css); b.onclick = e => { if (!e.isTrusted || !seen(m)) return; if (o.copy && m?.yes) copy(o.copy); end(m); }; b.onfocus = () => { b.style.outline = b.matches(':focus-visible') ? '2px solid #c4b5fd' : ''; }; b.onblur = () => { b.style.outline = ''; }; return b; };
  const copy = text => navigator.clipboard?.writeText(text).catch(() => old(text)) ?? old(text), old = text => { const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;opacity:0'; document.documentElement.append(a); a.select(); document.execCommand('copy'); a.remove(); };
  for (const [text, look, m] of o.buttons) row.append(btn(text, 'padding:7px 12px;border-radius:9px;font:600 13px system-ui,sans-serif;' + LOOK[look], m));
  card.setAttribute('role', 'status'); card.append(el('div', o.title, o.cross ? 'padding-right:26px' : ''), el('div', o.host, 'color:#b8b0cc;font-size:13px;overflow-wrap:anywhere')); if (o.text) card.append(el('div', o.text, 'margin-top:7px;color:#cfc8de;font-size:13px')); if (o.code) card.append(el('div', o.code, 'margin-top:8px;padding:7px 9px;border-radius:8px;background:#0e0c14;color:#e2dcf2;font:12px/1.4 ui-monospace,Consolas,monospace;overflow-wrap:anywhere;max-height:84px;overflow:hidden')); card.append(row);
  if (o.cross) { const x = btn('\u00d7', 'position:absolute;right:10px;top:8px;width:26px;height:26px;text-align:center;border-radius:8px;font:500 20px/24px system-ui,sans-serif;color:#b8b0cc', o.cross); x.setAttribute('aria-label', o.crossLabel); card.append(x); }
  root.append(card); raise(); eye.observe(card);
  const later = () => { clearTimeout(timer); timer = setTimeout(quit, o.ms); }; card.onmouseenter = () => clearTimeout(timer); card.onmouseleave = later; later();
}
