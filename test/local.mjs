// Checks every feature on own test pages (no internet needed, except where noted).
import http from 'node:http'; import https from 'node:https'; import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import { start, sleep, ready } from './lib.mjs';
let ok = 0, bad = 0; const t = (n, v, x = '') => { v ? ok++ : bad++; console.log((v ? 'ok   ' : 'FAIL ') + n + (v ? '' : ' ' + JSON.stringify(x))); };
const hits = []; const heads = {};
const page = `<!doctype html><title>t</title><body><h1>Pagina</h1><div class="ad-banner-300" id="g1" style="height:90px;width:300px">AD</div><div id="own" class="mybox" style="height:50px;width:300px">eigen</div><div id="content" style="height:30px">inhoud</div>
<a id="out" href="https://www.google.com/url?q=https://example.org/x&sa=D">link</a>
<script>window.noted=null;window.gpc=navigator.globalPrivacyControl;try{Notification.requestPermission().then(r=>window.noted=r)}catch(e){window.noted='err'}
for (const u of ['https://securepubads.g.doubleclick.net/tag/js/gpt.js','https://www.google-analytics.com/analytics.js','https://cdn.taboola.com/libtrc/x/loader.js','https://ok.example/lib.js']){const s=document.createElement('script');s.src=u;s.onload=()=>(window.L??=[]).push(u);document.head.append(s)}
setTimeout(()=>{const d=document.createElement('div');d.className='ad-banner-728x90 adsbygoogle';d.id='late';d.style.height='90px';d.textContent='laat';document.body.append(d)},700);
</script></body>`;
const b = await start('umbra-chrome', { args: ['--host-resolver-rules=MAP *:443 127.0.0.1:8443,MAP * 127.0.0.1:8099,EXCLUDE localhost', '--ignore-certificate-errors', '--unsafely-treat-insecure-origin-as-secure=http://test.example,http://sub.test.example'] });
const handler = (q, r) => { hits.push(q.headers.host + q.url); heads[q.headers.host + q.url.split('?')[0]] = q.headers; if (q.url.startsWith('/list.txt')) { r.setHeader('content-type', 'text/plain'); r.end('! Title: Testlijst\nother.example##.uitlijst\n||geblokkeerd.example^\n'); return; } r.setHeader('content-type', q.url.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8'); r.end(q.url.endsWith('.js') ? 'window.x=1' : q.headers.host.startsWith('other') ? '<div class="uitlijst" id="u">u</div><div id="keep">k</div>' : page); };
if (!fs.existsSync('k.pem')) execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', 'k.pem', '-out', 'c.pem', '-days', '30', '-subj', '/CN=test'], { stdio: 'ignore' });
const H = http.createServer(handler), T = https.createServer({ key: fs.readFileSync('k.pem'), cert: fs.readFileSync('c.pem') }, handler);
H.listen(8099); T.listen(8443); const srv = { close() { H.closeAllConnections(); T.closeAllConnections(); H.close(); T.close(); } };
await ready(b); const ui = await b.ctx.newPage(); await ui.goto(`chrome-extension://${b.id}/options.html`); const errs = []; ui.on('pageerror', e => errs.push(e.message));
const send = m => ui.evaluate(m => chrome.runtime.sendMessage(m), m);
const open = async u => { const p = await b.ctx.newPage(); await p.goto(u); await sleep(1500); return p; };
const seen = (p, s) => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.offsetHeight > 0; }, s);
const cur = () => b.sw.evaluate(async () => (await chrome.tabs.query({})).filter(x => x.url?.includes('test.example')).at(-1)?.id);

