// Downloads a file. The fetch built into Node can crash the whole build when a server closes the line early, this cannot.
import https from 'node:https'; import http from 'node:http'; import zlib from 'node:zlib';
export const download = (url, { ms = 60000, hops = 5 } = {}) => new Promise((yes, no) => {
  const q = (url.startsWith('https:') ? https : http).get(url, { headers: { 'user-agent': 'umbra-build', 'accept-encoding': 'gzip' } }, r => {
    if ([301, 302, 303, 307, 308].includes(r.statusCode) && r.headers.location && hops) { r.resume(); clearTimeout(stop); const to = new URL(r.headers.location, url); if (url.startsWith('https:') && to.protocol !== 'https:') return no(new Error('unsafe redirect')); return yes(download(to.href, { ms, hops: hops - 1 })); }
    if (r.statusCode !== 200) { r.resume(); clearTimeout(stop); return no(new Error('HTTP ' + r.statusCode)); }
    const parts = []; r.on('data', d => parts.push(d)); r.on('error', no); r.on('aborted', () => no(new Error('cut off')));
    r.on('end', () => { clearTimeout(stop); if (!r.complete) return no(new Error('cut off')); const b = Buffer.concat(parts); try { yes(r.headers['content-encoding'] === 'gzip' ? zlib.gunzipSync(b) : b); } catch (e) { no(e); } });
  });
  const stop = setTimeout(() => q.destroy(new Error('too slow')), ms); q.on('error', e => { clearTimeout(stop); no(e); });
});
