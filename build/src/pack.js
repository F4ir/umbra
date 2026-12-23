// Makes the page scripts light. The browser reads them again on every page and in every frame, and the lists of
// sites in them are huge. Here the names go into one text per length, and rules are only unpacked for a site that has them.
import * as esbuild from 'esbuild';
const must = (s, a, b) => { const i = s.indexOf(a); if (i < 0) throw new Error('pack: not found: ' + a.slice(0, 60)); return s.slice(0, i) + b + s.slice(i + a.length); };
const between = (s, a, z, b) => { const i = s.indexOf(a), j = s.indexOf(z, i); if (i < 0 || j < 0) throw new Error('pack: not found: ' + a.slice(0, 60)); return s.slice(0, i) + b + s.slice(j); };
const take = (s, name) => { const m = new RegExp(`const ${name} = /\\* \\d+ \\*/ (\\[.*\\]);\\r?\\n`).exec(s); if (!m) throw new Error('pack: no ' + name); return [JSON.parse(m[1]), m[0]]; };
const chunks = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
const SIZE = 32;

export function pack(code) {
  const lines = s => JSON.stringify(s);
  if (/const scriptletHostnames = \/\*/.test(code)) {
    const [names, nameLine] = take(code, 'scriptletHostnames'), [refs, refLine] = take(code, 'arglistRefs'), by = {};
    names.forEach((n, i) => (by[n.length] ??= []).push([n, refs[i]]));
    const N = {}, R = {}; for (const [l, a] of Object.entries(by)) { a.sort((x, y) => x[0] < y[0] ? -1 : 1); N[l] = a.map(x => x[0]).join(''); R[l] = a.map(x => x[1]).join(' '); }
    code = must(code, nameLine, `const names = ${lines(N)};\n`);
    code = between(code, 'const collectArglistRefIndices =', 'const indicesFromHostname =', `const collect = hn => {
        const n = hn.length, s = names[n]; if ( s === undefined ) { return; }
        let l = 0, r = s.length / n;
        while ( l < r ) {
            const i = l + r >>> 1, c = s.substr(i * n, n);
            if ( c === hn ) { found.push([ n, i ]); return; }
            if ( hn < c ) { r = i; } else { l = i + 1; }
        }
    };
    `);
    code = between(code, 'const indicesFromHostname =', 'const todoIndices =', `const found = [];
    const indicesFromHostname = (d, suffix = '') => {
        for ( const hn of d.hns ) { collect(hn + suffix); }
        if ( d.hns.length !== 0 && HAS_ENTITIES ) { for ( const en of d.ens ) { collect(en + suffix); } }
    };
    `).replace('HAS_ENTITIES', /const \$?hasEntities\$? = true|const \$hasEntities\$ = true/.test(code) ? 'true' : 'false');
    code = must(code, 'const todoIndices = new Set();', '').replaceAll('indicesFromHostname(todoIndices, ', 'indicesFromHostname(');
    code = between(code, '// Collect arglist references', 'if ( $hasRegexes$ )', `if ( found.length !== 0 ) {
        const refs = ${lines(R)};
        for ( const [ n, i ] of found ) { for ( const ref of refs[n].split(' ', i + 1)[i].split(',') ) { todo.add(+ref); } }
    }
}

`);
  }
  const [lists, listLine] = take(code, 'arglists'), [args, argLine] = take(code, 'args');
  code = must(code, listLine, `const lists = ${lines(chunks(lists, SIZE).map(c => c.join(' ')))};\n`);
  code = must(code, argLine, `const packed = ${lines(chunks(args, SIZE).map(c => JSON.stringify(c)))}, open = [];
    const arg = i => { const c = i / ${SIZE} | 0; return (open[c] ??= JSON.parse(packed[c]))[i % ${SIZE}]; };\n`);
  code = must(code, 'const arglist = JSON.parse(`[${arglists[ref]}]`);', `const arglist = lists[ref / ${SIZE} | 0].split(' ')[ref % ${SIZE}].split(',').map(Number);`);
  code = must(code, '.map(a => args[a])', '.map(arg)');
  return code;
}
// Only white space and comments go. Names stay, because some page scripts look at them.
export const lean = code => '/* Made with uBlock Origin (GPL 3.0), https://github.com/gorhill/uBlock */\n' + esbuild.transformSync(code, { minifyWhitespace: true, legalComments: 'none', charset: 'utf8' }).code;
