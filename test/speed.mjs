// What does the extension cost per page? Loads a small local page with 3 frames 25 times, and one big page.
import http from 'node:http'; import { start, sleep, ready } from './lib.mjs';
const name = process.argv[2], ext = name === 'none' ? null : name, port = 8200 + process.argv[2].length;
const big = '<div class="a b-1"><p id="p1">x</p></div>'.repeat(4000).replace(/1/g, (m, i) => i);
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(q.url === '/big' ? `<!doctype html><body>${big}</body>` : q.url === '/f' ? '<!doctype html><p>frame' : '<!doctype html><body><p>hallo</p><iframe src=/f></iframe><iframe src=/f></iframe><iframe src=/f></iframe></body>'); }).listen(port);
const b = await start(ext); if (ext?.startsWith('umbra')) await ready(b); else await sleep(6000); await sleep(3000);
const V = process.argv[3]; if (V) { const u = await b.ctx.newPage(); await u.goto(`chrome-extension://${b.id}/options.html`); await u.evaluate(c => chrome.runtime.sendMessage({ what: 'set', cfg: c }), { a: { cookies: false }, b: { groups: { popups: false, privacy: false, malware: false, notify: false } }, c: { groups: { ads: false } } }[V]); await sleep(1500); await u.close(); }
const p = await b.ctx.newPage(), med = a => a.sort((x, y) => x - y)[a.length >> 1], run = async (u, n) => { const a = []; for (let i = 0; i < n; i++) { await p.goto(`http://localhost:${port}${u}`); a.push(await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return n.loadEventEnd - n.startTime; })); await sleep(60); } return med(a.slice(2)).toFixed(0) + 'ms'; };
const small = await run('/', 25), large = await run('/big', 12);
if (name.includes('abp')) { const w = b.ctx.serviceWorkers()[0]; console.log('abp', await w?.evaluate(async () => [(await chrome.declarativeNetRequest.getEnabledRulesets()).length, (await chrome.declarativeNetRequest.getDynamicRules()).length]).catch(e => e.message), b.ctx.pages().map(x => x.url())); }
const s = await b.ctx.newCDPSession(p); await s.send('HeapProfiler.collectGarbage'); console.log((name + (V ?? '')).padEnd(14), 'small+3 frames', small, 'big', large); srv.close(); await b.stop();
