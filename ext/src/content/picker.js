// Point at something on the page and hide it for good.
(() => {
  if (self.$umbraPick) { self.$umbraPick(); return; }
  if (self !== self.top) return;
  const nl = self.umbraNl ?? (navigator.language || '').startsWith('nl');
  const T = nl ? { tip: 'Klik op wat je weg wilt hebben', more: 'Groter', less: 'Kleiner', hide: 'Verberg', stop: 'Annuleren', n: n => n === 1 ? '1 onderdeel' : n + ' onderdelen', again: 'Kies iets anders', done: 'Verborgen op deze site', undo: 'Terug te zetten bij Eigen regels' }
    : { tip: 'Click what you want to hide', more: 'Larger', less: 'Smaller', hide: 'Hide', stop: 'Cancel', n: n => n === 1 ? '1 element' : n + ' elements', again: 'Pick something else', done: 'Hidden on this site', undo: 'Undo it under My rules' };
  const host = document.createElement('div'); host.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;z-index:2147483647!important;width:auto!important;height:auto!important;background:none!important;pointer-events:none!important;display:block!important';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `<style>*{box-sizing:border-box;font:500 14px/1.35 system-ui,"Segoe UI",sans-serif}
.box{position:fixed;border:2px solid #a07bff;background:rgba(140,92,255,.22);border-radius:6px;pointer-events:none;transition:all .08s}
.bar{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);display:flex;gap:8px;align-items:center;padding:10px 10px 10px 18px;border-radius:16px;background:#15121e;color:#efeafb;border:1px solid #342c4b;box-shadow:0 14px 44px rgba(0,0,0,.5);pointer-events:auto;white-space:nowrap}
.bar span{margin-right:8px}.bar small{color:#9d94b5;display:block;font-size:12px}
button{border:0;border-radius:10px;padding:9px 14px;background:#2a2340;color:#efeafb;cursor:pointer}button:hover{background:#372e54}button.go{background:#8152ff;color:#fff}button.go:hover{background:#9169ff}button:disabled{opacity:.4;cursor:default}button:focus-visible{outline:2px solid #c9b5ff;outline-offset:2px}[hidden]{display:none!important}</style>
<div class="box" hidden></div><div class="bar" role="dialog"><span></span><button id="less"></button><button id="more"></button><button class="go" id="hide"></button><button id="stop"></button></div>`;
  const $ = s => root.querySelector(s), box = $('.box'), text = $('.bar span');
  $('#less').textContent = T.less; $('#more').textContent = T.more; $('#hide').textContent = T.hide; $('#stop').textContent = T.stop;
  let cur = null, fixed = false, path = [], pos = 0, sel = '';
  const good = n => n && n.length < 40 && !/\s/.test(n) && !/\d{4,}|[0-9a-f]{8,}|^(js-|is-|has-)|active|hover|open|selected|visible/i.test(n) && !/^[a-zA-Z]{1,3}[A-Z0-9][\w-]{3,}$/.test(n);
  const one = el => {
    const tag = el.localName; if (el.id && good(el.id)) return '#' + CSS.escape(el.id);
    const cls = [...el.classList].filter(good).slice(0, 3).map(c => '.' + CSS.escape(c)).join('');
    if (cls) return tag + cls;
    for (const a of ['data-testid', 'data-ad', 'aria-label', 'name', 'src', 'href']) { const v = el.getAttribute(a); if (v && v.length < 80 && !/["\\\n]/.test(v)) return `${tag}[${a}="${v}"]`; }
    return tag;
  };
  const nth = el => { const same = [...(el.parentElement?.children ?? [])].filter(x => x.localName === el.localName); return el.localName + (same.length > 1 ? `:nth-of-type(${same.indexOf(el) + 1})` : ''); };
  const count = s => { try { return document.querySelectorAll(s).length; } catch { return 0; } };
  const selector = el => {
    let s = one(el); if (s.startsWith('#') || (/[.[]/.test(s) && count(s) <= 12)) return s;
    // Too general: add parents until it only fits this one.
    s = nth(el); for (let p = el.parentElement, i = 0; p && p !== document.documentElement && i < 6; p = p.parentElement, i++) { const o = one(p), strong = /[#.[]/.test(o); s = (strong ? o : nth(p)) + ' > ' + s; if (count(s) === 1 || (strong && count(s) <= 3)) break; }
    return s;
  };
  const draw = () => {
    if (!cur) { box.hidden = true; return; }
    const r = cur.getBoundingClientRect(); box.hidden = false; Object.assign(box.style, { left: r.left - 2 + 'px', top: r.top - 2 + 'px', width: r.width + 4 + 'px', height: r.height + 4 + 'px' });
  };
  const ui = () => {
    for (const b of ['#less', '#more', '#hide']) $(b).hidden = !fixed;
    text.textContent = fixed ? T.n(Math.max(1, count(sel))) : T.tip;
    if (fixed) { $('#less').disabled = pos === 0; $('#more').disabled = pos >= path.length - 1; } draw();
  };
  const choose = i => { pos = i; cur = path[i]; sel = selector(cur); ui(); };
  const under = (x, y) => document.elementsFromPoint(x, y).find(e => e !== host && e !== document.documentElement && e !== document.body);
  const move = e => { if (fixed) return; cur = under(e.clientX, e.clientY) ?? null; draw(); };
  const eat = e => {
    if (e.composedPath()[0] === host || e.composedPath().includes(host)) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (e.type !== 'click') return;
    const el = under(e.clientX, e.clientY); if (!el) return; fixed = true;
    path = []; for (let p = el; p && p !== document.body && p !== document.documentElement; p = p.parentElement) { const a = p.getBoundingClientRect(), b = path.at(-1)?.getBoundingClientRect(); if (!b || a.width !== b.width || a.height !== b.height) path.push(p); else path[path.length - 1] = p; }
    choose(0);
  };
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fixed ? (fixed = false, cur = null, ui()) : end(); } };
  const evs = ['click', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'auxclick'];
  function end() { removeEventListener('mousemove', move, true); removeEventListener('keydown', key, true); removeEventListener('scroll', draw, true); for (const n of evs) removeEventListener(n, eat, true); host.remove(); self.$umbraPick = null; }
  self.$umbraPick = end;
  addEventListener('mousemove', move, true); addEventListener('keydown', key, true); addEventListener('scroll', draw, true); for (const n of evs) addEventListener(n, eat, true);
  $('#stop').onclick = end; $('#more').onclick = () => choose(pos + 1); $('#less').onclick = () => choose(pos - 1);
  $('#hide').onclick = () => {
    const h = location.hostname.replace(/^www\./, ''); chrome.runtime.sendMessage({ what: 'hide', line: `${h}##${sel}` }).catch(() => {});
    try { const s = new CSSStyleSheet(); s.replaceSync(sel + '{display:none!important}'); document.adoptedStyleSheets.push(s); } catch { }
    cur = null; box.hidden = true; for (const b of root.querySelectorAll('button')) b.hidden = true;
    text.textContent = T.done; const sm = document.createElement('small'); sm.textContent = T.undo; text.append(sm); $('.bar').style.paddingRight = '18px'; removeEventListener('mousemove', move, true); for (const n of evs) removeEventListener(n, eat, true); setTimeout(end, 2600);
  };
  // Above everything. Outside of an open dialog nothing can be clicked, so then it goes inside.
  ui(); ([...document.querySelectorAll('dialog')].filter(d => d.matches(':modal')).at(-1) ?? document.documentElement).append(host); try { host.popover = 'manual'; host.showPopover(); } catch { }
})();
