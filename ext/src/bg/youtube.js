// Keeps YouTube working: fetches its rules often, and at once when the page says something went wrong.
import { api } from '../../lib/shared.js';
import { data, getCfg } from './state.js';
import { compile, get, line } from './updates.js';
import { saved } from './saved.js';

const MIN = 60000;
export const ytState = async () => await saved('yt') ?? {};
const put = async o => { const s = { ...await ytState(), ...o }; await api.storage.local.set({ yt: s }); return s; };

// Always the complete set. Fewer than 5 rules means something is wrong with the list, then the old ones stay.
export const checkYoutube = () => line(async () => {
  const { groups } = await data('data/groups.json');
  const lists = await Promise.all(groups.filter(g => g.id === 'ads' || g.id === 'privacy').flatMap(g => g.urls).filter(u => u.startsWith('https://ublockorigin.github.io/')).map(async url => ({ url, text: await get(url) })));
  const r = await compile({ yt: lists }), old = await ytState();
  if (r.length < 5) throw new Error('rules');
  const same = JSON.stringify(old.r) === JSON.stringify(r);
  // New rules: leave the emergency mode, they are made to fix exactly this.
  return put({ r, t: Date.now(), checked: Date.now(), ...(same ? {} : { changed: Date.now(), calm: 0 }) });
});
let busy;
// why: ad = an ad got through, stuck = the video does not start.
export async function trouble(why) {
  const was = await ytState();
  // Also stuck without our rules: then it is the connection or the video, so the rules go back on.
  if (why === 'stuck' && was.calm > Date.now()) { await put({ calm: 0 }); return {}; }
  const s = await put({ [why]: Date.now(), [why + 'N']: (was[why + 'N'] ?? 0) + 1 });
  const c = await getCfg();
  if (c.updates && !(Date.now() - (s.checked ?? 0) < 15 * MIN)) { busy ??= checkYoutube().catch(() => put({ checked: Date.now() - 10 * MIN })).finally(() => { busy = undefined; }); const n = await busy; if (n?.changed > Date.now() - MIN) return { again: true }; }
  // Nothing newer and it still does not start: then our own rules may be what breaks it. Without them for six hours, with the safety net.
  if (why === 'stuck' && !(Date.now() - (s.calmed ?? 0) < 30 * MIN)) { await put({ calm: Date.now() + 360 * MIN, calmed: Date.now() }); return { again: true }; }
  return {};
}
export const fine = async () => { const s = await ytState(); if (!(Date.now() - (s.ok ?? 0) < 5 * MIN)) await put({ ok: Date.now() }); };
