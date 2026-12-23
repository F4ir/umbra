// Keeps Umbra up to date by itself: node build/auto.mjs [--now]
// Builds in a separate folder, tests that in a real browser without a window, and only then replaces the version in use.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync, spawnSync } from 'node:child_process'; import { download } from './get.mjs'; import { place } from './place.mjs';
const dir = import.meta.dirname, root = path.resolve(dir, '..'), V = path.join(dir, 'vendor'), DAY = 864e5, P = (...a) => path.join(...a);
const stateFile = P(dir, 'auto.json'), state = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : { engine: '1.78.0', built: 0 };
const save = o => fs.writeFileSync(stateFile, JSON.stringify(Object.assign(state, o), null, 2));
const log = s => { const l = new Date().toISOString().slice(0, 16).replace('T', ' ') + '  ' + s; console.log(l); const f = P(dir, 'auto.log'), old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean) : []; fs.writeFileSync(f, [...old.slice(-200), l].join('\n') + '\n'); };
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 4; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0); return false; };
const run = (args, env = {}) => { const r = spawnSync(process.execPath, args, { cwd: root, env: { ...process.env, ...env }, encoding: 'utf8', timeout: 300000, windowsHide: true }); return { ok: r.status === 0, text: ((r.stdout ?? '') + (r.stderr ?? '')).trim() }; };
const swap = [['ubo', 'ubo'], ['flat', 'flat']], undo = () => { for (const [d] of swap) if (fs.existsSync(P(V, d + '.old'))) { fs.rmSync(P(V, d), { recursive: true, force: true }); fs.renameSync(P(V, d + '.old'), P(V, d)); } };

// The engine of uBlock Origin: official releases only, and only when they have been out for four days without being replaced.
async function engine() {
  const list = JSON.parse(await download('https://api.github.com/repos/gorhill/uBlock/releases?per_page=20')).filter(x => !x.prerelease && !x.draft && /^\d+(\.\d+){1,3}$/.test(x.tag_name) && Date.now() - Date.parse(x.published_at) > 4 * DAY && newer(x.tag_name, state.engine)).map(x => x.tag_name);
  return list.sort((a, b) => newer(a, b) ? -1 : 1)[0];
}
async function fetchEngine(tag) {
  const tmp = P(dir, '.engine'); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp);
  fs.writeFileSync(P(tmp, 'u.tgz'), await download('https://codeload.github.com/gorhill/uBlock/tar.gz/refs/tags/' + tag, { ms: 180000 }));
  execFileSync(process.platform === 'win32' ? P(process.env.SystemRoot, 'System32/tar.exe') : 'tar', ['-xzf', 'u.tgz'], { cwd: tmp });
  const src = P(tmp, fs.readdirSync(tmp).find(f => f !== 'u.tgz')), ubo = P(V, 'ubo'), js = P(V, 'flat/js'), cp = (a, b) => fs.cpSync(a, b, { recursive: true }), M = P(ubo, 'platform/mv3');
  undo(); for (const [d] of swap) fs.renameSync(P(V, d), P(V, d + '.old'));
  cp(P(src, 'src/js'), P(ubo, 'src/js')); cp(P(src, 'src/lib'), P(ubo, 'src/lib')); cp(P(src, 'src/web_accessible_resources'), P(ubo, 'src/web_accessible_resources')); cp(P(src, 'platform/mv3'), M); fs.copyFileSync(P(src, 'LICENSE.txt'), P(ubo, 'LICENSE.txt'));
  cp(P(ubo, 'src/js'), js); cp(P(M, 'extension/js'), js); if (fs.existsSync(P(M, 'extension/js/offscreen'))) cp(P(M, 'extension/js/offscreen'), js);
  cp(P(ubo, 'src/lib'), P(js, 'lib')); cp(P(ubo, 'src/lib'), P(V, 'flat/lib')); fs.copyFileSync(P(ubo, 'src/lib/punycode.js'), P(js, 'punycode.js'));
  fs.rmSync(tmp, { recursive: true, force: true });
}

const lock = P(dir, 'auto.lock'); if (fs.existsSync(lock) && Date.now() - fs.statSync(lock).mtimeMs < 15 * 60000) { console.log('already running'); process.exit(0); } fs.writeFileSync(lock, '');
const test = P(root, 'out/.test'), base = JSON.parse(fs.readFileSync(P(root, 'ext/manifest.json'), 'utf8')).version;
try {
  undo(); const tag = await engine();
  if (!tag && Date.now() - state.built < 7 * DAY && !process.argv.includes('--now')) { log('up to date'); }
  else {
    const version = `${base}.${Math.floor((Date.now() - Date.UTC(2026, 11, 1)) / DAY)}`;
    if (tag) { log('new engine ' + tag); await fetchEngine(tag); }
    let b; for (let i = 0; i < 2 && !b?.ok; i++) b = run(['build/build.mjs', '--fresh', '--to', test], { UMBRA_VERSION: version }); if (!b.ok) throw new Error('build: ' + b.text.slice(-300));
    const browser = ['edge', 'chrome'].find(x => run(['test/pc.mjs', x, '--there']).ok); if (!browser) throw new Error('no browser to test with');
    // A slow site can spoil one test, so there is a second chance.
    let t; for (let i = 0; i < 2 && !t?.ok; i++) t = run(['test/pc.mjs', browser, '--ext', P(test, 'umbra-chrome')]); if (!t.ok) throw new Error('test: ' + t.text.split('\n').filter(l => /FAIL|STOP/.test(l)).join('; '));
    for (const n of ['umbra-chrome', 'umbra-firefox']) place(P(test, n), P(root, 'out', n));
    for (const [d] of swap) fs.rmSync(P(V, d + '.old'), { recursive: true, force: true });
    save({ built: Date.now(), version, ...(tag ? { engine: tag } : {}) }); log(`updated to ${version}, tested in ${browser}`);
  }
} catch (e) { undo(); log('kept the current version, ' + e.message); process.exitCode = 1; }
fs.rmSync(test, { recursive: true, force: true }); fs.rmSync(lock, { force: true });
