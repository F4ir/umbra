// Reads the error list of the extensions page. node errs.mjs <ext> [other build that replaces the files while the browser runs]
import fs from 'node:fs'; import { start, sleep, ready } from './lib.mjs';
const [,, name, other] = process.argv; const dir = `${name}-err${process.pid}`; fs.cpSync(name, dir, { recursive: true }); if (process.env.BREAK) fs.writeFileSync(dir + '/scriptlets/begin-page-isolated.js', 'void 0;'); // proves that this test sees errors
const b = await start(dir); await ready(b); const id = new URL(b.sw.url()).host;
const errors = async () => { const p = await b.ctx.newPage(); await p.goto('chrome://extensions'); const r = await p.evaluate(async id => { await chrome.developerPrivate.updateProfileConfiguration({ inDeveloperMode: true }); await chrome.developerPrivate.updateExtensionConfiguration({ extensionId: id, errorCollection: true }); const i = await chrome.developerPrivate.getExtensionInfo(id); return [i.version, ...[...i.runtimeErrors, ...i.manifestErrors].map(e => `${e.occurrences ?? 1}x ${e.message.slice(0, 130)} | ${(e.source ?? '').split('/').slice(3).join('/')} | ${(e.contextUrl ?? '').slice(0, 70)}`)]; }, id); await p.close(); return r; };
await errors(); await b.ctx.addCookies([{ name: 'SOCS', value: 'CAI', domain: '.youtube.com', path: '/' }]);
const tour = () => Promise.all(['https://www.youtube.com/', 'https://www.youtube.com/watch?v=0e3GPea1Tyg', 'https://www.nu.nl/', 'https://www.dumpert.nl/', 'https://www.theguardian.com/europe', 'https://www.speedtest.net/', 'https://www.cnn.com/'].map(async u => { const p = await b.ctx.newPage(); await p.goto(u, { timeout: 12000, waitUntil: 'domcontentloaded' }).catch(() => {}); await sleep(4000); await p.close().catch(() => {}); }));
await tour(); console.log('normal', await errors());
if (other) { fs.rmSync(dir, { recursive: true, force: true }); fs.cpSync(other, dir, { recursive: true });
  await tour(); console.log('files replaced', await errors());
  await b.sw.evaluate(() => chrome.runtime.getManifest().version).then(v => console.log('running', v)).catch(e => console.log('worker gone', String(e).slice(0, 80)));
  const s = await b.ctx.newPage(); await s.goto(`chrome-extension://${id}/options.html`).catch(() => {}); await s.evaluate(async () => { for (const gpc of [false, true]) await chrome.runtime.sendMessage({ t: 'set', set: { gpc } }).catch(() => {}); }).catch(() => {}); await sleep(1500); await s.close().catch(() => {});
  await tour(); console.log('setting changed', await errors()); }
await b.stop(); fs.rmSync(dir, { recursive: true, force: true });
