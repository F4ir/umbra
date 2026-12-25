// Umbra renews itself while pages start to load. The browser can leave a tab hanging then. Does Umbra free it, and does its own restart wait for a quiet moment? node test/hang.mjs [ext]
import http from 'node:http'; import { edge, sleep } from './edge.mjs'; setTimeout(() => { console.log('STOP'); process.exit(1); }, 100000).unref();
let ok = 0, bad = 0; const t = (n, v, x = '') => { v ? ok++ : bad++; console.log((v ? 'ok   ' : 'FAIL ') + n + (v ? '' : '  ' + JSON.stringify(x))); };
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); setTimeout(() => r.end('<title>x</title><h1>Site</h1>'), q.url.startsWith('/slow') ? 1500 : 0); }).listen(0);
const b = await edge(process.argv[2] ?? 'out/umbra', [`--host-resolver-rules=MAP *.nl 127.0.0.1:${srv.address().port}`, '--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable']); await sleep(2500);
{ const e = await b.tab(); await e.go('edge://extensions/'); await sleep(900); await e.js('chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true})').catch(() => {}); await e.go('about:blank'); }
const tabs = []; for (let i = 0; i < 6; i++) tabs.push(await b.tab()); let hung = 0, lost = 0;
for (let n = 1; n <= 9; n++) {
  let wk; for (let i = 0; i < 20 && !(wk = await b.worker()); i++) await sleep(250); const done = {}, left = () => tabs.map((x, i) => i).filter(i => !(i in done));
  tabs.forEach((x, i) => sleep(i * 25).then(() => b.cmd('Page.navigate', { url: `http://een.nl/${n}/${i}` }, x.s)).then(() => done[i] = 1, () => done[i] = 1));
  await sleep(30 + n % 5 * 25); b.cmd('Runtime.evaluate', { expression: 'chrome.runtime.reload()' }, wk.s).catch(() => {}); await sleep(2500);
  if (left().length) { hung++; await sleep(3500); if (left().length) { lost++; for (const i of left()) tabs[i] = await b.tab(); } }
}
t(`no tab stays hanging (it happened ${hung} times)`, !lost, lost);
// Its own restart: only after the slow page is there.
const o = await b.tab(); await o.go(`chrome-extension://${b.id}/options.html`); await sleep(900); const at = Date.now(), going = tabs[0].go('http://een.nl/slow').then(() => Date.now() - at); await sleep(300); await o.js(`chrome.runtime.sendMessage({ what: 'restart' })`); await sleep(500);
t('it waits while a page loads', await o.js('document.title').catch(() => ''), 'gone too early'); const took = await going; t('the page came at the first try', took < 2600, took); await sleep(2500); t('and then it did restart', !(await b.tabs()).some(u => u.includes('/options.html')), await b.tabs());
console.log(ok + ' ok, ' + bad + ' bad'); await b.stop(); process.exit(bad ? 1 : 0);
