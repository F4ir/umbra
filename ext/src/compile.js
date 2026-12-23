// Turns own filters, extra lists and daily list updates into rules. Runs outside the service worker because it is heavy.
import { compile, isYt, joinLists, onlyNew, prune, youtubeRules, YT_GROUPS } from '../../build/src/core.js';
console.log = () => {};

// job: { custom: text, lists: [{url,text}], groups: [{id, index, lists:[{url,text}]}] }
export async function run(job) {
  if (job.yt) return youtubeRules(job.yt, FIREFOX);
  const out = [];
  const pack = (r, extra) => ({ rules: [...r.rules, ...r.regex], hosts: r.hosts, regexHosts: r.regexHosts, generic: r.generic, broad: r.broad, off: r.genericOff, on: r.genericOn, popup: r.popup, scriptlets: r.scriptlets.map(s => ({ a: s.args, t: !!s.trustedSource, m: s.matches ?? [], x: s.excludeMatches ?? [] })), ...extra });
  if (job.custom?.trim()) out.push(pack(await compile(prune(job.custom, FIREFOX), { firefox: FIREFOX, trusted: true }), { kind: 'custom' }));
  for (const l of job.lists ?? []) out.push(pack(await compile(prune(joinLists([l]), FIREFOX), { firefox: FIREFOX }), { kind: 'list', url: l.url }));
  if (job.groups?.length) {
    const known = new Uint32Array(await (await fetch(chrome.runtime.getURL('data/lines.bin'))).arrayBuffer());
    for (const g of job.groups) {
      const text = prune(joinLists(g.lists), FIREFOX), fresh = onlyNew(text, known);
      const extra = { kind: 'group', id: g.id, index: g.index, lines: fresh.split('\n').filter(l => l && !l.startsWith('!')).length };
      if (g.id === 'malware') extra.docs = (await compile(text, { firefox: FIREFOX })).hostsOnly;
      const r = await compile(fresh, { firefox: FIREFOX });
      // Page scripts for YouTube go their own way, see bg/youtube.js.
      if (YT_GROUPS.includes(g.id)) r.scriptlets = r.scriptlets.filter(s => !isYt(s));
      out.push(pack(r, extra));
    }
  }
  return out;
}
if (!FIREFOX) chrome.runtime.onMessage.addListener((m, s, reply) => {
  if (m?.to !== 'compile') return;
  (async () => {
    try {
      const { job } = await new Promise(r => chrome.runtime.sendMessage({ what: 'compile-job' }, r));
      reply({ ok: await run(job) });
    } catch (e) { reply({ error: String(e?.message ?? e) }); }
  })();
  return true;
});

