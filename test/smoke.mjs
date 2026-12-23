import { start, sleep, ready } from './lib.mjs';
const t0 = Date.now(), b = await start('umbra-chrome'); console.log('id', b.id);
try { console.log(await ready(b), Date.now() - t0 + 'ms'); } catch (e) { console.log(String(e)); }
console.log(await b.sw.evaluate(async () => ({ on: await chrome.declarativeNetRequest.getEnabledRulesets(), left: await chrome.declarativeNetRequest.getAvailableStaticRuleCount(), scripts: (await chrome.scripting.getRegisteredContentScripts()).map(s => s.id + ':' + s.js.length) })));
const p = await b.ctx.newPage();
await p.goto('https://www.nu.nl/', { waitUntil: 'load', timeout: 40000 }).catch(e => console.log(e.message)); await sleep(4000);
await p.screenshot({ path: 'nu.png' });
const id = await b.sw.evaluate(async () => (await chrome.tabs.query({})).find(t => t.url?.includes('nu.nl'))?.id);
const q = await b.ctx.newPage(); q.on('pageerror', e => console.log('popup', e.message)); await q.setViewportSize({ width: 372, height: 640 });
await q.goto(`chrome-extension://${b.id}/popup.html?tab=${id}`); await sleep(900); await q.screenshot({ path: 'popup.png' });
console.log((await q.innerText('body')).slice(0, 400));
const o = await b.ctx.newPage(); o.on('pageerror', e => console.log('options', e.message));
for (const x of ['welkom', 'home', 'block', 'calm', 'privacy', 'yt', 'sites', 'rules', 'look', 'app']) { await o.goto(`chrome-extension://${b.id}/options.html#${x}`); if (x === 'home') await o.reload(); await sleep(500); await o.screenshot({ path: `opt-${x}.png`, fullPage: true }); }
console.log('errors', b.errors); await b.stop();
