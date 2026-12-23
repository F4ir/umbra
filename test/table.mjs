import fs from 'node:fs'; const names = ['none', 'umbra-chrome', 'other-ubol', 'other-abp'], T = {};
for (const n of names) for (const i of [0, 1]) for (const r of JSON.parse(fs.readFileSync(`cmp-${n}-${i}.json`))) (T[r.u] ??= {})[n] = r;
const cell = r => r ? `${String(r.n).padStart(4)}${r.cookie ? ' C' : '  '}${r.txt < 300 ? '!' : ' '}${(r.dom / 1000).toFixed(1).padStart(5)}s` : '-'; console.log(''.padEnd(36), names.map(n => n.slice(0, 12).padEnd(14)).join(''));
for (const u in T) console.log(u.padEnd(36), names.map(n => cell(T[u][n]).padEnd(14)).join(''));
console.log('total'.padEnd(36), names.map(n => { const v = Object.values(T).map(x => x[n]).filter(Boolean); return `${String(v.reduce((a, r) => a + r.n, 0)).padStart(4)} ${v.filter(r => r.cookie).length}C`.padEnd(14); }).join(''));
