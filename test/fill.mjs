// An empty line with an ad name is left alone, but real ads still go: also when they are put in later. node test/fill.mjs [ext]
import http from 'node:http'; import { edge, sleep } from './edge.mjs'; setTimeout(() => { console.log('STOP'); process.exit(1); }, 40000).unref(); let ok = 0, bad = 0; const t = (n, v, x = '') => { v ? ok++ : bad++; console.log((v ? 'ok   ' : 'FAIL ') + n + (v ? '' : ' ' + JSON.stringify(x))); };
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(`<title>s</title><style>.ad_widget,.ad-banner-300{height:1px}.ad-leaderboard{height:250px}</style><body><div class="ad_widget" id=line></div><div class="ad-banner-300" id=late></div><div class="ad-leaderboard" id=big></div><div class="adsbox" id=nul></div><div class="ad-banner-728x90" id=full><img width=300 height=250 alt=x></div><p>Artikel</p>`); }).listen(0); await sleep(50);
const b = await edge(process.argv[2] ?? 'out/umbra-chrome'), p = await b.tab(); await p.go('http://localhost:' + srv.address().port + '/'); await sleep(1500);
const seen = id => p.js(`getComputedStyle(document.getElementById('${id}')).display!=='none'`);
t('empty line: stays', await seen('line')); t('real ad: gone', !await seen('full')); t('empty box with room for an ad: gone', !await seen('big'));
await p.js(`void(document.getElementById('late').innerHTML='<img width=300 height=250 alt=x>',document.getElementById('late').style.height='250px')`); await sleep(800); t('ad put in later: gone', !await seen('late'));
await p.js(`void(document.getElementById('line').textContent='Koop nu bij ons')`); await sleep(800); t('text put in later: gone', !await seen('line'));
await p.js(`void(()=>{const d=document.createElement('div');d.id='nieuw';d.className="AdSense";d.innerHTML='<b>reclame</b>';document.body.append(d)})()`); await sleep(800); t('new ad: gone', !await seen('nieuw'));
console.log(ok + ' ok, ' + bad + ' bad'); await b.stop(); process.exit(bad ? 1 : 0);
