// Puts a finished build in the folder the browser uses. The stamp goes last: Umbra restarts itself when that one changes.
import fs from 'node:fs'; import path from 'node:path';
const STAMP = path.join('data', 'groups.json');
const files = (d, r = '') => fs.readdirSync(path.join(d, r), { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(d, path.join(r, e.name)) : [path.join(r, e.name)]);
export function place(from, to) {
  const now = files(from), old = fs.existsSync(to) ? files(to) : [];
  for (const f of [...now.filter(f => f !== STAMP && f !== 'manifest.json'), 'manifest.json', STAMP]) {
    const a = path.join(from, f), b = path.join(to, f); if (old.includes(f) && fs.readFileSync(a).equals(fs.readFileSync(b))) continue;
    fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b);
  }
  const keep = new Set(now); for (const f of old) if (!keep.has(f)) fs.rmSync(path.join(to, f), { force: true });
  return to;
}
