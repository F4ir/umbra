// Small helpers used by every part of the extension.
export const api = globalThis.browser ?? globalThis.chrome;
export const BUCKETS = 1024;
export function bucketOf(host) { let h = 5381; for (let i = 0; i < host.length; i++) h = (h * 33 ^ host.charCodeAt(i)) >>> 0; return h % BUCKETS; }

// www.a.co.uk -> [www.a.co.uk, a.co.uk, co.uk, uk]
export function chain(host) { const out = [host]; for (let i = host.indexOf('.'); i > 0; i = host.indexOf('.', i + 1)) out.push(host.slice(i + 1)); return out; }
export function entities(host) { const out = []; for (let h of chain(host)) for (let i = h.lastIndexOf('.'); i > 0; i = h.lastIndexOf('.')) { h = h.slice(0, i); out.push(h + '.*'); } return [...new Set(out)]; }
export const inList = (host, list) => !!host && list.some(h => host === h || host.endsWith('.' + h));
export const hostOf = url => { try { const u = new URL(url); return /^(https?|wss?):$/.test(u.protocol) ? u.hostname : ''; } catch { return ''; } };
export const noWww = h => h.replace(/^www\./, '');

const TWO = new Set('co.uk org.uk ac.uk gov.uk me.uk com.au net.au org.au co.nz co.jp ne.jp or.jp ac.jp com.br net.br org.br co.in net.in org.in co.kr or.kr co.za com.mx com.ar com.tr net.tr org.tr com.cn net.cn org.cn com.tw com.hk com.sg com.my co.id co.il com.pl net.pl org.pl com.ua com.vn com.ph com.eg com.sa com.pe com.co com.ve com.uy com.ec com.py co.th in.th com.pk com.ng co.ke com.gr com.pt com.es com.ro com.cy com.mt'.split(' '));
export function site(host) {
  if (/^[\d.]+$/.test(host) || host.includes(':')) return host;
  const p = host.split('.');
  return p.slice(TWO.has(p.slice(-2).join('.')) ? -3 : -2).join('.');
}
export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const defaults = {
  on: true, pauseUntil: 0, groups: {}, off: [], soft: [], dark: [], unlock: [], autoplay: false,
  yt: { on: true, skip: true, sponsor: true, cats: ['sponsor'], shorts: false, quality: '', noNext: false, awake: true, comments: false, focus: false }, channels: [],
  cookies: true, popups: true, windows: true, pops: [], gpc: true, links: true, notify: true, webrtc: false, thirdParty: false, warn: true, grab: true, grabOk: [], grabNo: [], loc: true, locYes: [], locNo: [],
  badge: true, updates: true, tellNew: true, filters: '', lists: [],
  theme: 'dark', accent: 'violet', lang: '', welcomed: false,
};
export function withDefaults(c) {
  const out = structuredClone(defaults);
  for (const k in c ?? {}) if (k in out) out[k] = k === 'yt' ? { ...out.yt, ...c.yt } : c[k];
  return out;
}
export const isOn = c => c.on && !(c.pauseUntil > Date.now());
export const patternsFor = hosts => hosts.flatMap(h => /^[\d.]+$/.test(h) || !h.includes('.') ? [`*://${h}/*`] : [`*://*.${h}/*`]);
// What people type as a site: "https://www.nu.nl/x" -> nu.nl
export function cleanHost(s) {
  s = s.trim().toLowerCase(); if (!s) return '';
  try { s = new URL(/^[a-z]+:\/\//.test(s) ? s : 'http://' + s).hostname; } catch { return ''; }
  return /^[a-z0-9.-]+$/.test(s) ? noWww(s) : '';
}

// The language picked in the settings, otherwise that of the browser.
export const isNl = c => (c.lang || (navigator.language.startsWith('nl') ? 'nl' : 'en')) === 'nl';
