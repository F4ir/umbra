// Real sites: how many ad and tracker requests get through, is there still a cookie notice? node compare.mjs <ext|none> part(0/1)
import fs from 'node:fs'; import { start, sleep, ready } from './lib.mjs';
const name = process.argv[2], ext = name === 'none' ? null : name, b = await start(ext); if (ext?.startsWith('umbra')) await ready(b); else await sleep(ext ? 7000 : 0);
const k = JSON.parse(fs.readFileSync('umbra-chrome/data/kinds.json')), bad = new Set([...k.ads, ...k.track]);
const isBad = h => { for (let x = h; x.includes('.'); x = x.slice(x.indexOf('.') + 1)) if (bad.has(x)) return true; return false; };
const all = ['www.telegraaf.nl', 'www.ad.nl', 'www.nu.nl', 'tweakers.net', 'www.marktplaats.nl', 'www.theguardian.com/international', 'www.cnn.com', 'www.independent.co.uk', 'www.speedtest.net', 'www.weeronline.nl', 'www.buienradar.nl', 'www.spiegel.de', 'www.forbes.com', 'stackoverflow.com/questions', 'www.funda.nl', 'www.bol.com/nl/nl/'];
const sites = all.filter((_, i) => i % 2 === +process.argv[3]), out = [];
const one = async u => {
  const p = await b.ctx.newPage(); const sent = new Set(); let n = 0, bytes = 0;
  p.on('response', r => { const h = new URL(r.url()).hostname; if (isBad(h) && !r.url().startsWith('chrome') && r.status() !== 0 && !/^(chrome|moz)-extension:/.test(r.headers().location ?? '') && !/^(ajax|storage|fonts)\.googleapis\.com$/.test(h)) { // an answer from the blocker itself never left the computer
    n++; sent.add(h); } });
  const t0 = Date.now(); await p.goto('https://' + u, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {}); const dom = Date.now() - t0; await sleep(7000);
  const banner = async f => f.evaluate(() => { const re = /cookie|consent|toestemming|privacy-?instelling|zustimm/i, vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 200 && r.height > 60 && s.visibility !== 'hidden' && +s.opacity > .1 && r.top < innerHeight && r.bottom > 0; };
    const walk = r => [...r.querySelectorAll('*')].flatMap(e => e.shadowRoot ? [e, ...walk(e.shadowRoot)] : [e]);
    return walk(document).some(e => { const s = getComputedStyle(e); return (s.position === 'fixed' || s.position === 'sticky' || e.localName === 'dialog') && vis(e) && ((e.localName === 'iframe' && /consent|cmp|privacy|sp_message/i.test(e.src + e.id + e.className)) || (re.test(e.innerText ?? '') && [...e.querySelectorAll('button,a,[role=button]')].some(vis2 => /accept|akkoord|accepteer|agree|zustimmen|toestaan|alles/i.test(vis2.innerText)))); }); }).catch(() => null);
  out.push({ u, n, hosts: sent.size, dom, cookie: await banner(p.mainFrame()), txt: await p.evaluate(() => document.body.innerText.length).catch(() => 0) });
  if (process.env.SHOT) await p.screenshot({ path: `cmp-${name.replace('/', '-')}-${u.replace(/\W+/g, '_')}.png` }).catch(() => {}); await p.close();
};
for (let i = 0; i < sites.length; i += 4) await Promise.all(sites.slice(i, i + 4).map(one));
fs.writeFileSync(`cmp-${name.replace('/', '-')}-${process.argv[3]}.json`, JSON.stringify(out)); await b.stop();
