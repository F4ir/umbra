// Small helpers used by every part of the extension.
export const api = globalThis.browser ?? globalThis.chrome;
// Private windows get a copy of Umbra of their own, otherwise the browser does not show the warning page there. The normal copy does the shared work: updates and settings of the browser.
export const PRIVATE = api?.extension?.inIncognitoContext === true;
export const BUCKETS = 1024;
export function bucketOf(host) { let h = 5381; for (let i = 0; i < host.length; i++) h = (h * 33 ^ host.charCodeAt(i)) >>> 0; return h % BUCKETS; }

// www.a.co.uk -> [www.a.co.uk, a.co.uk, co.uk, uk]
export function chain(host) { const out = [host]; for (let i = host.indexOf('.'); i > 0; i = host.indexOf('.', i + 1)) out.push(host.slice(i + 1)); return out; }
export function entities(host) { const out = []; for (let h of chain(host)) for (let i = h.lastIndexOf('.'); i > 0; i = h.lastIndexOf('.')) { h = h.slice(0, i); out.push(h + '.*'); } return [...new Set(out)]; }
export const inList = (host, list) => !!host && list.some(h => host === h || host.endsWith('.' + h));
// What SponsorBlock knows of a video, by kind.
export const CATS = ['sponsor', 'selfpromo', 'interaction', 'intro', 'preview', 'outro', 'filler', 'music_offtopic'];
export const hostOf = url => { try { const u = new URL(url); return /^(https?|wss?):$/.test(u.protocol) ? u.hostname.replace(/\.$/, '') : ''; } catch { return ''; } };
export const noWww = h => h.replace(/^www\./, '');

const TWO = new Set('co.uk org.uk ac.uk gov.uk me.uk com.au net.au org.au co.nz co.jp ne.jp or.jp ac.jp com.br net.br org.br co.in net.in org.in co.kr or.kr co.za com.mx com.ar com.tr net.tr org.tr com.cn net.cn org.cn com.tw com.hk com.sg com.my co.id co.il com.pl net.pl org.pl com.ua com.vn com.ph com.eg com.sa com.pe com.co com.ve com.uy com.ec com.py co.th in.th com.pk com.ng co.ke com.gr com.pt com.es com.ro com.cy com.mt'.split(' '));
export function site(host) {
  if (/^[\d.]+$/.test(host) || host.includes(':')) return host;
  const p = host.split('.');
  return p.slice(TWO.has(p.slice(-2).join('.')) ? -3 : -2).join('.');
}
export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const defaults = {
  on: true, pauseUntil: 0, groups: {}, off: [], soft: [], dark: [], unlock: [], autoplay: false,
  yt: { on: true, skip: true, sponsor: true, cats: ['sponsor'], shorts: false, quality: '', noNext: false, awake: true, comments: false, focus: false }, channels: [],
  cookies: true, popups: true, windows: true, pops: [], gpc: true, links: true, notify: true, webrtc: false, thirdParty: false, warn: true, grab: true, grabOk: [], grabNo: [], fake: true, fakeOk: [], paste: true, pasteOk: [], loc: true, locYes: [], locNo: [], hits: false, noHits: [],
  badge: true, updates: true, tellNew: true, filters: '', lists: [],
  theme: 'dark', accent: 'violet', lang: '', welcomed: false,
};
// Everything that goes into or comes out of the storage passes here. A damaged backup or a strange name must never stop the rest from working.
const HOST = /^(?=.{1,253}$)([a-z0-9_-]{1,63}\.)*[a-z0-9_-]{1,63}$|^\[[0-9a-f:]{2,45}\]$/, okHost = h => typeof h === 'string' && HOST.test(h);
const okLink = x => typeof x === 'string' && x.length < 2000 && okHost(x.split('/')[0].replace(/:\d{1,5}$/, '')) && /^[\x21-\x7e]+$/.test(x);
const list = (v, ok) => Array.isArray(v) ? [...new Set(v)].filter(ok) : [], isObj = v => !!v && typeof v === 'object' && !Array.isArray(v), text = v => typeof v === 'string';
const same = (d, v) => { const o = { ...d }; if (isObj(v)) for (const k in d) if (typeof v[k] === typeof d[k] && Array.isArray(v[k]) === Array.isArray(d[k])) o[k] = v[k]; return o; };
const CHECK = {
  ...Object.fromEntries(['off', 'soft', 'dark', 'unlock', 'pops', 'locYes', 'locNo', 'fakeOk', 'pasteOk'].map(k => [k, v => list(v, okHost)])),
  // Only "com" would take nearly everything away.
  noHits: v => list(v, h => okHost(h) && cleanHost(h) === h && h.includes('.')),
  grabOk: v => list(v, okLink), grabNo: v => list(v, okLink),
  groups: v => Object.fromEntries(Object.entries(isObj(v) ? v : {}).filter(x => typeof x[1] === 'boolean')),
  yt: v => { const o = same(defaults.yt, v); o.cats = list(o.cats, x => CATS.includes(x)); if (!/^(hd\d+)?$/.test(o.quality)) o.quality = ''; return o; },
  channels: v => list(v, x => isObj(x) && text(x.id) && text(x.name)),
  lists: v => { const seen = new Set(); return list(v, x => isObj(x) && text(x.url) && /^https?:\/\/./.test(x.url) && !seen.has(x.url) && seen.add(x.url)).map(x => ({ url: x.url, name: text(x.name) ? x.name : x.url, on: x.on !== false, count: +x.count || 0, time: +x.time || 0 })); },
  pauseUntil: v => v > 0 && v < Date.now() + 2 * 864e5 ? +v : 0, theme: v => ['dark', 'light', 'auto'].includes(v) ? v : 'dark', lang: v => ['nl', 'en'].includes(v) ? v : '',
};
export function withDefaults(c) {
  const out = structuredClone(defaults);
  if (isObj(c)) for (const k in out) if (Object.hasOwn(c, k)) out[k] = CHECK[k] ? CHECK[k](c[k]) : typeof c[k] === typeof out[k] ? c[k] : out[k];
  // Hiding sites from search results was on by itself in 1.13.0. Now only for who really used it.
  if (isObj(c) && c.hits === undefined && c.results === true && out.noHits.length) out.hits = true;
  return out;
}
export const isOn = c => c.on && !(c.pauseUntil > Date.now());
export const patternsFor = hosts => hosts.flatMap(h => /^[\d.]+$/.test(h) || !h.includes('.') ? [`*://${h}/*`] : [`*://*.${h}/*`]);
// What people type as a site: "https://www.nu.nl/x" -> nu.nl
export function cleanHost(s) {
  s = s.trim().toLowerCase(); if (!s) return '';
  try { s = new URL(/^[a-z]+:\/\//.test(s) ? s : 'http://' + s).hostname; } catch { return ''; }
  s = noWww(s.replace(/\.$/, '')); return okHost(s) && !TWO.has(s) ? s : '';
}

// The language picked in the settings, otherwise that of the browser.
export const isNl = c => (c.lang || (navigator.language.startsWith('nl') ? 'nl' : 'en')) === 'nl';
