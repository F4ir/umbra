import { setLang } from '../../lib/i18n.js';
import { ask } from '../../lib/ask.js';
export const send = async m => { const r = await ask(m); if (r?.error) throw new Error(r.error); return r; };
export function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props === null || typeof props !== 'object' || props instanceof Node || Array.isArray(props)) { kids.unshift(props); props = {}; }
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false || v === null) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'style') el.style.cssText = v; else if (k in el && !k.startsWith('aria') && k !== 'list') el[k] = v; else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(9).filter(k => k !== null && k !== undefined && k !== false));
  return el;
}
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, props = {}, ...kids) { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(props)) if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (v !== undefined && v !== null) el.setAttribute(k, v); el.append(...kids.flat(9).filter(k => k !== null && k !== undefined && k !== false)); return el; }
const I = {
  heart: 'M12 20C6 15.500 3.500 12.500 3.500 9a4.500 4.500 0 018.500-2 4.500 4.500 0 018.500 2c0 3.500-2.500 6.500-8.500 11z',
  mask: 'M3 11h18M6 11l1.500-6h9L18 11M7 14.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM17 14.500a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM9.500 17c1.600-1 3.400-1 5 0', calm: 'M4 12c2.500-3 5-3 8 0s5.500 3 8 0M4 17c2.500-3 5-3 8 0s5.500 3 8 0M4 7c2.500-3 5-3 8 0s5.500 3 8 0', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3M12 14.500v2', look: 'M12 3a9 9 0 100 18c1.500 0 2-1 1.500-2.200-.6-1.500.3-2.800 2-2.800H18a3 3 0 003-3c0-5.500-4-10-9-10zM7.500 11v.2M11 7.500v.2M15.500 8.500v.2', home: 'M4 13h6V4H4zM14 20h6V4h-6zM4 20h6v-3H4z', shield: 'M12 3l7 3v5c0 4.6-2.9 8-7 10-4.1-2-7-5.4-7-10V6z', play: 'M3 7.500A2.5 2.5 0 015.5 5h13A2.5 2.5 0 0121 7.500v9a2.5 2.5 0 01-2.5 2.500h-13A2.5 2.5 0 013 16.500zM10 9l5 3-5 3z', globe: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c5 5.5 5 12.5 0 18M12 3c-5 5.5-5 12.5 0 18', wand: 'M5 19L15 9M17 3v4M15 5h4M19 12v3M17.5 13.500h3M8 4v3M6.5 5.500h3', gear: 'M5 7h8M17 7h2M5 12h2M11 12h8M5 17h6M15 17h4M15 5v4M9 10v4M13 15v4', pause: 'M9 6v12M15 6v12', target: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M9 9l6 6M15 9l-6 6', reload: 'M20 11a8 8 0 10-2.3 6M20 5v6h-6', chev: 'M9 6l6 6-6 6', x: 'M6 6l12 12M18 6L6 18', chart: 'M4 20V10M10 20V4M16 20v-7M21 20H3', tools: 'M14.500 6.500a1.200 1.200 0 000 1.700l1.300 1.300a1.200 1.200 0 001.700 0l3.200-3.200a5.600 5.600 0 01-7.400 7.400l-6.500 6.500a2.300 2.300 0 01-3.200-3.200l6.500-6.500a5.600 5.600 0 017.400-7.400z', help: 'M12 3a9 9 0 100 18 9 9 0 000-18zM9.500 9.500a2.5 2.5 0 114 2c-1 .7-1.500 1.200-1.500 2.200M12 16.800v.2', pip: 'M3 5h18v14H3zM12 12h6v4h-6z', warn: 'M12 4l9 16H3zM12 10v4M12 17v.2',
};
export const icon = n => s('svg', { viewBox: '0 0 24 24', class: 'i', 'aria-hidden': 'true' }, s('path', { d: I[n] }));
export const toggle = (on, label, fn) => { const b = h('button.tg', { type: 'button', role: 'switch', 'aria-checked': String(!!on), 'aria-label': label, onclick: async () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); try { await fn(v); } catch { b.setAttribute('aria-checked', String(!v)); } } }, h('i')); return b; };
export const accents = { violet: ['#8b5cf6', '#6d3bff'], blue: ['#3f8cf4', '#1f66d6'], teal: ['#12a594', '#0b7f72'], rose: ['#e2557f', '#c53562'], amber: ['#e08a1e', '#a85f06'] };
export function look(c) {
  setLang(c.lang); const d = document.documentElement;
  d.dataset.theme = c.theme === 'auto' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : c.theme;
  const a = Object.hasOwn(accents, c.accent) ? accents[c.accent] : accents.violet; d.style.setProperty('--ac', d.dataset.theme === 'light' ? a[1] : a[0]); d.style.setProperty('--ac2', a[1]);
}
// The mark: a sun with a moon in front. On = eclipse, off = the moon has moved away.
let n = 0;
export function eclipse(size, ring = [], on = true) {
  const id = 'e' + ++n, R = 50, r = 40, C = 2 * Math.PI * 46, total = ring.reduce((a, x) => a + x.n, 0); let at = 0;
  const gap = ring.length > 1 ? 3.2 : 0;
  return s('svg', { viewBox: '-64 -64 128 128', width: size, height: size, class: 'eclipse' + (on ? '' : ' off'), 'aria-hidden': 'true' },
    s('defs', {}, s('radialGradient', { id: id + 'g' }, s('stop', { offset: '58%', 'stop-color': 'var(--ac)', 'stop-opacity': '.55' }), s('stop', { offset: '100%', 'stop-color': 'var(--ac)', 'stop-opacity': '0' })), s('radialGradient', { id: id + 's', cx: '.4', cy: '.35' }, s('stop', { offset: '0', 'stop-color': '#fff3d6' }), s('stop', { offset: '1', 'stop-color': '#f5b13d' })), s('clipPath', { id: id + 'c' }, s('circle', { r: 47 }))),
    s('circle', { r: 63, fill: `url(#${id}g)`, class: 'glow' }),
    s('circle', { r: 47, fill: `url(#${id}s)`, class: 'sun' }),
    s('g', { class: 'ring', fill: 'none', 'stroke-width': 7, transform: 'rotate(-90)' }, total ? ring.map(x => { const len = x.n / total * C, el = s('circle', { r: 46, stroke: x.color, 'stroke-dasharray': `${Math.max(1.2, len - gap)} ${C}`, 'stroke-dashoffset': -at }); at += len; return el; }) : s('circle', { r: 46, stroke: 'var(--ac)' })),
    s('g', { 'clip-path': on ? undefined : `url(#${id}c)` }, s('circle', { r: 41.5, class: 'moon' })));
}
