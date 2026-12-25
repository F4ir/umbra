// Daily: gets the newest filter lists, and only adds what this version does not know yet.
import { api } from '../../lib/shared.js';
import { change, data, getCfg, groupOn } from './state.js';
import { forgetHide, storeDynamic } from './hide.js';
import { applyRules } from './rules.js';
import { GRAB, readGrab } from '../../lib/grab.js';
import { saved } from './saved.js';

let job;
export const takeJob = () => ({ job });
export async function compile(j) {
  if (FIREFOX) return (await import(chrome.runtime.getURL('compile.js'))).run(j);
  job = j;
  if (!(await chrome.offscreen.hasDocument())) await chrome.offscreen.createDocument({ url: 'compile.html', reasons: ['DOM_PARSER'], justification: 'Convert filter lists' });
  try {
    for (let i = 0; ; i++) {
      const r = await chrome.runtime.sendMessage({ to: 'compile' }).catch(() => null);
      if (r?.ok) return r.ok;
      if (r?.error) throw new Error(r.error);
      if (i > 20) throw new Error('compile');
      await new Promise(x => setTimeout(x, 100));
    }
  } finally { job = undefined; await chrome.offscreen.closeDocument().catch(() => {}); }
}
let queue = Promise.resolve();
export const line = fn => { const p = queue.then(fn); queue = p.catch(() => {}); return p; };
// Far bigger than any real list. Without an end to it, one wrong address could fill the memory.
const MOST = 3e7;
// A server that stops answering may not hold up the other lists, and certainly not the rules for YouTube. A slow one gets its time as long as something comes in.
export async function get(url) {
  const stop = new AbortController(), quit = () => stop.abort(new Error('slow')), end = setTimeout(quit, 120000); let t = setTimeout(quit, 20000);
  try {
    const r = await fetch(url, { cache: 'no-cache', credentials: 'omit', signal: stop.signal }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const how = new TextDecoder(), from = r.body.getReader(); let text = '', n = 0;
    for (;;) {
      const { done, value } = await from.read(); if (done) break;
      clearTimeout(t); t = setTimeout(quit, 20000); if ((n += value.length) > MOST) throw new Error('too big'); text += how.decode(value, { stream: true });
    }
    text += how.decode(); if (/^\s*<(!doctype|html)/i.test(text)) throw new Error('html'); return text;
  } finally { clearTimeout(t); clearTimeout(end); stop.abort(); }
}

async function save(parts, extra = {}) {
  const dyn = await saved('dyn') ?? {};
  await storeDynamic(parts);
  await api.storage.local.set({ dyn: { ...dyn, ...extra, parts } });
  forgetHide(); await applyRules();
}
const current = async () => (await saved('dyn'))?.parts ?? [];

// The text itself, or what to do with the text that is there: two changes right after each other both count.
export const saveFilters = x => line(async () => {
  const text = (await change(c => { c.filters = typeof x === 'function' ? x(c.filters) : String(x); })).filters;
  const parts = (await current()).filter(p => p.kind !== 'custom');
  if (text.trim()) parts.push(...await compile({ custom: text }));
  await save(parts);
  const p = parts.find(x => x.kind === 'custom');
  return { network: p?.rules.length ?? 0, hide: p ? Object.keys(p.hosts).length + Object.keys(p.regexHosts).length + Object.keys(p.generic).length + p.broad.length : 0, scripts: p?.scriptlets.length ?? 0 };
});
export const addList = url => line(async () => {
  const text = await get(url), name = /^!\s*Title:\s*(.+)$/mi.exec(text)?.[1].trim().slice(0, 80) ?? new URL(url).hostname;
  const [p] = await compile({ lists: [{ url, text }] });
  const count = p.rules.length + Object.keys(p.hosts).length + Object.keys(p.generic).length + p.broad.length;
  if (!count) throw new Error('empty');
  await change(c => { c.lists = [...c.lists.filter(l => l.url !== url), { url, name, on: true, count, time: Date.now() }]; });
  await save([...(await current()).filter(x => x.url !== url), p]);
});
export const removeList = url => line(async () => { await change(c => { c.lists = c.lists.filter(l => l.url !== url); }); await save((await current()).filter(p => p.url !== url)); });

export const update = () => line(async () => {
  const c = await getCfg(), { groups } = await data('data/groups.json');
  const jobs = [], failed = [];
  await Promise.all(groups.map(async (g, index) => {
    if (!groupOn(c, g)) return;
    try { jobs.push({ id: g.id, index, lists: await Promise.all(g.urls.map(async url => ({ url, text: await get(url) }))) }); } catch { failed.push(g.id); }
  }));
  const grab = c.grab ? readGrab(await get(GRAB).catch(() => '')) : [];
  const lists = [];
  await Promise.all(c.lists.map(async l => { try { lists.push({ url: l.url, text: await get(l.url) }); } catch { failed.push(l.url); } }));
  if (!jobs.length && failed.length) throw new Error('offline');
  const fresh = await compile({ groups: jobs, lists });
  const keep = (await current()).filter(p => p.kind === 'custom' || failed.includes(p.id) || failed.includes(p.url));
  // Half a list of unsafe sites would be worse than the one from before.
  const docs = fresh.find(p => p.docs?.length > 2000)?.docs; for (const p of fresh) delete p.docs;
  const lines = fresh.reduce((n, p) => n + (p.lines ?? 0), 0);
  const before = (await saved('dyn'))?.lines ?? 0;
  await save([...keep, ...fresh], { time: Date.now(), lines, stamp: (await data('data/groups.json')).stamp, ...(docs ? { docs } : {}), ...(grab.length ? { grab } : {}) });
  return { lines: Math.max(0, lines - before), failed };
});
// After a new version the old additions no longer fit.
export async function afterInstall() {
  const { stamp } = await data('data/groups.json'), dyn = await saved('dyn'), { filters } = await getCfg();
  // Your own rules are not among them any more: make them again.
  if (filters.trim() && !dyn?.parts.some(p => p.kind === 'custom')) await saveFilters(filters).catch(() => {});
  if (!dyn || dyn.stamp === stamp) return;
  const parts = (await current()).filter(p => p.kind !== 'group'); await storeDynamic(parts); await api.storage.local.set({ dyn: { parts, stamp } });
}
