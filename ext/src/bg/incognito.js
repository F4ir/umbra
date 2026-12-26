// Incognito mode in your normal browser. Everything stays as it is, only what comes in from now on is taken away again when you stop.
import { api, hostOf, PRIVATE, site } from '../../lib/shared.js';
import { change, getCfg } from './state.js';
import { saved } from './saved.js';

// What a site can put in the settings by itself, through a message on the page or a warning. It names sites, so it goes too.
const LISTS = ['off', 'soft', 'dark', 'unlock', 'pops', 'locYes', 'locNo', 'grabOk', 'grabNo', 'fakeOk', 'pasteOk', 'noHits'];
// { since, salt, cookies: {key: value}, firm: [site], lists, filters, was: {tab: url}, open: {tab: url}, sites: {origin: true when it was empty}, ending }. Old names are kept as a number only.
let mem;
const load = async () => mem ??= await saved('incognito') ?? null;
const keep = () => mem ? api.storage.local.set({ incognito: mem }) : api.storage.local.remove('incognito');
let t; const save = () => { t ??= setTimeout(() => { t = undefined; if (mem) keep().catch(() => {}); }, 300); };
let line = Promise.resolve(); const next = fn => { const p = line.then(fn); line = p.catch(() => {}); return p; };
const hash = (s, salt) => { let a = 0xdeadbeef ^ salt, b = 0x41c6ce57 ^ salt; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };

export const incognito = async () => { const m = PRIVATE ? null : await load(); return m && !m.ending ? { since: m.since, tabs: Object.keys(m.open).length } : null; };
export const incognitoOn = async () => !PRIVATE && !!await load();

// Also the cookies of a site inside another site.
const cookies = async () => { for (const q of [FIREFOX ? { firstPartyDomain: null, partitionKey: {} } : { partitionKey: {} }, {}]) try { return await api.cookies.getAll(q); } catch { } return []; };
const where = c => [c.domain, c.path, c.name, c.partitionKey?.topLevelSite ?? '', c.firstPartyDomain ?? ''].join('\n'), dom = c => site(c.domain.replace(/^\./, ''));
const normal = async () => (await api.tabs.query({})).filter(x => !x.incognito);

export const startIncognito = () => next(async () => {
  if (PRIVATE || await load()) return;
  const salt = crypto.getRandomValues(new Int32Array(1))[0], c = await getCfg(), all = await cookies();
  mem = { since: Date.now(), salt, cookies: Object.fromEntries(all.map(x => [hash(where(x), salt), hash(x.value, salt)])), firm: [...new Set(all.filter(x => x.httpOnly && !x.session).map(x => hash(dom(x), salt)))],
    lists: Object.fromEntries(LISTS.map(k => [k, c[k]])), filters: c.filters, was: Object.fromEntries((await normal()).map(x => [x.id, x.url || x.pendingUrl || ''])), open: {}, sites: {} };
  await keep();
});

// Which pages you open, and whether a site already had something of its own here.
export function watchIncognito(done) {
  if (PRIVATE) return;
  api.tabs.onCreated.addListener(async x => { const m = await load(); if (m && !m.ending && !x.incognito) { m.open[x.id] = ''; save(); } });
  api.tabs.onUpdated.addListener(async (id, x) => { if (!x.url) return; const m = await load(); if (m && id in m.open) { m.open[id] = hash(x.url, m.salt); save(); } });
  api.tabs.onReplaced?.addListener(async (now, old) => { const m = await load(); if (!m) return; for (const k of ['open', 'was']) if (old in m[k]) { m[k][now] = m[k][old]; delete m[k][old]; } save(); });
  api.tabs.onRemoved.addListener(async id => { const m = await load(); if (m && !m.ending) { delete m.open[id]; delete m.was[id]; save(); } });
  // The last window is closed: that ends it, as with a real private window.
  api.windows?.onRemoved.addListener(async () => { const m = await load(); if (m && !m.ending && !(await api.windows.getAll()).some(w => !w.incognito && w.type === 'normal')) await stopIncognito(done); });
  load().then(m => { if (m?.ending) stopIncognito(done); });
}
export async function firstLook(empty, s) {
  const m = await load(), origin = s.origin ?? (s.url ? new URL(s.url).origin : ''); if (!m || m.ending || s.tab?.incognito || s.frameId || !/^https?:/.test(origin) || origin in m.sites) return;
  m.sites[origin] = empty === true; save();
}

async function wipeCookies(m) {
  const firm = new Set(m.firm);
  // Something new goes. A cookie you already had stays, unless it now belongs to a login you did not have.
  const go = (await cookies()).filter(c => { const old = m.cookies[hash(where(c), m.salt)]; return old === undefined || c.httpOnly && old !== hash(c.value, m.salt) && !firm.has(hash(dom(c), m.salt)); });
  await Promise.all(go.map(c => api.cookies.remove({ url: `http${c.secure ? 's' : ''}://${c.domain.replace(/^\./, '')}${c.path}`, name: c.name, storeId: c.storeId, ...(c.partitionKey ? { partitionKey: c.partitionKey } : {}), ...(FIREFOX ? { firstPartyDomain: c.firstPartyDomain ?? '' } : {}) }).catch(() => {})));
}
async function wipe(m) {
  await wipeCookies(m);
  const origins = Object.keys(m.sites).filter(x => m.sites[x]), what = { localStorage: true, indexedDB: true, serviceWorkers: true };
  if (origins.length) await api.browsingData.remove(FIREFOX ? { hostnames: [...new Set(origins.flatMap(x => [hostOf(x), new URL(x).host]))] } : { origins }, FIREFOX ? what : { ...what, cacheStorage: true, fileSystems: true }).catch(() => {});
  await api.browsingData.remove({ since: m.since }, { history: true, downloads: true, formData: true, ...(FIREFOX ? {} : { cache: true }) }).catch(() => {});
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
// again: the browser was closed in between. Then the tabs have other numbers and are known by their address.
export const stopIncognito = (done, again = false) => next(async () => {
  const m = await load(); if (!m) return;
  m.ending = true; clearTimeout(t); t = undefined; await keep();
  const now = await normal(), marks = new Set(Object.values(m.open).filter(Boolean)), mine = x => again ? marks.has(hash(x.url || x.pendingUrl || '', m.salt)) : x.id in m.open, shut = now.filter(mine);
  if (shut.length && shut.length === now.length) await api.tabs.create({}).catch(() => {});
  if (shut.length) await api.tabs.remove(shut.map(x => x.id)).catch(() => {});
  // A tab you already had goes back to the site it was on.
  if (!again) await Promise.all(now.filter(x => !mine(x) && m.was[x.id] !== undefined && site(hostOf(x.url ?? '')) !== site(hostOf(m.was[x.id]))).map(x => api.tabs.update(x.id, { url: /^https?:/.test(m.was[x.id]) ? m.was[x.id] : FIREFOX ? 'about:blank' : 'chrome://newtab/' }).catch(() => {})));
  await sleep(500); await wipe(m);
  // A page can write something while it closes.
  await sleep(1500); await wipe(m);
  await change(c => { for (const k of LISTS) c[k] = c[k].filter(x => (m.lists[k] ?? c[k]).includes(x)); });
  const { filters } = await getCfg(); mem = null; await keep();
  await done(filters === m.filters ? null : m.filters);
});
