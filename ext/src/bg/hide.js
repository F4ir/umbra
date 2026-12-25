// Hiding leftovers on pages, and page scripts from updates and own filters.
import { api, BUCKETS, bucketOf, chain, entities, hostOf, inList, isOn } from '../../lib/shared.js';
import { data, file, getCfg, groupOn } from './state.js';
import { partOn } from './rules.js';
import { saved } from './saved.js';

// The hide rules per site live in storage, spread over small pieces, so a page only reads what it needs.
export async function loadCosmetic() {
  const { stamp } = await data('data/groups.json');
  // Same version and every piece still there: nothing to do.
  const have = new Set(await api.storage.local.getKeys?.() ?? []), all = !have.size || have.has('rx') && Array.from({ length: BUCKETS }, (_, i) => 'h' + i).every(k => have.has(k));
  if (all && (await api.storage.local.get('cosmeticStamp')).cosmeticStamp === stamp) return;
  const { buckets, rx } = await file('data/cosmetic.json');
  await api.storage.local.set({ ...Object.fromEntries(buckets.map((b, i) => ['h' + i, b])), rx });
  await api.storage.local.set({ cosmeticStamp: stamp });
}

let memo;
export function forgetHide() { memo = undefined; }
const load = () => memo ??= (async () => {
  const c = await getCfg(), { groups } = await data('data/groups.json'), all = await data('data/generic.json');
  const want = new Set(groups.filter(g => groupOn(c, g)).map(g => g.id));
  const parts = groups.flatMap((g, i) => want.has(g.id) ? [all[i]] : []);
  const dyn = await saved('dyn');
  const live = (dyn?.parts ?? []).filter(p => partOn(c, want, p));
  for (const p of live) parts.push({ k: p.generic, b: p.broad, off: p.off, on: p.on });
  const scripts = live.flatMap(p => p.scriptlets);
  return { keys: parts.map(p => p.k), broad: [...new Set(parts.flatMap(p => p.b))], off: new Set(parts.flatMap(p => p.off)), on: new Set(parts.flatMap(p => p.on)), scripts };
})();

const css = sels => sels.map(s => s + '{display:none!important}').join('\n');
const target = s => ({ tabId: s.tab.id, frameIds: [s.frameId] });
export const insert = (s, text) => api.scripting.insertCSS({ target: target(s), css: text, origin: 'USER' }).catch(() => {});

export async function generic(m, sender) {
  const g = await load(), hosts = chain(m.host);
  if (hosts.some(h => g.off.has(h)) && !hosts.some(h => g.on.has(h))) return { stop: true };
  const except = new Set(m.except), out = new Set();
  if (m.first) for (const s of g.broad) if (!except.has(s)) out.add(s);
  for (const k of m.keys) for (const map of g.keys) if (Object.hasOwn(map, k)) for (const s of map[k]) if (!except.has(s)) out.add(s);
  if (out.size) await insert(sender, css([...out]));
  return {};
}
export async function procedural(sender) { await api.scripting.executeScript({ target: target(sender), files: ['content/procedural.js'], injectImmediately: true }).catch(() => {}); return {}; }

// Page scripts that came with an update or that you wrote yourself.
export async function runScripts(d) {
  if (!/^https?:/.test(d.url)) return;
  const c = await getCfg(); if (!isOn(c)) return;
  const { scripts } = await load(); if (!scripts.length) return;
  const host = hostOf(d.url); if (!host || inList(host, [...c.off, ...c.soft])) return;
  const url = d.url.replace(/^https?:\/\//, ''), names = new Set([...chain(host), ...entities(host), '*']);
  const hit = h => names.has(h) || (h.startsWith('/') ? safeTest(h.slice(1, -1), host) : h.includes('/') && (url.startsWith(h) || url.includes('.' + h)));
  const stop = new Set(scripts.filter(s => !s.m.length && s.x.some(hit)).map(s => JSON.stringify(s.a)));
  if (stop.has('[]')) return;
  const todo = scripts.filter(s => s.m.some(hit) && !s.x.some(hit) && !stop.has(JSON.stringify(s.a))).map(s => [s.a[0].replace(/\.js$/, '') + '.js', s.t, ...s.a.slice(1)]);
  if (!todo.length) return;
  const t = { tabId: d.tabId, frameIds: [d.frameId] };
  api.scripting.executeScript({ target: t, world: 'MAIN', injectImmediately: true, func: x => { self.$umbraTodo = x; }, args: [todo] }).catch(() => {});
  api.scripting.executeScript({ target: t, world: 'MAIN', injectImmediately: true, files: ['scriptlets/all.js'] }).catch(() => {});
}
const safeTest = (re, s) => { try { return new RegExp(re).test(s); } catch { return false; } };

// Hide rules from updates, own filters and extra lists: same shape as the built-in ones.
export async function storeDynamic(parts) {
  const { groups } = await data('data/groups.json'), b = {}, rx = [];
  for (const p of parts) {
    const gi = p.kind === 'group' ? p.index : p.kind === 'custom' ? 'c' : 'l' + p.url;
    for (const [h, s] of Object.entries(p.hosts)) ((b['u' + bucketOf(h)] ??= {})[h] ??= {})[gi] = s;
    for (const [re, s] of Object.entries(p.regexHosts)) rx.push([gi, re, s]);
  }
  await api.storage.local.remove(Array.from({ length: BUCKETS }, (_, i) => 'u' + i).filter(k => !b[k]));
  await api.storage.local.set({ ...b, urx: rx });
}
