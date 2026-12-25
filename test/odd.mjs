// Pages that are not normal pages: forms that take over built in names, old frames, XML, pictures, text, and pages that throw themselves away. Everything in the menu has to work there, and the error list of the browser stays empty. node test/odd.mjs [ext] [parts: open,menu,hand]
const want = p => !process.argv[3] || process.argv[3].split(',').includes(p);
import http from 'node:http'; import { edge, sleep } from './edge.mjs'; setTimeout(() => { console.log('STOP'); process.exit(1); }, 95000).unref();
let ok = 0, bad = 0; const t = (n, v, x = '') => { v ? ok++ : bad++; console.log((v ? 'ok   ' : 'FAIL ') + n + '  ' + (v ? '' : JSON.stringify(x)?.slice(0, 2600))); };
const names = ['id', 'classList', 'className', 'parentElement', 'parentNode', 'children', 'childNodes', 'matches', 'closest', 'querySelector', 'querySelectorAll', 'getAttribute', 'hasAttribute', 'getBoundingClientRect', 'remove', 'style', 'attributes', 'localName', 'tagName', 'nodeType', 'append', 'shadowRoot', 'offsetWidth', 'textContent', 'innerText', 'contains', 'hidden', 'action', 'method', 'submit', 'target'];
const AD = '<div class="ad_banner" style="width:300px;height:250px">reclame</div><div id="mijn" class="mijnvak">weg ermee</div><p id=blijft>blijft</p><img src="http://ad.doubleclick.net/x.gif">', J = 'text/html', X = 'application/xhtml+xml', PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const pages = {
  form: [J, `<body><form id="f" class="wrap">${names.map(n => `<input name="${n}" value="1">`).join('')}${AD}</form>`],
  global: [J, `<body>${['chrome', 'self', 'document', 'location', 'customElements', 'CSS', 'fetch', 'top', 'parent', 'name', 'event', 'body', 'head', 'adoptedStyleSheets', 'documentElement', 'cookie', 'title', 'forms', 'querySelector', 'createElement', 'readyState', 'visibilityState', 'addEventListener', 'getSelection', 'elementsFromPoint'].map(n => `<img name="${n}" alt=""><form name="${n}"></form>`).join('')}${AD}`],
  frames: [J, '<!doctype html><html><frameset cols="50%,50%"><frame src="/gewoon"><frame src="/gewoon"></frameset></html>'],
  xhtml: [X, `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>x</title></head><body><div class="ad_banner">reclame</div><div id="mijn">weg</div><p id="blijft">blijft</p></body></html>`],
  xml: ['text/xml', '<?xml version="1.0"?><lijst><id>1</id><style>x</style></lijst>'], svg: ['image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect id="mijn" class="vak" width="200" height="200" fill="red"/><a href="http://grabify.link/x"><text y="250">link</text></a></svg>'],
  text: ['text/plain', 'gewoon tekst\n<div>geen html</div>'], json: ['application/json', '{"a":1}'], png: ['image/png', PNG], leeg: [J, ''],
  gewoon: [J, '<body>' + AD], weg: [J, `<body>${AD}<script>setTimeout(()=>document.documentElement.remove(),150)</script>`], ander: [J, `<body>${AD}<script>setTimeout(()=>{document.open();document.write('<body>${'nieuw ' + AD.replaceAll('"', '\\"').replaceAll('/', '\\/')}');document.close()},200)</script>`],
  wortel: [J, `<body>${AD}<script>setTimeout(()=>{const n=document.createElement('html');n.innerHTML='<body><div id=mijn>nieuwe wortel</div><p id=blijft>b</p>';document.replaceChild(n,document.documentElement)},200)</script>`],
  vast: [J, `<body><script>Object.freeze(Object.prototype);Object.freeze(Array.prototype);Object.freeze(Element.prototype);Object.freeze(Document.prototype)</script>${AD}`],
  schaduw: [J, `<body><div id=mijn class=mijnvak></div><p id=blijft>b</p><script>document.getElementById('mijn').attachShadow({mode:'open'}).innerHTML='<div class="ad_banner">reclame</div><video></video>'</script>`],
  diep: [J, '<body>' + '<div>'.repeat(3000) + AD], groot: [J, '<body>' + AD + '<div class="a-b c d"><span id="x"></span></div>'.repeat(40000)],
};
const srv = http.createServer((q, r) => { const p = pages[q.url.slice(1).split('?')[0]]; r.writeHead(p ? 200 : 204, { 'content-type': p?.[0] ?? J }); r.end(p?.[1] ?? ''); }).listen(0); await sleep(50);
const b = await edge(process.argv[2] ?? 'out/umbra', ['--host-resolver-rules=MAP * 127.0.0.1:' + srv.address().port, '--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable']), U = `chrome-extension://${b.id}/`;
const e = await b.tab(); await e.go('edge://extensions/'); await sleep(900); await e.js('chrome.developerPrivate.updateProfileConfiguration({inDeveloperMode:true})').catch(() => {}); await e.js(`chrome.developerPrivate.updateExtensionConfiguration({extensionId:'${b.id}',errorCollection:true})`).catch(() => {});
const errors = async () => (await e.js(`new Promise(r=>chrome.developerPrivate.getExtensionInfo('${b.id}',x=>r([...x.runtimeErrors,...x.manifestErrors].map(e=>e.message+' @ '+(e.source??'').split('/').pop()+' '+(e.stackTrace?.[0]?.lineNumber??'')))))`));
const o = await b.tab(); await o.go(U + 'options.html'); await sleep(800); const send = m => o.js(`chrome.runtime.sendMessage(${JSON.stringify(m)})`), id = path => o.js(`chrome.tabs.query({}).then(x=>x.find(y=>y.url.endsWith('/${path}'))?.id)`), m = await b.tab();
let had = 0;
const one = async (name, p) => { if (!want('open')) { await p.go(`http://raar-${name}.nl/${name}`); await sleep(900); return; }
  const tr = Date.now(); await p.go(`http://raar-${name}.nl/${name}`); await sleep(name === 'groot' ? 2500 : 900); if (list.indexOf(name) < 5) await sleep(1500); for (let i = 0; i < 25 && await p.js('document.readyState').catch(() => '') === 'loading'; i++) await sleep(200); await sleep(200); const alive = await Promise.race([p.js('1+1').catch(() => 0), sleep(4000)]); t(`${name}: page still answers`, alive === 2, Date.now() - tr);
  if (['form', 'global', 'xhtml', 'gewoon', 'ander', 'vast', 'diep', 'groot'].includes(name)) t(`${name}: ad hidden, page kept`, await p.js(`(()=>{const q=s=>Document.prototype.querySelector.call(document,s),v=s=>{const x=q(s);return !!x&&getComputedStyle(x).display!=='none'&&x.getClientRects().length>0};return !v('.ad_banner')&&v('#blijft')})()`), await p.js(`Document.prototype.querySelector.call(document,'.ad_banner')?.getClientRects().length`));
  return p;
};
const list = Object.keys(pages); if (want('open') || want('menu')) for (let i = 0; i < list.length; i += 5) await Promise.all(list.slice(i, i + 5).map(async n => one(n, await b.tab())));
// The menu on each of them, with everything in it pressed once.
if (want('menu')) for (const n of list) {
  const i = await id(n); if (!i) { t(n + ': tab found', false); continue; } await m.go('about:blank'); await m.go(`${U}popup.html?tab=${i}`); await sleep(350);
  const r = await m.js(`(async()=>{const w=()=>new Promise(r=>setTimeout(r,120)),x=document.body.innerText;const b=n=>[...document.querySelectorAll('.acts .btn')].find(e=>e.textContent===n);b('Hulpmiddelen')?.click();b('Tools')?.click();await w();const y=document.body.innerText;for(const s of document.querySelectorAll('.tg')){if(s.closest('.inc'))continue;s.click();await w();}return [x.length>30,y.length>30,/undefined|NaN|\\[object/.test(x+y)]})()`).catch(x => [String(x)]);
  t(n + ': menu and tools work', r[0] === true && r[1] === true && !r[2], r);
}
await sleep(1200); await send({ what: 'set', cfg: { dark: [], unlock: [] } });
// Hide something by hand on each of them.
if (want('hand')) for (const n of ['form', 'global', 'xhtml', 'gewoon', 'ander', 'wortel', 'vast', 'schaduw', 'diep']) {
  const p = await b.tab(); await p.go(`http://raar-${n}.nl/${n}?hand`); await sleep(700); const at = await p.js(`(()=>{const x=Document.prototype.querySelector.call(document,'#mijn');if(!x)return null;x.scrollIntoView();const r=x.getBoundingClientRect();return [r.x+Math.min(40,r.width/2),r.y+r.height/2]})()`); if (!at) { t(n + ': has something to hide', false); continue; }
  await b.cmd('Target.activateTarget', { targetId: p.targetId }); await send({ what: 'pick', id: await o.js(`chrome.tabs.query({}).then(x=>x.find(y=>y.url.endsWith('/${n}?hand')).id)`) }); await sleep(450); await p.click(...at); await sleep(150);
  const box = await b.cmd('Accessibility.getFullAXTree', {}, p.s).catch(() => ({ nodes: [] })), btn = box.nodes.find(x => x.role?.value === 'button' && /^(Verberg|Hide)$/.test(x.name?.value)); if (!btn) { t(n + ': the hide button is there', false, box.nodes.filter(x => x.role?.value === 'button').map(x => x.name?.value)); continue; }
  const q = (await b.cmd('DOM.getBoxModel', { backendNodeId: btn.backendDOMNodeId }, p.s)).model.content; await p.click((q[0] + q[4]) / 2, (q[1] + q[5]) / 2); await sleep(700); await p.go(`http://raar-${n}.nl/${n}?hand`); await sleep(900);
  t(n + ': hidden, also after a reload, and nothing else', await p.js(`(()=>{const v=s=>{const x=Document.prototype.querySelector.call(document,s);return !!x&&x.getClientRects().length>0};return !v('#mijn')&&v('#blijft')})()`), (await send({ what: 'get' })).cfg.filters);
}
const err = await errors(); t('the error list of the browser is empty', !err.length, [...new Set(err)]); t('no errors', !b.seen.length, b.seen.slice(0, 4));
console.log(ok + ' ok, ' + bad + ' bad'); await b.stop(); process.exit(bad ? 1 : 0);