let p = await open('http://test.example/?utm_source=a&utm_medium=b&x=1');
t('ad box hidden', !(await seen(p, '#g1'))); t('late ad hidden', !(await seen(p, '#late'))); t('content visible', await seen(p, '#content') && await seen(p, '#own'));
t('tracking codes removed', p.url() === 'http://test.example/?x=1', p.url());
t('gpc in page', await p.evaluate(() => window.gpc) === true); t('gpc header', heads['test.example/']?.['sec-gpc'] === '1', heads['test.example/']);
t('notification request refused', await p.evaluate(() => window.noted) === 'denied', await p.evaluate(() => window.noted));
t('ad network never reached', !hits.some(h => /doubleclick|google-analytics|taboola/.test(h)), hits);
const id = await cur(); let d = await send({ what: 'tab', id });
t('companies counted', d.blocked >= 3 && d.who['=Taboola|a']?.b >= 1, d);
await b.sw.evaluate(() => 0); t('badge', +(await b.sw.evaluate(id => chrome.action.getBadgeText({ tabId: id }), id)) === d.blocked, d.blocked);
// off for this site
await send({ what: 'site', host: 'www.test.example', off: true }); hits.length = 0; await p.reload(); await sleep(1500);
t('site off: ads back', await seen(p, '#g1') && hits.some(h => /doubleclick|taboola/.test(h)) || await seen(p, '#g1'), hits);
await send({ what: 'site', host: 'test.example', off: false }); await p.reload(); await sleep(1500); t('site on again', !(await seen(p, '#g1')));
// pause
await send({ what: 'set', cfg: { pauseUntil: Date.now() + 4000 } }); await p.reload(); await sleep(900); t('paused: everything shows', await seen(p, '#g1')); 
t('paused: no rules', (await b.sw.evaluate(() => chrome.declarativeNetRequest.getEnabledRulesets())).length === 0);
// own filters
let r = await send({ what: 'set', cfg: { pauseUntil: 0 } });
r = await send({ what: 'filters', text: 'test.example##.mybox\ntest.example##+js(set-constant, eigenScript, 7)\n||ok.example^\ntest.example##h1:has-text(Pagina)' }); t('own filters saved', r.network === 1 && r.scripts === 1 && r.hide >= 1, r);
hits.length = 0; await p.goto('http://test.example/a'); await sleep(1700); t('own hide rule', !(await seen(p, '#own'))); t('own text rule', !(await seen(p, 'h1'))); t('own network rule', !hits.some(h => h.startsWith('ok.example')), hits); t('own page script', await p.evaluate(() => window.eigenScript) === 7);
r = await send({ what: 'filters', text: '' }); await p.goto('http://test.example/b'); await sleep(1500); t('own rules gone', await seen(p, '#own') && await seen(p, 'h1'));
// extra list
r = await send({ what: 'addList', url: 'http://lists.example/list.txt' }); t('list added', !r.error, r); let o = await open('http://other.example/'); t('list hides', !(await seen(o, '#u')) && await seen(o, '#keep'));
t('list name', (await send({ what: 'get' })).cfg.lists[0]?.name === 'Testlijst'); r = await send({ what: 'addList', url: 'http://test.example/' }); t('web page is no list', !!r.error);
await send({ what: 'toggleList', url: 'http://lists.example/list.txt', on: false }); await o.reload(); await sleep(800); t('list off', await seen(o, '#u')); await send({ what: 'removeList', url: 'http://lists.example/list.txt' });
// unsafe site
const bh = await b.sw.evaluate(async () => (await (await fetch(chrome.runtime.getURL('data/hosts.txt'))).text()).split('\n').find(h => /^[a-z]+\.[a-z]+$/.test(h)));
const w = await b.ctx.newPage(); await w.goto('http://' + bh + '/').catch(() => {}); await sleep(600); t('warning page', w.url().includes('blocked.html'), w.url()); t('warning names the site', (await w.innerText('body')).includes(bh));
await sleep(900); await w.getByText('Toch openen').click(); await sleep(1200); t('open anyway', w.url() === 'http://' + bh + '/', w.url()); await w.close();
// popups
const ad = await b.sw.evaluate(async () => (await (await fetch(chrome.runtime.getURL('data/net.json'))).json()).popup.ads.block.find(h => /^[a-z]+\.com$/.test(h)));
await p.bringToFront(); let n = b.ctx.pages().length; await p.evaluate(u => { const a = document.createElement('button'); a.id = 'pp'; a.textContent = 'x'; a.style.cssText = 'position:fixed;top:0;left:0;z-index:9'; a.onclick = () => { window.open(a.dataset.n ? 'http://other.example/' : u); a.dataset.n = 1; }; document.body.append(a); }, `http://${ad}/x`); p.mouse.click(8, 8).catch(() => {}); await sleep(1500);
t('ad window closed', b.ctx.pages().length === n, b.ctx.pages().map(x => x.url())); await p.bringToFront(); p.mouse.click(8, 8).catch(() => {}); await sleep(1500);
t('uninvited window closed', b.ctx.pages().length === n, [n, b.ctx.pages().map(x => x.url())]);
// links
const g = await open('https://www.bing.com/'); await g.evaluate(() => { document.body.innerHTML = '<a id=a href="https://www.bing.com/ck/a?!&&p=1&u=a1aHR0cHM6Ly9leGFtcGxlLm9yZy94&ntb=1">x</a><a id=b href="https://l.facebook.com/l.php?u=https%3A%2F%2Fexample.org%2Fy%3Ffbclid%3D1&h=2">y</a>'; for (const x of document.querySelectorAll('a')) x.addEventListener('click', e => e.preventDefault()); }); await g.click('#a'); await g.click('#b');
t('link detours', (await g.evaluate(() => [a.href, b.href])).join() === 'https://example.org/x,https://example.org/y', await g.evaluate(() => [a.href, b.href]));
// picker
console.log('picker'); await p.bringToFront(); await p.goto('http://test.example/c', { timeout: 8000 }); await sleep(900); await send({ what: 'pick', id: await cur() }); await sleep(400); await p.mouse.move(100, 220); const box = await p.locator('#own').boundingBox(); await p.mouse.move(box.x + 20, box.y + 20); await p.mouse.click(box.x + 20, box.y + 20); await sleep(300); await p.screenshot({ path: 'picker.png' });
const vw = p.viewportSize(); // the bar sits in a closed shadow root: click the purple button by place
for (let x = vw.width / 2 - 40; x < vw.width / 2 + 180 && await seen(p, '#own'); x += 20) { await p.mouse.click(x, vw.height - 50); await sleep(60); }
await sleep(1500); t('picker hides', !(await seen(p, '#own'))); t('picker saves a rule', /test\.example##.*(own|mybox)/.test((await send({ what: 'get' })).cfg.filters), (await send({ what: 'get' })).cfg.filters); await p.goto('http://test.example/d'); await sleep(1500); t('still hidden after reload', !(await seen(p, '#own')));
// stats, backup, language groups
await sleep(3200); const s = await send({ what: 'stats' }); t('stats', s.total.b > 5 && s.total.p === 2 && s.total.m === 1, s.total);
const cfg = (await send({ what: 'get' })).cfg; await send({ what: 'set', cfg: { badge: false, groups: { de: true, ads: false } } }); await sleep(300); let en = await b.sw.evaluate(() => chrome.declarativeNetRequest.getEnabledRulesets()); t('group switches', en.includes('de') && !en.includes('ads'), en);
r = await send({ what: 'restore', cfg }); await sleep(300); en = await b.sw.evaluate(() => chrome.declarativeNetRequest.getEnabledRulesets()); t('backup restored', en.includes('ads') && !en.includes('de') && (await send({ what: 'get' })).cfg.filters.includes('##'), [r, en]);
// a page may not control the extension
t('pages cannot reach the extension', await p.evaluate(id => { try { return !window.chrome?.runtime?.sendMessage; } catch { return true; } }, b.id));
t('no errors', !b.errors.length && !errs.length, [b.errors, errs]);
console.log(`${ok} ok, ${bad} bad`); srv.close(); await b.stop(); process.exit(bad ? 1 : 0);
