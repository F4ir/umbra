// YouTube extras: allow a channel, hide Shorts, sponsor skipping, next video by clicking.
import { start, sleep, ready } from './lib.mjs'; const b = await start('umbra-chrome'); await ready(b); let ok = 0, bad = 0; const t = (n, v, x = '') => { v ? ok++ : bad++; console.log((v ? 'ok   ' : 'FAIL ') + n + (v ? '' : ' ' + JSON.stringify(x))); };
await b.ctx.addCookies([{ name: 'SOCS', value: 'CAI', domain: '.youtube.com', path: '/' }]);
const part = process.argv[3] ?? 'all'; const ui = await b.ctx.newPage(); await ui.goto(`chrome-extension://${b.id}/options.html`); const send = m => ui.evaluate(m => chrome.runtime.sendMessage(m), m);
const p = await b.ctx.newPage(); p.on('request', r => /sponsor\.ajay/.test(r.url()) && console.log('direct', r.url()));
const vid = 'https://www.youtube.com/watch?v=0e3GPea1Tyg'; await p.goto(vid); const play = () => p.evaluate(() => { const v = document.querySelector('video'); if (v) { v.muted = true; v.play().catch(() => {}); } return v?.currentTime ?? 0; });
await sleep(5000); await play(); await sleep(1500);
if (part !== 'b') {
const id = await b.sw.evaluate(async () => (await chrome.tabs.query({})).find(x => x.url?.includes('youtube.com')).id);
const ch = await ui.evaluate(id => chrome.tabs.sendMessage(id, { what: 'channel' }, { frameId: 0 }), id); t('channel known', ch?.id?.startsWith('@') && ch.name, ch);
await send({ what: 'set', cfg: { channels: [ch] } }); await p.goto(vid); const how = () => p.evaluate(() => performance.getEntriesByType('navigation')[0].name).catch(() => ''); let w = Date.now(); while (Date.now() - w < 20000 && !(await how()).includes('umbra=off')) await sleep(250); t('channel allowed: page without blocking', (await how()).includes('umbra=off'), await how()); console.log('after', Date.now() - w, 'ms'); await sleep(3000);
let loads = 0; p.on('framenavigated', f => f === p.mainFrame() && loads++); t('ads data is there again', await p.evaluate(() => (window.ytInitialPlayerResponse?.adPlacements?.length ?? 0) > 0));
await sleep(9000); t('allowed page stays put', loads <= 1, loads); const next = '#related a[href^="/watch?v="]'; await p.waitForSelector(next, { timeout: 5000, state: 'attached' }).catch(() => console.log('no suggestions')); await p.evaluate(s => [...document.querySelectorAll(s)].find(a => !/mrbeast/i.test(a.closest('yt-lockup-view-model, ytd-compact-video-renderer, #related > *')?.innerText ?? ''))?.click(), next); await sleep(7000); t('other channel: blocking again', !(await how()).includes('umbra=off') && p.url().includes('/watch') && !p.url().includes('0e3GPea1Tyg'), p.url());
await send({ what: 'set', cfg: { channels: [] } });
}
if (part !== 'a') {
// click to the next video: how fast?
await p.goto(vid); await sleep(5000); await play(); await p.evaluate(() => document.querySelector('ytd-watch-next-secondary-results-renderer a[href^="/watch?v="]')?.click()); const t0 = Date.now(); let v0 = 0; while (Date.now() - t0 < 12000 && !(v0 > .2 && !p.url().includes('0e3GPea1Tyg'))) { await sleep(150); v0 = await play(); } console.log('next video after a click:', ((Date.now() - t0) / 1000).toFixed(1) + 's');
// sponsors: a video with a known segment
const seg = await ui.evaluate(async () => (await (await fetch('https://sponsor.ajay.app/api/skipSegments?videoID=0e3GPea1Tyg&categories=["sponsor"]')).json().catch(() => [])));
console.log('segments', JSON.stringify(seg).slice(0, 160)); if (seg[0]) { await p.goto(vid); const w = Date.now(); while (Date.now() - w < 25000 && !(await p.locator('.umbra-seg').count())) { await play(); await sleep(250); } console.log('sponsor known after', Date.now() - w, 'ms'); await p.evaluate(s => { document.querySelector('video').currentTime = s - 1; }, seg[0].segment[0]); const j = Date.now(); let now = 0; for (let i = 0; i < 40 && now < seg[0].segment[1] - .5; i++) { await sleep(250); now = await play(); } console.log('jump took', Date.now() - j, 'ms'); t('sponsor skipped', now >= seg[0].segment[1] - .5 && await p.locator('.umbra-toast').count() === 1, [now, seg[0].segment]); t('bar shows sponsors', await p.locator('.umbra-seg').count() > 0); t('message shown', await p.locator('.umbra-toast').count() === 1); await p.screenshot({ path: 'sponsor.png' }); }
// Shorts
await send({ what: 'set', cfg: { yt: { shorts: true } } }); await p.goto('https://www.youtube.com/shorts/' + (process.argv[2] ?? 'dQw4w9WgXcQ')); await sleep(2500); t('Short opens as video', p.url().includes('/watch'), p.url());
await p.goto('https://www.youtube.com/results?search_query=grappige+katten'); await sleep(3500); t('no Shorts in search', await p.evaluate(() => [...document.querySelectorAll('a[href^="/shorts/"]')].filter(e => e.offsetHeight).length) === 0, await p.evaluate(() => [...document.querySelectorAll('a[href^="/shorts/"]')].filter(e => e.offsetHeight).slice(0, 2).map(e => { const o = []; for (let x = e; x && x.localName !== 'ytd-search'; x = x.parentElement) if (x.localName.includes('-')) o.push(x.localName); return o.join(' < '); }))); t('results visible', await p.evaluate(() => [...document.querySelectorAll('ytd-video-renderer')].filter(e => e.offsetHeight).length) > 3);
}
console.log(`${ok} ok, ${bad} bad`, b.errors); await b.stop();
