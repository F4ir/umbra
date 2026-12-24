// The Firefox build in a real Firefox, through WebDriver BiDi.
import { spawn } from 'node:child_process'; import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'; import http from 'node:http'; import path from 'node:path';
const sleep = ms => new Promise(r => setTimeout(r, ms)), dir = mkdtempSync('/tmp/umbra-ff-'), port = 9377;
const ff = spawn('./ff/firefox/firefox', ['--headless', '--profile', dir, '--remote-debugging-port', port, '--width', 1280, '--height', 850], { stdio: 'ignore', env: { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' } });
let ws; for (let i = 0; i < 40 && !ws; i++) { await sleep(500); ws = await new Promise(r => { const w = new WebSocket(`ws://127.0.0.1:${port}/session`); w.onopen = () => r(w); w.onerror = () => r(null); }); }
let n = 0; const wait = new Map(), logs = []; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const [y, no] = wait.get(m.id); m.type === 'error' ? no(new Error(m.error + ': ' + m.message)) : y(m.result); } else if (m.method === 'log.entryAdded' && m.params.level === 'error') logs.push((m.params.text ?? '').slice(0, 160)); };
const cmd = (method, params = {}) => new Promise((y, no) => { const id = ++n; wait.set(id, [y, no]); ws.send(JSON.stringify({ id, method, params })); });
let ok = 0, bad = 0; const t = (name, v, x) => { v ? ok++ : bad++; console.log((v ? 'ok   ' : 'FAIL ') + name + (v ? '' : ' ' + JSON.stringify(x))); };
try {
  await cmd('session.new', { capabilities: {} }); await cmd('session.subscribe', { events: ['log.entryAdded'] });
  const ext = await cmd('webExtension.install', { extensionData: { type: 'path', path: path.resolve('umbra-firefox') } }); t('installs', ext.extension, ext); await sleep(6000);
  const { context } = await cmd('browsingContext.create', { type: 'tab' });
  const go = (url, w = 'interactive') => cmd('browsingContext.navigate', { context, url, wait: w }).catch(e => e.message);
  const js = async (e, c = context) => { const r = await cmd('script.evaluate', { expression: `(async()=>JSON.stringify(await (${e})))()`, target: { context: c }, awaitPromise: true, userActivation: true }); return r.type === 'success' ? JSON.parse(r.result.value ?? 'null') : 'ERR ' + r.exceptionDetails?.text; };
  const shot = async f => writeFileSync(f, Buffer.from((await cmd('browsingContext.captureScreenshot', { context })).data, 'base64'));
  const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><body><p id=t>hallo</p><div class="ad-banner-300" style="height:90px">ad</div></body>'); }).listen(8301);
  // On a busy computer the first set up takes a while. How long it took is in the answer.
  let tall = 90, tries = 0; for (; tall && tries < 8; tries++) { await go('http://localhost:8301/', 'complete'); await sleep(800); tall = await js(`document.querySelector('.ad-banner-300').offsetHeight`); if (tall) await sleep(1200); } t(`hides ads, ready after ${tries} time(s)`, tall === 0, tall);
  const req = u => js(`fetch(${JSON.stringify(u)},{mode:'no-cors'}).then(()=>'through',()=>'blocked')`);
  t('blocks an ad server', await req('https://ib.adnxs.com/ut?x=1') === 'blocked'); t('blocks a tracker', await req('https://www.google-analytics.com/collect?x=1') === 'blocked'); t('leaves the rest alone', await req('https://nl.wikipedia.org/robots.txt') === 'through');
  t('says no to tracking (GPC)', await js('navigator.globalPrivacyControl') === true); srv.close();
  const own = (await cmd('browsingContext.create', { type: 'tab' })).context; await cmd('browsingContext.navigate', { context: own, url: 'https://grabify.link/TEST', wait: 'none' }).catch(() => {}); await sleep(2500); const at = (await cmd('browsingContext.getTree')).contexts.find(c => c.context === own)?.url; t('stops an IP grabber', /^moz-extension:.*blocked\.html\?ip#/.test(at), at);
  await cmd('browsingContext.navigate', { context: own, url: 'https://abc.webhook.site/TEST', wait: 'none' }).catch(() => {}); await sleep(2500); const at2 = (await cmd('browsingContext.getTree')).contexts.find(c => c.context === own)?.url; t('warns when not sure', /blocked\.html\?maybe=spy#/.test(at2), at2);
  const where = async () => (await cmd('browsingContext.getTree')).contexts.find(c => c.context === own)?.url; for (const [n, u] of [['a name in front of the address', 'http://you@8.8.4.4/TEST'], ['a tunnel dressed up as your own network', 'http://10.0.0.1:80@abc.ngrok.io/TEST']]) { await cmd('browsingContext.navigate', { context: own, url: u, wait: 'none' }).catch(() => {}); await sleep(1500); t('warns, ' + n, /blocked\.html\?maybe=/.test(await where()), await where()); }
  // A link that does not exist: every service says no, so Umbra has to say that it did not work.
  await cmd('browsingContext.navigate', { context: own, url: 'https://grabify.link/TEST', wait: 'none' }).catch(() => {}); await sleep(1500); await js("void document.querySelectorAll('.btn')[0].click()", own).catch(() => {}); let fail; for (let i = 0; i < 40 && !fail; i++) { await sleep(700); fail = await js("document.querySelector('.fail h1')?.textContent??''", own).catch(e => 'ERR ' + e.message); } t('Do not allow that fails: says so in big letters', !!fail && !fail.startsWith('ERR'), [fail, await where()]);
  await go('https://www.ad.nl/'); await sleep(9000); const ad = await js(`[location.href, [...document.querySelectorAll('div')].some(e => e.shadowRoot?.querySelector('[id^=pg-]'))]`); t('DPG cookie notice refused', ad[0] === 'https://www.ad.nl/' && !ad[1], ad); await shot('ff-ad.png');
  await go('https://www.youtube.com/watch?v=0e3GPea1Tyg'); let v; const seen = new Set(); for (let i = 0; i < 36; i++) { await sleep(400); v = await js(`(()=>{const v=document.querySelector('video');if(v){v.muted=true;v.play().catch(()=>{});}return [v?.currentTime??0,!!document.querySelector('.ad-showing'),window.ytInitialPlayerResponse?.adPlacements?.length??0,document.querySelectorAll('ytd-ad-slot-renderer').length,location.host]})()`); if (v[1]) seen.add('ad'); if (v[0] > 2 && !v[1]) break; }
  t('YouTube video plays', v[0] > 1, v); t('YouTube without ads', !seen.size && !v[2], [v, ...seen]); await shot('ff-yt.png');
  console.log(`${ok} ok, ${bad} bad`);
} catch (e) { console.log('STOP', e.message); }
ff.kill(); await sleep(800); rmSync(dir, { recursive: true, force: true }); process.exit(0);
