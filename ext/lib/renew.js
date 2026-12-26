// Fetches a new version of Umbra and checks it. Only what the maker signed gets through: someone who gets into the page on GitHub still cannot send you anything.
import { FILES } from './links.js';
import { PUBLIC } from './key.js';
const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
const MAX = 80e6, fail = why => { throw new Error(why); };
const get = (url, s) => fetch(url, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(s * 1000) }).then(r => r.ok ? r : fail('net'), () => fail('net'));

async function load(url, tell) {
  const r = await get(url, 300), all = +r.headers.get('content-length') || 0, parts = [], from = r.body.getReader(); let n = 0;
  try { for (;;) { const { done, value } = await from.read(); if (done) break; parts.push(value); n += value.length; if (n > MAX) fail('sign'); if (all) tell(Math.min(99, Math.floor(n / all * 100))); } } catch (e) { fail(e.message === 'sign' ? 'sign' : 'net'); }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}
export async function signed(zip, note, v) {
  try {
    const x = JSON.parse(note); if (x.v !== v || x.sha256 !== hex(await crypto.subtle.digest('SHA-256', zip))) return false;
    const key = await crypto.subtle.importKey('spki', raw(PUBLIC), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, raw(x.sig), new TextEncoder().encode(`umbra\n${x.v}\n${x.sha256}`));
  } catch { return false; }
}
// Just enough zip for the zip that the build makes.
export async function unzip(zip) {
  const d = new DataView(zip.buffer, zip.byteOffset, zip.length), files = new Map(); let e = zip.length - 22, sum = 0; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) fail('zip');
  let p = d.getUint32(e + 16, true);
  for (let i = d.getUint16(e + 10, true); i > 0; i--) {
    if (d.getUint32(p, true) !== 0x02014b50) fail('zip');
    const how = d.getUint16(p + 10, true), small = d.getUint32(p + 20, true), big = d.getUint32(p + 24, true), len = d.getUint16(p + 28, true), at = d.getUint32(p + 42, true), name = new TextDecoder().decode(zip.subarray(p + 46, p + 46 + len));
    p += 46 + len + d.getUint16(p + 30, true) + d.getUint16(p + 32, true); if (name.endsWith('/')) continue;
    if (!/^Umbra(\/[\w@-][\w@.-]*)+$/.test(name) || (sum += big) > MAX * 3 || ![0, 8].includes(how)) fail('zip');
    const s = at + 30 + d.getUint16(at + 26, true) + d.getUint16(at + 28, true), part = zip.slice(s, s + small);
    const out = how ? new Uint8Array(await new Response(new Blob([part]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : part;
    if (out.length !== big) fail('zip'); files.set(name.slice(6), out);
  }
  return files;
}
export async function fetchNew(v, tell) {
  const note = await (await get(FILES(v) + 'Umbra.sig', 30)).text(), zip = await load(FILES(v) + 'Umbra.zip', tell);
  if (!await signed(zip, note, v)) fail('sign');
  const files = await unzip(zip).catch(() => fail('sign'));
  let m; try { m = JSON.parse(new TextDecoder().decode(files.get('manifest.json'))); } catch { fail('sign'); }
  if (m.version !== v || !['bg.js', 'options.html', 'options.js', 'popup.html', 'data/groups.json', 'data/files.json'].every(f => files.has(f))) fail('sign');
  return files;
}
