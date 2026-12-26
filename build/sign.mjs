// Signs the zip for a release, so Umbra can see that an update really comes from the maker. The key is not in this folder. Without a key there is no Umbra.sig, and updating works by hand.
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';
export const KEYFILE = process.env.UMBRA_KEY ?? path.join(import.meta.dirname, '../../umbra-sleutel/update.pem');
export function note(zip, v, key) { const sha256 = crypto.createHash('sha256').update(zip).digest('hex'); return JSON.stringify({ v, sha256, sig: crypto.sign('sha256', Buffer.from(`umbra\n${v}\n${sha256}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64') }); }
export function sign(file, v) {
  const to = file.replace(/\.zip$/, '.sig'); fs.rmSync(to, { force: true }); if (!fs.existsSync(KEYFILE)) return '';
  const key = crypto.createPrivateKey(fs.readFileSync(KEYFILE)), mine = crypto.createPublicKey(key).export({ type: 'spki', format: 'der' }).toString('base64');
  if (!fs.readFileSync(path.join(import.meta.dirname, '../ext/lib/key.js'), 'utf8').includes(mine)) throw new Error('this key does not belong to ext/lib/key.js');
  fs.writeFileSync(to, note(fs.readFileSync(file), v, key)); return to;
}
