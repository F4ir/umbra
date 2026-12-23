// Plays videos and reports ads. node youtube.mjs <extension folder or none> <video ids...>
import { start, sleep, ready } from './lib.mjs';
const ext = process.argv[2] === 'none' ? null : process.argv[2], ids = process.argv.slice(3);
const b = await start(ext); if (ext?.startsWith('umbra')) await ready(b); else await sleep(ext ? 5000 : 0);
await b.ctx.addCookies([{ name: 'SOCS', value: 'CAI', domain: '.youtube.com', path: '/' }]);
const one = async id => {
  const p = await b.ctx.newPage(); const t0 = Date.now(); let ad = 0, start = 0, api = null;
  await p.addInitScript(() => { addEventListener('DOMContentLoaded', () => { try { const r = window.ytInitialPlayerResponse; window.__ads = { place: r?.adPlacements?.length ?? 0, slots: r?.adSlots?.length ?? 0, player: r?.playerAds?.length ?? 0, status: r?.playabilityStatus?.status }; } catch (e) { window.__ads = String(e); } }); });
  await p.goto('https://www.youtube.com/watch?v=' + id, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(e => console.log(e.message));
  for (let i = 0; i < 44; i++) {
    const s = await p.evaluate(() => { const x = document.querySelector('.html5-video-player'), v = x?.querySelector('video'); if (v?.paused && !x.dataset.k) { x.dataset.k = 1; v.muted = true; v.play().catch(() => {}); } return { ad: !!x?.classList.contains('ad-showing'), t: v?.currentTime ?? 0, wall: !!document.querySelector('ytd-enforcement-message-view-model'), err: document.querySelector('.ytp-error')?.innerText, side: [...document.querySelectorAll('ytd-ad-slot-renderer,ytd-companion-slot-renderer,ytd-promoted-sparkles-web-renderer,#masthead-ad,ytd-banner-promo-renderer')].filter(e => e.offsetHeight > 0).length }; }).catch(() => null);
    if (s) { api = s; if (s.ad) ad++; else if (s.t > 0.5 && !start) start = Date.now() - t0; } await sleep(500);
  }
  console.log(id, JSON.stringify({ data: await p.evaluate(() => window.__ads).catch(() => null), adSeconds: ad / 2, startMs: start, ...api, url: p.url().slice(23) }));
  if (process.env.SHOT) await p.screenshot({ path: `yt-${process.argv[2]}-${id}.png` }); await p.close();
};
await Promise.all(ids.map(one)); if (ext) console.log('errors', b.errors); await b.stop();
