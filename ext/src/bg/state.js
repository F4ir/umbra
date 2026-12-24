import { api, withDefaults } from '../../lib/shared.js';
export const file = f => fetch(chrome.runtime.getURL(f)).then(r => f.endsWith('.json') ? r.json() : r.text());
const cache = {};
export const data = f => cache[f] ??= file(f).catch(e => { delete cache[f]; throw e; });

let cfgP;
export const getCfg = () => cfgP ??= api.storage.local.get('cfg').then(r => withDefaults(r.cfg));
let chainP = Promise.resolve();
// Changes run one after another, so two quick clicks never overwrite each other.
export function change(fn) {
  const p = chainP.then(async () => { let c = structuredClone(await getCfg()); await fn(c); c = withDefaults(c); cfgP = Promise.resolve(c); await api.storage.local.set({ cfg: c }); return c; });
  chainP = p.catch(() => {}); return p;
}
export const groupOn = (c, g) => g.id === 'cookies' ? c.cookies : c.groups[g.id] ?? g.on;
export const serial = fn => { let last = Promise.resolve(), again = false; return () => { if (again) return last; again = true; return last = last.catch(() => {}).then(() => { again = false; return fn(); }); }; };
