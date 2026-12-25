// Functions that get in each other's way, addresses written in another way, and damaged settings. node test/combi.mjs [ext] [parts: names,mix,broken]
import http from 'node:http'; import { edge, sleep } from './edge.mjs'; const T0 = setTimeout(() => { console.log('STOP'); process.exit(1); }, 105000); T0.unref();
let ok = 0, bad = 0, hits = []; const t = (n, v, x = '') => { v ? ok++ : bad++; console.log((v ? 'ok   ' : 'FAIL ') + n + '  ' + (v ? '' : JSON.stringify(x)?.slice(0, 900))); }, want = p => !process.argv[3] || process.argv[3].split(',').includes(p);
const srv = http.createServer((q, r) => { if (/api\.github/.test(q.headers.host)) { r.writeHead(404); r.end(); return; } if (!/favicon/.test(q.url)) hits.push(q.headers.host + q.url); r.writeHead(200, { 'content-type': 'text/html', ...(/zet/.test(q.url) ? { 'set-cookie': 'nieuw=1; max-age=9999' } : {}) }); r.end('<title>site</title><div class="ad_banner" style="height:50px">reclame</div><div id=vak class=eigenvak>vak</div><p id=blijft>hoi</p><script>addEventListener("copy",e=>e.preventDefault())</script>'); }).listen(0); await new Promise(r => srv.once('listening', r));
const port = srv.address().port, b = await edge(process.argv[2] ?? 'out/umbra', ['--host-resolver-rules=MAP * 127.0.0.1:' + port, '--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable']), U = `chrome-extension://${b.id}/`;
let o = await b.tab(); await o.go(U + 'options.html'); await sleep(900); const send = m => o.js(`chrome.runtime.sendMessage(${JSON.stringify(m)})`), cfg = async () => (await send({ what: 'get' })).cfg;
let p = await b.tab(); const hidden = async (x, s = '.ad_banner') => x.js(`getComputedStyle(document.querySelector('${s}')).display==='none'`), open = async (x, u, ms = 800) => { await x.go(u); await sleep(ms); }; const kill = async () => { await b.cmd('ServiceWorker.enable', {}, o.s).catch(() => {}); await b.cmd('ServiceWorker.stopAllWorkers', {}, o.s).catch(() => {}); };
const tabOf = u => o.js(`chrome.tabs.query({}).then(x=>x.find(y=>y.url.startsWith(${JSON.stringify(u)}))?.id)`);
if (want('names')) {
  // The same site, written in ways a browser accepts too.
  const ways = [['with a dot at the end', 'http://proef.nl./a', 'proef.nl'], ['with a port', 'http://proef.nl:8080/a', 'proef.nl'], ['with a name in front', 'http://ik:geheim@proef.nl/a', 'proef.nl'], ['capitals', 'http://PROEF.NL/a', 'proef.nl'], ['www and a dot', 'http://www.proef.nl./a', 'proef.nl'], ['a number', 'http://127.0.0.1:' + port + '/a', '127.0.0.1'], ['IPv6', 'http://[::1]/a', '[::1]'], ['strange letters', 'http://b\u00fccher.example/a', 'xn--bcher-kva.example'], ['one word', 'http://nas/a', 'nas']];
  for (const [n, u, host] of ways) {
    await send({ what: 'set', cfg: { off: [], soft: [], dark: [], unlock: [] } }); await send({ what: 'filters', text: '' }); await open(p, u); const before = await hidden(p);
    await send({ what: 'site', host, off: true }); await open(p, u); const off = await hidden(p); await send({ what: 'site', host, off: false }); await open(p, u); const again = await hidden(p);
    t(`${n}: ad hidden, not when off, again when on`, before && !off && again, [before, off, again, (await cfg()).off]);
    await send({ what: 'filters', text: host + '##.eigenvak' }); await open(p, u); const mine = await hidden(p, '#vak'); await send({ what: 'set', cfg: { dark: [host] } }); await open(p, u); const dark = await p.js(`getComputedStyle(document.documentElement).filter`); t(`${n}: own rule and dark page work there`, mine && dark !== 'none', [mine, dark, (await send({ what: 'get' })).cfg.filters]);
  }
  await send({ what: 'set', cfg: { off: [], soft: [], dark: [] } }); hits = [];
  for (const u of ['http://grabify.link./x', 'http://GRABIFY.link:8080/x', 'http://a:b@grabify.link/x', 'http://www.grabify.link../x', 'http://gr%61bify.link/x', 'http://grabify\u3002link/x', 'http://\uff47rabify.link/x', 'http:\\\\grabify.link\\x', 'http://grabify.link%2e/x']) { await open(p, u, 600); t('IP grabber written as ' + JSON.stringify(u).slice(1, -1) + ' gets nothing', !hits.some(x => /rabify/i.test(x)), hits); hits = []; }
}
if (want('mix')) {
  const inc = async on => (await send({ what: 'incognito', on })).inc, hist = () => o.js(`new Promise(r=>chrome.browsingData?r(1):r(0))`); void hist;
  const cookies = () => o.js(`chrome.cookies.getAll({}).then(x=>x.map(y=>y.domain+':'+y.name))`);
  await open(p, 'http://vooraf.nl/zet'); await inc(true); const q = await b.tab(); await open(q, 'http://geheim.nl/zet');
  await send({ what: 'set', cfg: { pauseUntil: Date.now() + 60000 } }); await open(q, 'http://geheim2.nl/zet'); await send({ what: 'set', cfg: { on: false } }); await open(q, 'http://geheim3.nl/zet'); t('paused and off while incognito is on: still on', !!(await send({ what: 'get' })).inc);
  await kill(); await sleep(300); await inc(false); let c = await cookies(); t('paused, off and restarted: that time is erased, the rest stays', !c.some(x => /geheim/.test(x)) && c.some(x => /vooraf/.test(x)), c);
  const s1 = await cfg(); t('and Umbra is still off, as you left it', s1.on === false, s1.on); await send({ what: 'set', cfg: { on: true, pauseUntil: 0 } });
  // A backup in the middle of incognito mode, and the background stopped while it erases.
  await send({ what: 'set', cfg: { off: ['ooit.nl'] } }); const keep = await cfg(); await inc(true); const q2 = await b.tab(); await open(q2, 'http://geheim4.nl/zet'); await send({ what: 'site', host: 'geheim4.nl', off: true }); await send({ what: 'restore', cfg: { ...keep, off: ['ooit.nl', 'geheim5.nl'], accent: 'green' } });
  o.js(`chrome.runtime.sendMessage({what:'incognito',on:false}).catch(()=>0)`).catch(() => {}); await sleep(700); await kill(); await sleep(400); await send({ what: 'get' }); await sleep(6000); c = await cookies(); const s2 = await cfg(); t('stopped halfway while erasing: finishes by itself', !(await send({ what: 'get' })).inc && !c.some(x => /geheim/.test(x)) && !JSON.stringify(s2).includes('geheim') && s2.off.includes('ooit.nl'), [c, s2.off]);
  const left = await o.js(`chrome.storage.local.get(null).then(x=>JSON.stringify(x).match(/.{30}geheim\\d?.{20}/g))`); t('no name from that time is left in Umbra', !left, left);
  // On and off as fast as possible, from two places.
  await o.js(`Promise.all(Array.from({length:12},(_,i)=>chrome.runtime.sendMessage({what:'incognito',on:i%2===0}).catch(()=>0)))`).catch(() => {}); await sleep(500); const i2 = (await send({ what: 'get' })).inc; t('twelve times on and off at once: ends off', !i2, i2); await open(p, 'http://vooraf.nl/a'); t('and Umbra still works', await hidden(p));
  await o.js(`Promise.all(Array.from({length:30},(_,i)=>chrome.runtime.sendMessage(i%3===0?{what:'site',host:'proef'+i+'.nl',off:true}:i%3===1?{what:'set',cfg:{on:i%2===0}}:{what:'filters',text:'proef.nl##.eigenvak'})))`); await send({ what: 'set', cfg: { on: true } }); await open(p, 'http://proef.nl/a', 1200); const s3 = await cfg(); t('thirty changes at once: none is lost', s3.off.filter(x => /^proef\d+/.test(x)).length === 10 && await hidden(p, '#vak'), [s3.off, s3.filters]);
}
if (want('broken')) {
  // What is stored is damaged, by a crash or a full disk. Umbra goes on with what is right.
  const junk = ['null', '"x"', '[]', '{}', '7', '{"days":null,"total":3,"who":[]}', '{"open":null,"since":"x"}', '{"parts":7,"docs":{},"grab":"x","time":"x"}'];
  for (const k of ['cfg', 'stats', 'dyn', 'incognito', 'once', 'rx', 'urx', 'yt', 'news', 'h1', 'u1']) for (const [i, v] of junk.entries()) { if (i % 2 && !['stats', 'dyn', 'incognito'].includes(k)) continue;
    await o.js(`chrome.storage.local.set({${JSON.stringify(k)}:${v}})`); await kill(); await sleep(60); const r = await send({ what: 'get' }).catch(e => ({ error: e.message })); await send({ what: 'set', cfg: { gpc: i % 2 === 0 } }).catch(() => {}); if (!r?.cfg || r.error) { t(`${k} is ${v}: Umbra answers`, false, r); continue; }
    if (i === 2 || i > 5) { hits = []; await open(p, 'http://proef.nl/a', 700); const h = await hidden(p); await open(p, 'http://grabify.link/x', 500); t(`${k} is ${v}: still protects`, h && !hits.some(x => /grabify/.test(x)), [h, hits]); }
    await o.js(`chrome.storage.local.remove(${JSON.stringify(k)})`); }
  // The rules you made yourself come back after a new start, also when the made ones are damaged.
  await send({ what: 'filters', text: 'proef.nl##.eigenvak' }); await o.js(`chrome.storage.local.set({dyn:7,urx:3}).then(()=>chrome.storage.local.remove(Array.from({length:1024},(_,i)=>'u'+i))).then(()=>{setTimeout(()=>chrome.runtime.reload(),50)})`); await sleep(6000); p = await b.tab(); await open(p, 'http://proef.nl/a', 1500); t('own rules come back by themselves', await hidden(p, '#vak'));
  o = await b.tab(); await o.go(U + 'options.html'); await sleep(900); t('the settings open again', await o.js(`document.querySelectorAll('button').length`) > 5);
}
t('no errors', !b.seen.length, b.seen.slice(0, 4)); console.log(ok + ' ok, ' + bad + ' bad'); await b.stop(); process.exit(bad ? 1 : 0);
