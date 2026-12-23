// Which rule decides about an address? node test/why.mjs <initiator,initiator> <host> ...
import { edge, sleep, root } from './edge.mjs'; import fs from 'node:fs'; const [,, inits, ...hosts] = process.argv; setTimeout(() => { console.log('STOP'); process.exit(1); }, 60000).unref();
const b = await edge('out/umbra-chrome'), t = (await b.cmd('Target.getTargets')).targetInfos.find(x => x.type === 'service_worker' && x.url.includes(b.id)), { sessionId } = await b.cmd('Target.attachToTarget', { targetId: t.targetId, flatten: true }), cache = {};
const file = g => cache[g] ??= Object.fromEntries(JSON.parse(fs.readFileSync(`${root}/out/umbra-chrome/rules/${g}.json`)).map(r => [r.id, r]));
for (const h of hosts) for (const i of inits.split(',')) { const out = [];
  for (const type of ['xmlhttprequest', 'script', 'image']) { const r = await b.cmd('Runtime.evaluate', { expression: `chrome.declarativeNetRequest.testMatchOutcome({url:'https://${h}/',initiator:'https://${i}',type:'${type}'}).then(x=>JSON.stringify(x.matchedRules))`, awaitPromise: true, returnByValue: true }, sessionId); const m = JSON.parse(r.result.value ?? '[]')[0]; let d = 'nothing';
    if (m) { try { const x = file(m.rulesetId)[m.ruleId]; d = x.action.type + (x.action.redirect ? ' ' + JSON.stringify(x.action.redirect).slice(0, 70) : '') + (x.action.type === 'allow' ? ' ' + JSON.stringify(x.condition).slice(0, 230) : ''); } catch { d = m.rulesetId + '#' + m.ruleId; } } out.push(type.slice(0, 6) + '=' + d); }
  console.log(h.padEnd(34), i.padEnd(24), out.join('  ')); }
await b.stop(); process.exit(0);
