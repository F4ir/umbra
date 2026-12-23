// Are redirects to advertising stopped? node test/redirect.mjs <ext|none>
import http from 'node:http'; import fs from 'node:fs'; import { edge, sleep, root } from './edge.mjs'; const ext = process.argv[2], ads = JSON.parse(fs.readFileSync(root + '/out/umbra-chrome/data/net.json')).popup.ads.block.filter(h => /^[a-z]+\.com$/.test(h)), ad = ads[3];
const hits = []; const srv = http.createServer((q, r) => { const h = q.headers.host, u = new URL(q.url, 'http://' + h); hits.push(h + u.pathname); if (u.pathname === '/r') { r.writeHead(302, { location: u.searchParams.get('to') }); r.end(); return; } r.setHeader('access-control-allow-origin', '*'); r.setHeader('content-type', u.pathname.endsWith('.js') ? 'text/javascript' : 'text/html'); r.end(u.pathname.endsWith('.js') ? 'window.adran=1' : `<title>${h}</title><h1>${h}</h1>`); }).listen(8096);
setTimeout(() => { console.log('STOP'); process.exit(1); }, 70000).unref();
const b = await edge(ext === 'none' ? null : ext, [`--host-resolver-rules=MAP *.example 127.0.0.1:8096,MAP ${ad} 127.0.0.1:8096`, '--disable-popup-blocking', '--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable']); const p = await b.tab(), to = encodeURIComponent('http://' + ad + '/x.js'), page = encodeURIComponent('http://' + ad + '/reclame'); console.log(ext, 'ad network:', ad);
await p.go('http://site.example/'); await sleep(1200); await p.js(`new Promise(y=>{const s=document.createElement('script');s.src='http://ok.example/r?to=${to}';s.onload=s.onerror=()=>y(1);document.head.append(s)})`); console.log('1 script in the page through a detour :', await p.js('!!window.adran') ? 'NOT stopped' : 'stopped');
const go = async (n, f) => { hits.length = 0; await f(); await sleep(3000); const t = await b.tabs(); console.log(n, t.some(u => u.startsWith('http://' + ad)) ? 'NOT stopped' : 'stopped', '| ad server reached:', hits.some(h => h.startsWith(ad)), '|', t.filter(u => !/^(about|chrome:|edge)/.test(u)).join(' , ').slice(0, 160)); };
await go('2 new tab straight to the ad             :', () => p.js(`void window.open('http://${ad}/reclame')`)); await go('3 new tab through a detour              :', () => p.js(`void window.open('http://ok.example/r?to=${page}')`));
await go('4 own tab sent through a detour         :', () => p.js(`void(location.href='http://ok.example/r?to=${page}')`)); await p.go('http://site.example/'); await sleep(800); await go('5 own tab sent straight to the ad       :', () => p.js(`void(location.href='http://${ad}/reclame')`));
if (ext !== 'none') {
  const says = async () => { await sleep(1200); return (await p.js('location.href+" | "+document.body.innerText.replace(/\\s+/g," ")')).slice(0, 230); };
  console.log('  page   :', await says()); if (process.argv[3]) await p.shot(process.argv[3]);
  await p.js(`void document.querySelector('.btn.go').click()`); console.log('  back   :', await says());
  await p.js(`void(location.href='http://${ad}/reclame')`); await sleep(1500); await p.js(`void document.querySelectorAll('.btn')[1].click()`); console.log('  anyway :', await says());
  const bad = fs.readFileSync(root + '/out/umbra-chrome/data/hosts.txt', 'utf8').split('\n').find(h => /^[a-z-]+\.com$/.test(h)); await p.go('http://' + bad + '/'); console.log('  unsafe :', await says());
  await p.go('http://site.example/'); await p.js(`void(location.href='http://ok.example/r?to='+encodeURIComponent('http://other.example/gewoon'))`); console.log('  normal :', await says());
}
await b.stop(); srv.close(); process.exit(0);
