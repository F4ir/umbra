// Builds the extension: node build.mjs [--fresh] [--zip]
// --store also makes a version for the Chrome Web Store: only the blocker, without the video tools and incognito mode, and without updating itself. The store does that.
// --fresh downloads the newest filter lists first. --to <folder> only builds there, without touching the folder the browser uses.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import * as esbuild from 'esbuild'; import { sign } from './sign.mjs';
import { groups } from './groups.mjs';
import { download } from './get.mjs';
import { place } from './place.mjs';
import { compile, isYt, joinLists, prune, lineHashes, youtubeRules, YT_GROUPS } from './src/core.js';
import { lean, pack } from './src/pack.js';
import * as scr from './vendor/flat/js/make-scriptlets.js';
import { builtinScriptlets } from './vendor/flat/js/resources/scriptlets.js';
import { bucketOf, BUCKETS } from '../ext/lib/shared.js';

const log = console.log; console.log = () => {};
const fresh = process.argv.includes('--fresh');
const root = path.resolve(import.meta.dirname, '..');
const V = path.join(root, 'build/vendor');
const version = process.env.UMBRA_VERSION || JSON.parse(fs.readFileSync(path.join(root, 'ext/manifest.json'), 'utf8')).version;
const to = process.argv.includes('--to') ? path.resolve(process.argv[process.argv.indexOf('--to') + 1]) : null, work = to ?? path.join(root, 'out/.new');
fs.mkdirSync(path.join(root, 'build/lists'), { recursive: true });

