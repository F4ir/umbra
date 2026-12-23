// webbrowsertools.com/popup-blocker: which windows open after a real click? node test/popups.mjs <ext|none> [off]
import { edge, sleep } from './edge.mjs'; const [,, ext, strict] = process.argv, b = await edge(ext === 'none' ? null : ext); setTimeout(() => { console.log('STOP'); process.exit(1); }, 170000).unref();
const own = b.id && (await b.cmd('Target.getTargets')).targetInfos.find(t => t.url.includes(b.id + '/options'));
if (strict && own) { const { sessionId } = await b.cmd('Target.attachToTarget', { targetId: own.targetId, flatten: true }); await b.cmd('Runtime.evaluate', { expression: `chrome.runtime.sendMessage({what:'set',cfg:{windows:${strict !== 'off'}}})`, awaitPromise: true }, sessionId); }
const p = await b.tab(), { sessionId: s } = await b.cmd('Target.attachToTarget', { targetId: p.targetId, flatten: true }), U = 'https://webbrowsertools.com/popup-blocker/'; const load = async () => { await p.go(U); await sleep(2500); }; await load();
const list = await p.js(`(window.q=[...document.querySelectorAll('input[type=button],input[type=submit],a[target=_blank]')].filter(e=>/^Method #/.test(e.value||e.textContent))).map((e,i)=>{let h=e;while(h&&!/^\\.\\.\\./.test(h.textContent.trim())){h=h.previousElementSibling??h.parentElement;if(h===document.body)h=null}return (h?.textContent.trim().split('\\n')[0].slice(0,24)??'')+' '+(e.value||e.textContent)+' '+(e.getAttribute('onclick')||e.getAttribute('href')||'').slice(0,34)})`);
const open = async () => (await b.cmd('Target.getTargets')).targetInfos.filter(t => t.type === 'page' && t.targetId !== p.targetId && t.targetId !== own?.targetId && !/^(edge|chrome|devtools):|blocked\.html/.test(t.url));
let through = 0; for (const [i, name] of list.entries()) {
  const at = await p.js(`(()=>{const e=[...document.querySelectorAll('input[type=button],input[type=submit],a[target=_blank]')].filter(e=>/^Method #/.test(e.value||e.textContent))[${i}];if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`).catch(() => null);
  if (!at) { console.log('?', name); await load(); continue; } await sleep(120);
  for (const type of ['mousePressed', 'mouseReleased']) await b.cmd('Input.dispatchMouseEvent', { type, x: at[0], y: at[1], button: 'left', clickCount: 1 }, s); await sleep(1500);
  const o = await open(), here = await p.js('location.href').catch(() => '?'), moved = !here.startsWith(U); if (o.length || moved) through++;
  console.log((o.length ? 'OPEN  ' : moved ? 'MOVED ' : 'closed'), name, o.length ? o[0].url.slice(0, 40) : moved ? here.slice(0, 60) : ''); for (const t of o) await b.cmd('Target.closeTarget', { targetId: t.targetId }).catch(() => {}); if (moved) await load();
}
console.log(ext, strict ?? '', 'through:', through, 'of', list.length); if (process.argv[5]) await p.shot(process.argv[5]); await b.stop(); process.exit(0);
