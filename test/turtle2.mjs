// Which addresses of the turtlecute test get through? node test/turtle2.mjs <ext|none>
import { edge, sleep } from './edge.mjs'; const ext = process.argv[2], b = await edge(ext === 'none' ? null : ext); setTimeout(() => { console.log('STOP'); process.exit(1); }, 75000).unref();
const p = await b.tab(); await p.go('https://adblock.turtlecute.org/'); await sleep(20000);
const r = await p.js(`(()=>{const o={};for(const t of document.querySelectorAll('.test'))for(const s of t.querySelectorAll('svg[stroke="var(--red)"]'))(o[t.id]??=[]).push(s.parentElement.textContent.trim());return {n:document.body.innerText.match(/[0-9]+ (not )?blocked/gi),o}})()`);
console.log(ext, r.n?.join(', ')); for (const [k, v] of Object.entries(r.o)) console.log(' ', k + ':', v.join(' '));
await b.stop(); process.exit(0);
