// Point at something on the page and hide it for good.
import { tell } from './tell.js';
import { all, attr, body, classes, kids, rect, sheets, tag, top, up } from './dom.js';
(() => {
  if (self.$umbraPick) { self.$umbraPick(); return; }
  // A bare picture, drawing or data file has nothing to hide and cannot show the bar.
  // Without a site (a file of your own) there is nothing to remember it for.
  if (self !== self.top || !location.hostname || !(top(document) instanceof HTMLElement)) return;
  const nl = self.umbraNl ?? (navigator.language || '').startsWith('nl');
  const T = nl ? { tip: 'Klik op wat je weg wilt hebben', more: 'Groter', less: 'Kleiner', hide: 'Verberg', stop: 'Annuleren', n: n => n === 1 ? '1 onderdeel' : n + ' onderdelen', again: 'Kies iets anders', done: 'Verborgen op deze site', no: 'Onthouden lukt niet', noT: 'Laad de pagina opnieuw en probeer het nog eens', undo: 'Terug te zetten bij Eigen regels' }
    : { tip: 'Click what you want to hide', more: 'Larger', less: 'Smaller', hide: 'Hide', stop: 'Cancel', n: n => n === 1 ? '1 element' : n + ' elements', again: 'Pick something else', done: 'Hidden on this site', no: 'Could not remember this', noT: 'Load the page again and try once more', undo: 'Undo it under My rules' };
  const host = document.createElement('div'); host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;z-index:2147483647!important;width:auto!important;height:auto!important;background:none!important;pointer-events:none!important;display:block!important';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>*{box-sizing:border-box;font:500 14px/1.35 system-ui,"Segoe UI",sans-serif}
.box{position:fixed;border:2px solid #a07bff;background:rgba(140,92,255,.22);border-radius:6px;pointer-events:none;transition:all .08s}
.net{position:fixed;inset:0;pointer-events:auto;cursor:crosshair}
.bar{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);display:flex;gap:8px;align-items:center;padding:10px 10px 10px 18px;border-radius:16px;background:#15121e;color:#efeafb;border:1px solid #342c4b;box-shadow:0 14px 44px rgba(0,0,0,.5);pointer-events:auto;white-space:nowrap}
.bar span{margin-right:8px}.bar small{color:#9d94b5;display:block;font-size:12px}
button{border:0;border-radius:10px;padding:9px 14px;background:#2a2340;color:#efeafb;cursor:pointer}button:hover{background:#372e54}button.go{background:#8152ff;color:#fff}button.go:hover{background:#9169ff}button:disabled{opacity:.4;cursor:default}button:focus-visible{outline:2px solid #c9b5ff;outline-offset:2px}[hidden]{display:none!important}</style>
<div class="net"></div><div class="box" hidden=""></div><div class="bar" role="dialog"><span></span><button id="less"></button><button id="more"></button><button class="go" id="hide"></button><button id="stop"></button></div>`;
  const $ = s => root.querySelector(s), box = $('.box'), text = $('.bar span');
  $('#less').textContent = T.less; $('#more').textContent = T.more; $('#hide').textContent = T.hide; $('#stop').textContent = T.stop;
  let cur = null, fixed = false, path = [], pos = 0, sel = '';
  const good = n => n && n.length < 40 && !/\s/.test(n) && !/\d{4,}|[0-9a-f]{8,}|^(js-|is-|has-)|active|hover|open|selected|visible/i.test(n) && !/^[a-zA-Z]{1,3}[A-Z0-9][\w-]{3,}$/.test(n);
  const one = el => {
    const name = CSS.escape(tag(el)), id = attr(el, 'id'); if (good(id)) return '#' + CSS.escape(id);
    const cls = classes(el).filter(good).slice(0, 3).map(c => '.' + CSS.escape(c)).join('');
    if (cls) return name + cls;
    for (const a of ['data-testid', 'data-ad', 'aria-label', 'name', 'src', 'href']) { const v = attr(el, a); if (v && v.length < 80 && !/["\\\n]/.test(v)) return `${name}[${a}="${v}"]`; }
    return name;
  };
  const nth = el => { const p = up(el), same = p ? [...kids(p)].filter(x => tag(x) === tag(el)) : []; return CSS.escape(tag(el)) + (same.length > 1 ? `:nth-of-type(${same.indexOf(el) + 1})` : ''); };
  const count = s => { try { return all(document, s).length; } catch { return 0; } };
  const selector = el => {
    let s = one(el); if (s.startsWith('#') || (/[.[]/.test(s) && count(s) <= 12)) return s;
    // Too general: add parents until it only fits this one.
    s = nth(el); for (let p = up(el), i = 0; p && p !== top(document) && i < 6; p = up(p), i++) { const o = one(p), strong = /[#.[]/.test(o); s = (strong ? o : nth(p)) + ' > ' + s; if (count(s) === 1 || (strong && count(s) <= 3)) break; }
    return s;
  };
  const draw = () => {
    if (!cur) { box.hidden = true; return; }
    const r = rect(cur); box.hidden = false; Object.assign(box.style, { left: r.left - 2 + 'px', top: r.top - 2 + 'px', width: r.width + 4 + 'px', height: r.height + 4 + 'px' });
  };
  const ui = () => {
    for (const b of ['#less', '#more', '#hide']) $(b).hidden = !fixed;
    text.textContent = fixed ? T.n(Math.max(1, count(sel))) : T.tip;
    if (fixed) { $('#less').disabled = pos === 0; $('#more').disabled = pos >= path.length - 1; } draw();
  };
  const choose = i => { pos = i; cur = path[i]; sel = selector(cur); ui(); };
  const under = (x, y) => Document.prototype.elementsFromPoint.call(document, x, y).find(e => e !== host && e !== top(document) && e !== body(document));
  const move = e => { if (fixed) return; cur = under(e.clientX, e.clientY) ?? null; draw(); };
  // A net over the whole page: a click in a frame would otherwise go to that frame. Buttons of the bar work as usual, also with the keyboard.
  const ours = e => e.composedPath().includes(host) && (!e.detail && e.type === 'click' || !!root.elementFromPoint(e.clientX, e.clientY)?.closest('.bar'));
  const eat = e => {
    if (ours(e)) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (e.type !== 'click') return;
    const el = under(e.clientX, e.clientY); if (!el) return; fixed = true;
    path = []; for (let p = el; p && p !== body(document) && p !== top(document); p = up(p)) { const a = rect(p), b = path.length ? rect(path.at(-1)) : null; if (!b || a.width !== b.width || a.height !== b.height) path.push(p); else path[path.length - 1] = p; }
    choose(0);
  };
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fixed ? (fixed = false, cur = null, ui()) : end(); } };
  const evs = ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'auxclick'];
  // The net may not stop you from scrolling a part of the page.
  $('.net').addEventListener('wheel', e => { for (let p = under(e.clientX, e.clientY); p && p !== body(document) && p !== top(document); p = up(p)) if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY)) { p.scrollBy(e.deltaX, e.deltaY); e.preventDefault(); return; } }, { passive: false });
  function end() { removeEventListener('mousemove', move, true); removeEventListener('keydown', key, true); removeEventListener('scroll', draw, true); for (const n of evs) removeEventListener(n, eat, true); host.remove(); self.$umbraPick = null; }
  self.$umbraPick = end;
  addEventListener('mousemove', move, true); addEventListener('keydown', key, true); addEventListener('scroll', draw, true); for (const n of evs) addEventListener(n, eat, true);
  $('#stop').onclick = end; $('#more').onclick = () => choose(pos + 1); $('#less').onclick = () => choose(pos - 1);
  $('#hide').onclick = async () => {
    const h = location.hostname.replace(/^www\.|\.$/g, ''); const saving = tell({ what: 'hide', line: `${h}##${sel}` });
    try { const s = new CSSStyleSheet(); s.replaceSync(sel + '{display:none!important}'); sheets(document).push(s); } catch { }
    cur = null; box.hidden = true; $('.net').remove(); for (const b of root.querySelectorAll('button')) b.hidden = true;
    removeEventListener('mousemove', move, true); for (const n of evs) removeEventListener(n, eat, true);
    const r = await saving, good = !!r && !r.error, sm = document.createElement('small'); text.textContent = good ? T.done : T.no; sm.textContent = good ? T.undo : T.noT; text.append(sm); $('.bar').style.paddingRight = '18px'; setTimeout(end, good ? 2600 : 5000);
  };
  // Above everything. Outside of an open dialog nothing can be clicked, so then it goes inside.
  ui(); ([...all(document, 'dialog')].filter(d => d.matches(':modal')).at(-1) ?? top(document)).append(host); try { host.popover = 'manual'; host.showPopover(); } catch { }
})();
