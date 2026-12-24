// The page people open from the folder to add Umbra to their browser. A page may not open the extensions page itself, so it copies the address.
import { t } from '../../lib/i18n.js';
import { eclipse, h, look } from './base.js';
look({ lang: '', theme: 'auto', accent: 'violet' }); document.title = t.go0;
const ua = navigator.userAgent, fox = /Firefox\//.test(ua), here = decodeURIComponent(location.pathname).replace(/\/[^/]*$/, ''), win = /^\/[A-Z]:/i.test(here), folder = win ? here.slice(1).replaceAll('/', '\\') : location.host ? '\\\\' + location.host + here.replaceAll('/', '\\') : here;
const page = FIREFOX ? 'about:debugging#/runtime/this-firefox' : /Edg\//.test(ua) ? 'edge://extensions' : navigator.brave ? 'brave://extensions' : 'chrome://extensions';
const copy = text => {
  const b = h('button.btn.go', { type: 'button', onclick: async () => {
    try { await navigator.clipboard.writeText(text); } catch { const a = h('textarea', { value: text, style: 'position:fixed;opacity:0' }); document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); }
    b.textContent = t.copied; setTimeout(() => { b.textContent = t.copy; }, 1800);
  } }, t.copy);
  return h('.form', h('code.cmd', text), b);
};
const step = (n, title, text, extra) => h('.card.step', h('b.no', String(n)), h('div', h('h2', title), h('p.mut', text), extra));
const steps = FIREFOX ? [[t.go1, t.go1H, copy(page)], [t.goF2, t.goF2H, copy(folder + (win ? '\\' : '/') + 'manifest.json')], [t.goF3, t.goF3H]] : [[t.go1, t.go1H, copy(page)], [t.go2, t.go2H], [t.go3, t.go3H, copy(folder)]];
const wrong = FIREFOX !== fox, loose = /[\\/](downloads|temp|tmp)([\\/]|$)/i.test(folder);
document.body.append(h('main.start', h('.brand', eclipse(44), h('h1', t.go0)),
  wrong ? h('.card', h('h2', FIREFOX ? t.goFox : t.goNotFox), h('p', folder))
    : [h('p.lead', t.goIn), loose ? h('.card.new', h('h2', t.goMove), h('p', t.goMoveH)) : null, steps.map((x, i) => step(i + 1, ...x)), h('p.note', t.goEnd), FIREFOX ? null : h('p.note', t.goUpd)],
  h('.by', 'made by F4ir')));
