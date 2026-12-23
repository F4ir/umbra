import { start, sleep, ready } from './lib.mjs'; const b = await start('umbra-chrome'); await ready(b);
await Promise.all(process.argv.slice(2).map(async u => { const p = await b.ctx.newPage(); const t0 = Date.now(), log = []; p.on('framenavigated', f => { if (f === p.mainFrame()) log.push(((Date.now() - t0) / 1000).toFixed(1) + ' ' + f.url().slice(0, 110)); });
  await p.goto('https://' + u, { waitUntil: 'domcontentloaded' }).catch(e => log.push(e.message)); await sleep(14000);
  const st = await p.evaluate(() => { const walk = r => [...r.querySelectorAll('*')].flatMap(e => e.shadowRoot ? [e, ...walk(e.shadowRoot)] : [e]); return walk(document).filter(e => /^(button|a)$/i.test(e.localName) && /akkoord|instellen|weiger/i.test(e.innerText) && e.offsetHeight).map(e => [e.innerText, e.id, e.className, e.getRootNode() instanceof ShadowRoot ? 'SHADOW in ' + e.getRootNode().host.outerHTML.slice(0, 200) : e.parentElement.outerHTML.slice(0, 150)]); }).catch(() => 0);
  console.log(u, log, JSON.stringify(st)); await p.screenshot({ path: `dpg-${u.replace(/\W/g, '')}.png` }); }));
await b.stop();
