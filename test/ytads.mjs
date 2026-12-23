// Goes through a row of videos in one tab, like a person, and counts ads. node ytads.mjs <ext|none> ids...
import { start, sleep, ready } from './lib.mjs';
const ext = process.argv[2] === 'none' ? null : process.argv[2], ids = process.argv.slice(3);
const b = await start(ext); if (ext?.startsWith('umbra')) await ready(b); else await sleep(ext ? 5000 : 0);
await b.ctx.addCookies([{ name: 'SOCS', value: 'CAI', domain: '.youtube.com', path: '/' }]);
const p = b.ctx.pages()[0]; const out = [];
await p.addInitScript(() => { addEventListener('DOMContentLoaded', () => { const r = window.ytInitialPlayerResponse; window.__ads = [r?.adPlacements?.length ?? 0, r?.adSlots?.length ?? 0, r?.playerAds?.length ?? 0]; }); });
for (const id of ids) {
  await p.goto('https://www.youtube.com/watch?v=' + id, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(e => console.log(e.message));
  let ad = 0, first = 0, s; const t0 = Date.now();
  while (Date.now() - t0 < 9000) { s = await p.evaluate(() => { const x = document.querySelector('.html5-video-player'), v = x?.querySelector('video'); if (v?.paused && !x.dataset.k) { x.dataset.k = 1; v.muted = true; v.play().catch(() => {}); } return { ad: !!x?.classList.contains('ad-showing'), t: v?.currentTime ?? 0, side: [...document.querySelectorAll('ytd-ad-slot-renderer,ytd-companion-slot-renderer,#masthead-ad')].filter(e => e.offsetHeight > 0).length }; }).catch(() => null); if (s?.ad) ad++; else if (s?.t > .3 && !first) first = Date.now() - t0; await sleep(250); }
  out.push(`${id} data=${await p.evaluate(() => window.__ads).catch(() => '')} ad=${ad / 4}s first=${first}ms at=${s?.t.toFixed(1)} side=${s?.side}`); if (ad && process.env.SHOT) await p.screenshot({ path: `ad-${process.argv[2]}.png` });
}
console.log(process.argv[2] + '\n  ' + out.join('\n  ')); await b.stop();
