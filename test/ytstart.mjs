// How long until the video itself plays? node ytstart.mjs <ext|none> ids... (each video in the same tab, up to 14 s)
import { start, sleep, ready } from './lib.mjs';
const ext = process.argv[2] === 'none' ? null : process.argv[2], ids = process.argv.slice(3);
const b = await start(ext); if (ext?.startsWith('umbra')) await ready(b); else await sleep(ext ? 6000 : 0);
await b.ctx.addCookies([{ name: 'SOCS', value: 'CAI', domain: '.youtube.com', path: '/' }]);
const p = await b.ctx.newPage(); for (const x of b.ctx.pages()) if (x !== p) await x.close(); const out = []; const reqs = [];
p.on('request', r => { if (/youtubei\/v1\/player/.test(r.url())) { let d = ''; try { const j = JSON.parse(r.postData()); d = (j.context.client.clientScreen ?? '-') + ' ' + (j.params ?? '-') + ' ' + (/; (\w+)\)/.exec(j.context.client.userAgent)?.[1] ?? ''); } catch {} reqs.push(d); } });
for (const id of ids) {
  const t0 = Date.now(); let ad = 0, first = null, s;
  await p.goto('https://www.youtube.com/watch?v=' + id, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(e => console.log(e.message));
  while (Date.now() - t0 < 14000 && first === null) { s = await p.evaluate(() => { const x = document.querySelector('.html5-video-player'), v = x?.querySelector('video'); if (v?.paused && !x.dataset.k) { x.dataset.k = 1; v.muted = true; v.play().catch(() => {}); } return { ad: !!x?.classList.contains('ad-showing'), t: v?.currentTime ?? 0, c: x?.className.match(/(unstarted|buffering|playing|paused|ended)-mode/)?.[1] }; }).catch(() => null); if (s?.ad) ad++; else if (s?.t > .2) first = Date.now() - t0; await sleep(200); }
  out.push(`${id} start=${first === null ? 'NO (' + s?.c + ')' : (first / 1000).toFixed(1) + 's'}${ad ? ' ad=' + (ad / 5).toFixed(1) + 's' : ''}`); reqs.length && out.push('  [' + reqs.splice(0).join(', ') + ']'); await sleep(1200);
}
console.log(process.argv[2].padEnd(14), out.join(' | ')); await b.stop();