async function getList(url) {
  const f = path.join(root, 'build/lists', url.replace(/^https?:\/\//, '').replace(/[^\w.-]+/g, '_'));
  if (!fresh && fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
  for (let i = 0; ; i++) {
    try {
      const t = (await download(url)).toString('utf8');
      if (t.length < 500 || /^\s*<(!doctype|html)/i.test(t)) throw new Error('no filter list');
      fs.writeFileSync(f, t); return t;
    } catch (e) {
      if (i < 3) { await new Promise(r => setTimeout(r, 1500 * (i + 1))); continue; }
      if (fs.existsSync(f)) { log('  ! old copy used for', url, e.message); return fs.readFileSync(f, 'utf8'); }
      throw new Error(url + ': ' + e.message);
    }
  }
}
const DPG = 'ad.nl,volkskrant.nl,trouw.nl,parool.nl,nu.nl,tweakers.net,bd.nl,bndestem.nl,destentor.nl,ed.nl,gelderlander.nl,pzc.nl,tubantia.nl,indebuurt.nl,autotrack.nl,autoweek.nl,libelle.nl,flair.nl,margriet.nl,donaldduck.nl,vtwonen.nl,independer.nl,sportnieuws.nl,buienradar.nl,rtl.nl,rtlnieuws.nl,videoland.com,qmusic.nl,qmusic.be,joe.nl,joe.be,hln.be,demorgen.be,humo.be,7sur7.be,vtm.be,vtmgo.be';
// Rules of our own.
// Ad and measuring addresses the lists leave out, mostly of phones and apps. Only when another site asks for them.
const THIRD = 'advertising-api-eu.amazon.com mads-eu.amazon.com device-metrics-us.amazon.com device-metrics-us-2.amazon.com pixel.quora.com q.quora.com qevents.quora.com ads-api.x.com analytics.x.com d.reddit.com snap.licdn.com tr.facebook.com c.bing.com browser.events.data.microsoft.com browser.events.data.msn.com mon.tiktokv.com xp.apple.com prd.jwpltx.com api.fyber.com ngfts.lge.com ads.roku.com analyticsengine.s3.amazonaws.com analytics.s3.amazonaws.com an.facebook.com ads-api.tiktok.com ads-sg.tiktok.com business-api.tiktok.com log.byteoversea.com udcm.yahoo.com analytics.query.yahoo.com log.fc.yahoo.com gemini.yahoo.com adtech.yahooinc.com unityads.unity3d.com appmetrica.yandex.ru adfstat.yandex.ru metrika.yandex.ru iot-eu-logser.realme.com iot-logser.realme.com bdapi-ads.realmemobile.com bdapi-in-ads.realmemobile.com adsfs.oppomobile.com ads.oppomobile.com iadsdk.apple.com api-adservices.apple.com books-analytics-events.apple.com weather-analytics-events.apple.com notes-analytics-events.apple.com mistat.xiaomi.com mistat.india.xiaomi.com mistat.rus.xiaomi.com tracking.rus.miui.com'.split(' ').map(h => `||${h}^$third-party\n`).join('');
// Scripts whose absence sites notice: these get an empty stand-in, so nobody asks to turn the blocker off.
const STANDIN = `||imasdk.googleapis.com/js/sdkloader/ima3.js$script,redirect=google-ima.js
||cdn.taboola.com^$script,redirect=noop.js
||contextual.media.net^$script,redirect=noop.js
||static.criteo.net^$script,redirect=noop.js
||adservice.google.com^$xhr,redirect=noop.txt
||connect.facebook.net^$xhr,redirect=noop.txt
@@||canyoublockit.com^$popup
`;
// The lists hide the ads of Bing and take that back again with an exception, so they stayed. An own way of writing it is not taken back. Also for ads dressed up as a normal result.
const BING = `bing.com##li.b_ad
bing.com##li.b_adLastChild
bing.com##li.b_adBottom
bing.com##div.pa_sb
bing.com##.b_split_card:has(> .b_magSponsored)
bing.com##.b_magSponsored
bing.com###b_results > li:has(h2 a[href*="bing.com/aclk"])
bing.com###b_results > li:has(h2 a[href*="bing.com/aclick"])
`;
// The list only knows the English and German name of the AI overview. This looks at what it is, so it works in every language.
const AI = `google.*###Odp5De:has([data-aioc])
google.*##[role="listitem"]:has(a[href*="udm=50"])
bing.com###b-scopeListItem-copilotsearch
`;
const OWN = { ai: AI, ads: STANDIN + BING, privacy: THIRD, cookies: `${DPG}##+js(aeld, click, /isTrusted.*stopImmediatePropagation/)\n` };
import { GRAB, GRAB_NAME, HOME, readGrab, SPY, TUNNEL } from '../ext/lib/grab.js';
const grabbers = [...new Set([...readGrab(fs.readFileSync(path.join(root, 'build/grabbers.txt'), 'utf8')), ...readGrab(await getList(GRAB).catch(() => ''))])];
const texts = {};
await Promise.all(groups.map(async g => { texts[g.id] = await Promise.all(g.urls.map(async url => ({ url, text: await getList(url) }))); }));

// The parts that the version for the store does not have. What is left in their place does nothing.
const LEFT = /[\\/]ext[\\/](src[\\/]bg[\\/](self|version|incognito)|src[\\/]ui[\\/]video|lib[\\/](folder|renew|links))\.js$/, KEEP = { DONATE: s => s.match(/export const DONATE = .*/)[0], NEWEST: () => `export const NEWEST = '';`, DOWNLOAD: () => `export const DOWNLOAD = '';` };
const without = { name: 'without', setup(b) { b.onLoad({ filter: LEFT }, a => { const s = fs.readFileSync(a.path, 'utf8'); return { contents: [...s.matchAll(/^export (?:async )?(?:const|function) (\w+)/gm)].map(([, n]) => KEEP[n]?.(s) ?? `export const ${n} = async () => null;`).join('\n'), loader: 'js' }; }); } };
async function make(target) {
  const firefox = target === 'firefox', store = target === 'store';
  const out = path.join(work, target === 'chrome' ? 'umbra' : 'umbra-' + target);
  fs.rmSync(out, { recursive: true, force: true });
  const w = (f, d) => { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, typeof d === 'string' || Buffer.isBuffer(d) ? d : JSON.stringify(d)); };
  fs.cpSync(path.join(root, 'ext'), out, { recursive: true, filter: s => !/[\\/]ext[\\/](src|lib)([\\/]|$)/.test(s) });

  const secret = 'u' + crypto.randomBytes(8).toString('hex');
  const read = f => fs.readFileSync(path.join(V, 'flat/js', f), 'utf8');
  scr.resetAll(); scr.init(builtinScriptlets);
  const KEY = secret;
  const T = { begin: read('scriptlet-begin.template.js'), core: read('scriptlet.template.js'), end: read('scriptlet-end.template.js') };

  const buckets = Array.from({ length: BUCKETS }, () => ({})), rx = [], generic = [], regex = {}, popup = {}, info = [], hashes = [], kinds = { ads: new Set(), track: new Set() };
  let docs = [], resources = new Set(), scripts = {}, plain = 0;
  for (const [gi, g] of groups.entries()) {
    const text = (OWN[g.id] ?? '') + prune(joinLists(texts[g.id]), firefox);
    hashes.push(...lineHashes(text));
    const r = await compile(text, { firefox });
    plain += r.rules.length;
    w(`rules/${g.id}.json`, '[\n' + r.rules.map(x => JSON.stringify(x)).join(',\n') + '\n]');
    for (const x of [...r.rules, ...r.regex]) { const p = x.action.redirect?.extensionPath; if (p) resources.add(p.slice(1)); }
    if (r.regex.length) regex[g.id] = r.regex;
    popup[g.id] = { block: [...new Set([...r.popup.block, ...r.docs])], allow: [...new Set([...r.popup.allow, ...r.docsAllow])] };
    if (g.id === 'malware') docs = r.hostsOnly;
    if (g.id === 'ads' || g.id === 'privacy' || g.lang) for (const x of r.rules) if (x.action.type === 'block') {
      const c = x.condition, h = /^\|\|([a-z0-9.-]+)\^/.exec(c.urlFilter ?? '');
      for (const d of c.initiatorDomains ? [] : c.requestDomains ?? (h ? [h[1]] : [])) if (d.split('.').length <= 3) kinds[g.id === 'privacy' ? 'track' : 'ads'].add(d);
    }
    for (const [h, sels] of Object.entries(r.hosts)) (buckets[bucketOf(h)][h] ??= {})[gi] = sels;
    for (const [re, sels] of Object.entries(r.regexHosts)) rx.push([gi, re, sels]);
    generic.push({ k: r.generic, b: r.broad, off: r.genericOff, on: r.genericOn });
    for (const d of r.scriptlets) if (!(YT_GROUPS.includes(g.id) && isYt(d))) scr.compile(g.id, d);
    const res = scr.commit(g.id, T.core, secret); scr.reset();
    for (const world of ['MAIN', 'ISOLATED']) if (res[world]) {
      const s = res[world], all = s.hasRegexes || s.hasAncestors || s.hasEntities || s.hostnames.includes('*');
      w(`scriptlets/${g.id}-${world.toLowerCase()}.js`, lean(pack(s.code)));
      (scripts[g.id] ??= {})[world] = all ? '*' : s.hostnames;
    }
    info.push({ id: g.id, on: g.on, lang: !!g.lang, rules: r.rules.length + r.regex.length, hide: Object.keys(r.hosts).length + Object.keys(r.generic).length + r.broad.length, urls: g.urls, trusted: !!g.trusted });
  }
  const fw = scr.commitFramework(T.begin, T.end, secret);
  for (const world of ['MAIN', 'ISOLATED']) if (fw[world]) for (const id of world === 'MAIN' ? ['page-main', 'page-main-yt'] : ['page-isolated', 'extra-top', 'extra-frames']) {
    // One copy per registration: a browser runs the same file only once in a page, so a shared one leaves the second set without its start.
    w(`scriptlets/begin-${id}.js`, lean(fw[world].beginCode)); w(`scriptlets/end-${id}.js`, lean(fw[world].endCode));
  }

  // All page scripts in one file, for own filters and updates.
  const names = [], codes = [], fns = new Set();
  for (const s of builtinScriptlets) {
    if (!fns.has(s.fn.name)) { fns.add(s.fn.name); codes.push(s.fn.toString()); }
    if (!s.name.endsWith('.fn')) for (const n of [s.name, ...(s.aliases ?? [])]) names.push(`${JSON.stringify(n)}:[${s.fn.name},${s.world === 'ISOLATED' ? 1 : 0},${s.requiresTrust ? 1 : 0}]`);
  }
  // YouTube has its own file, see ytcore.js.
  const ytr = { t: Date.now(), r: await youtubeRules(YT_GROUPS.flatMap(g => texts[g]), firefox) };
  if (ytr.r.length < 8) throw new Error('almost no rules for YouTube: ' + ytr.r.length);
  const core = fs.readFileSync(path.join(root, 'ext/src/content/ytcore.js'), 'utf8').replace('export function', 'function');
  for (const iso of [false, true]) w(`scriptlets/yt-${iso ? 'isolated' : 'main'}.js`, lean(`(function(){const scriptletGlobals={};\n${codes.join('\n')}\nconst all={${names.join(',')}};${core}\ncore(all,${JSON.stringify(ytr)},${JSON.stringify(KEY)},${iso});})();void 0;`));
  w('scriptlets/all.js', `(function(){const todo=self.$umbraTodo;delete self.$umbraTodo;if(!Array.isArray(todo))return;const scriptletGlobals={};\n${codes.join('\n')}\nconst all={${names.join(',')}};for(const [n,trusted,...a] of todo){const f=all[n];if(!f||(f[2]&&!trusted))continue;try{f[0](...a)}catch{}}})();void 0;`);

  w('data/cosmetic.json', { buckets, rx });
  w('data/generic.json', generic);
  w('data/net.json', { regex, popup });
  w('data/hosts.txt', docs.join('\n'));
  w('data/grab.txt', grabbers.join('\n'));
  w('data/kinds.json', { ads: [...kinds.ads], track: [...kinds.track].filter(d => !kinds.ads.has(d)) });
  w('data/groups.json', { built: new Date().toISOString().slice(0, 10), stamp: secret, groups: info, scripts });
  w('data/lines.bin', Buffer.from(new Uint32Array([...new Set(hashes)]).sort().buffer));
  for (const f of resources) fs.cpSync(path.join(V, 'ubo/src', f), path.join(out, f));

  // Code
  const common = { bundle: true, minify: false, plugins: store ? [without] : [], legalComments: 'none', charset: 'utf8', logLevel: 'error', target: firefox ? 'firefox128' : 'chrome121', define: { FIREFOX: String(firefox), STORE: String(store), KEY: JSON.stringify(KEY), ORDER: JSON.stringify(groups.map(g => [g.id, g.on])), GRABS: JSON.stringify({ name: GRAB_NAME, home: HOME, list: [...grabbers, ...SPY], tunnel: TUNNEL }) } };
  const src = f => path.join(root, 'ext/src', f);
  await Promise.all([
    esbuild.build({ ...common, entryPoints: [src('bg/main.js')], outfile: path.join(out, 'bg.js'), format: 'esm' }),
    esbuild.build({ ...common, entryPoints: [src('compile.js')], outfile: path.join(out, 'compile.js'), format: 'esm' }),
    esbuild.build({ ...common, entryPoints: { popup: src('ui/popup.js'), options: src('ui/options.js'), blocked: src('ui/blocked.js'), start: src('ui/start.js') }, outdir: out, format: 'iife' }),
    esbuild.build({ ...common, entryPoints: { cosmetic: src('content/cosmetic.js'), picker: src('content/picker.js'), youtube: src('content/youtube.js'), dpg: src('content/dpg.js'), links: src('content/links.js'), results: src('content/results.js'), privacy: src('content/privacy.js'), notify: src('content/notify.js'), unlock: src('content/unlock.js'), autoplay: src('content/autoplay.js'), clicks: src('content/clicks.js'), geo: src('content/geo.js'), geoask: src('content/geoask.js'), windows: src('content/windows.js'), paste: src('content/paste.js'), pasteask: src('content/pasteask.js'), first: src('content/first.js') }, outdir: path.join(out, 'content'), format: 'iife' }),
  ]);
  // After an update a page that was still open keeps its old scripts. Those may not fill the error list.
  const quiet = (s, n) => { const x = s.split('chrome.runtime.sendMessage('); if (x.length !== n + 1) throw new Error('other messages than expected: ' + (x.length - 1)); return x.join('(async m => { try { return await chrome.runtime.sendMessage(m); } catch { } })('); };
  w('content/procedural.js', quiet(fs.readFileSync(path.join(V, 'ubo/platform/mv3/extension/js/scripting/css-api.js'), 'utf8') + '\n' + fs.readFileSync(path.join(V, 'ubo/platform/mv3/extension/js/scripting/css-procedural-api.js'), 'utf8'), 3));
  // Nobody in Umbra listens to its line to the background, and right after an update it gives an error.
  const noLine = s => { const x = s.split('chrome.runtime.connect({ name: `instance-${consent.id}` });'); if (x.length !== 2) throw new Error('autoconsent connects in another way now'); return x.join(''); };
  // A page can be without a head, or without anything at all. These two then stopped with an error. On a slow computer an answer can come too late, that is nothing to report.
  const calm = s => { for (const [a, b] of [['throw new Error(`${selector} did not match any elements`);', 'return Promise.reject(new Error("nothing there"));'], ['parent.appendChild(css);', 'parent?.appendChild(css);'], ['console.warn("no eval #", id);', '']]) { if (s.split(a).length !== 2) throw new Error('autoconsent changed: ' + a); s = s.replace(a, () => b); } return s; };
  w('content/consent.js', calm(noLine(quiet(fs.readFileSync(path.join(V, 'autoconsent/dist/addon-mv3/content.bundle.js'), 'utf8'), 1))));
  fs.copyFileSync(path.join(V, 'autoconsent/rules/compact-rules.json'), path.join(out, 'data/consent.json'));

  // Manifest
  const m = JSON.parse(fs.readFileSync(path.join(root, 'ext/manifest.json'), 'utf8'));
  m.version = version;
  m.declarative_net_request = { rule_resources: groups.map(g => ({ id: g.id, enabled: g.on, path: `rules/${g.id}.json` })) };
  m.web_accessible_resources = [{ resources: [...resources].sort(), matches: ['<all_urls>'], ...(firefox ? {} : { use_dynamic_url: true }) }, { resources: ['blocked.html'], matches: ['<all_urls>'] }];
  if (firefox) {
    m.background = { scripts: ['bg.js'], type: 'module' };
    delete m.minimum_chrome_version; delete m.incognito; // Firefox shows its pages there anyway
    m.permissions = m.permissions.filter(p => p !== 'offscreen');
    m.browser_specific_settings = { gecko: { id: 'umbra@f4ir', strict_min_version: '128.0' } };
  }
  w('manifest.json', JSON.stringify(m, null, 2));
  w('LICENSE', fs.readFileSync(path.join(V, 'ubo/LICENSE.txt')));
  if (store) {
    for (const f of ['start-here.html', 'start.js', 'content/dark.css', 'content/unlock.css', 'content/unlock.js', 'content/first.js']) fs.rmSync(path.join(out, f), { force: true });
    m.permissions = m.permissions.filter(p => !['browsingData', 'cookies'].includes(p)); w('manifest.json', JSON.stringify(m, null, 2));
  }
  // With this an update knows which files are its own.
  const all = (d, r = '') => fs.readdirSync(path.join(d, r), { withFileTypes: true }).flatMap(e => e.isDirectory() ? all(d, r + e.name + '/') : [r + e.name]); w('data/files.json', [...all(out), 'data/files.json'].sort());
  const size = d => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
  log(`${target}: ${plain} rules, ${Object.values(regex).flat().length} regex, ${docs.length} unsafe sites, ${(size(out) / 1e6).toFixed(1)} MB`);
  return out;
}
const outs = [];
for (const t of ['chrome', 'firefox', ...(process.argv.includes('--store') ? ['store'] : [])]) { const o = await make(t); outs.push(to ? o : place(o, path.join(root, 'out', path.basename(o)))); }
if (!to) fs.rmSync(work, { recursive: true, force: true });
// The two files people download, each with one folder in it.
if (process.argv.includes('--zip')) for (const o of outs) {
  const shop = o.endsWith('store'), name = o.endsWith('firefox') ? 'Umbra-Firefox' : shop ? 'Umbra-Store' : 'Umbra', tmp = fs.mkdtempSync(path.join(path.dirname(o), '.zip-')), z = path.join(path.dirname(o), name + '.zip');
  // The browser makes _metadata itself.
  fs.cpSync(o, path.join(tmp, name), { recursive: true, filter: f => path.basename(f) !== '_metadata' }); fs.rmSync(z, { force: true });
  // Windows has its own tar that can make a zip, the one from Git cannot.
  if (process.platform === 'win32') execFileSync(path.join(process.env.SystemRoot, 'System32/tar.exe'), ['-a', '-c', '-f', z, ...(shop ? fs.readdirSync(path.join(tmp, name)) : [name])], { cwd: shop ? path.join(tmp, name) : tmp }); else execFileSync('zip', ['-qr', z, shop ? '.' : name], { cwd: shop ? path.join(tmp, name) : tmp });
  fs.rmSync(tmp, { recursive: true, force: true }); log(path.basename(z), version, (fs.statSync(z).size / 1e6).toFixed(1) + ' MB', name === 'Umbra' ? sign(z, version) ? 'signed' : 'NOT signed, no key' : '');
}
