import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
export const { chromium } = createRequire(process.env.NODE_PATH + '/')('playwright');
export const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
export async function start(ext, o = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'umbra-')), exts = [].concat(ext ?? []).map(e => path.resolve(e));
  const ctx = await chromium.launchPersistentContext(dir, { channel: 'chromium', headless: true, viewport: { width: 1280, height: 850 }, userAgent: UA, locale: 'nl-NL', timezoneId: 'Europe/Amsterdam', args: [...(exts.length ? [`--disable-extensions-except=${exts}`, `--load-extension=${exts}`] : []), '--disable-blink-features=AutomationControlled', ...(o.args ?? [])], ...o.ctx });
  let sw, id; const errors = [];
  if (exts.length && /umbra/.test(path.basename(exts[0]))) { sw = ctx.serviceWorkers()[0] ?? await ctx.waitForEvent('serviceworker', { timeout: 15000 }); id = new URL(sw.url()).host; sw.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); }
  return { ctx, sw, id, errors, stop: async () => { await ctx.close(); fs.rmSync(dir, { recursive: true, force: true }); } };
}
export const sleep = ms => new Promise(r => setTimeout(r, ms));
// Waits until all rules and scripts are in place.
export async function ready(b) {
  for (let i = 0; i < 100; i++) { const r = await b.sw.evaluate(async () => ({ s: (await chrome.scripting.getRegisteredContentScripts()).length, d: (await chrome.declarativeNetRequest.getDynamicRules()).length, c: (await chrome.storage.local.get('cosmeticStamp')).cosmeticStamp })).catch(() => ({})); if (r.s > 3 && r.d > 3 && r.c) return r; await sleep(100); }
  throw new Error('not ready');
}
// YouTube reloads once after its cookies are refused. Do that first, so it does not get in the way of a test.
export async function greet(b) { const p = await b.ctx.newPage(); await p.goto('https://www.youtube.com/watch?v=0e3GPea1Tyg').catch(() => {}); for (let i = 0; i < 60; i++) { await sleep(250); if ((await b.ctx.cookies('https://www.youtube.com')).some(c => c.name === 'SOCS' && c.value !== 'CAA')) break; } await sleep(1500); await p.close(); }
