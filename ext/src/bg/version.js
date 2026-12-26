// Is there a newer Umbra on GitHub? It cannot replace its own files, so it says so once at the bottom right of the screen.
import { api, isNl } from '../../lib/shared.js';
import { getCfg } from './state.js';
import { NEWEST, newer } from '../../lib/links.js';
import { saved } from './saved.js';
const now = () => chrome.runtime.getManifest().version;
export async function news() { const n = await saved('news'); return n && newer(n.v, now()) ? n.v : ''; }
export async function checkVersion(tell = true) {
  const r = await fetch(NEWEST, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('HTTP ' + r.status);
  const v = String((await r.json()).tag_name ?? '').replace(/^v/, ''); if (!/^\d+(\.\d+){1,3}$/.test(v)) throw new Error('version');
  const old = await saved('news'), is = newer(v, now()), told = old?.v === v && old.told; await api.storage.local.set({ news: { v, told: is && (told || tell) } });
  if (is && tell && !told) await show(v); return { v: is ? v : '' };
}
async function show(v) {
  const c = await getCfg(), nl = isNl(c);
  await api.notifications.create('version', { type: 'basic', iconUrl: chrome.runtime.getURL('icons/128.png'), title: nl ? `Umbra ${v} staat klaar` : `Umbra ${v} is ready`, message: nl ? 'Klik hier om bij te werken.' : 'Click here to update.' });
}
// Just updated with one click? The settings page went away with the old version, so it opens again and says that it worked.
export async function renewed() { const { again } = await api.storage.local.get('again'); if (!again) return; await api.storage.local.remove('again'); if (again === now()) await api.tabs.create({ url: chrome.runtime.getURL('options.html?new#app') }); }
export const watchVersion = () => api.notifications.onClicked.addListener(id => { if (id !== 'version') return; api.notifications.clear(id); api.tabs.create({ url: chrome.runtime.getURL('options.html#app') }); });
