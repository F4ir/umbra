// The folder Umbra runs from. You point at it once and the browser asks if Umbra may save there. After that an update takes one click.
const CHECK = 'umbra-check.txt', STAMP = 'data/groups.json', LIST = 'data/files.json';
// The browser can keep a folder in its own database, and nowhere else.
const store = (mode, fn) => new Promise((ok, no) => {
  const q = indexedDB.open('umbra', 1); q.onupgradeneeded = () => q.result.createObjectStore('keep'); q.onerror = () => no(q.error);
  q.onsuccess = () => { const db = q.result; try { const x = db.transaction('keep', mode), r = fn(x.objectStore('keep')); x.oncomplete = () => { db.close(); ok(r.result); }; x.onabort = x.onerror = () => { db.close(); no(x.error); }; } catch (e) { db.close(); no(e); } };
});
export const kept = () => store('readonly', s => s.get('folder')).catch(() => undefined);
export const keep = dir => store('readwrite', s => dir ? s.put(dir, 'folder') : s.delete('folder')).catch(() => {});

const RW = { mode: 'readwrite' };
export const may = async dir => await dir.queryPermission(RW) === 'granted' || await dir.requestPermission(RW) === 'granted';
const at = async (dir, file, create = false) => { const p = file.split('/'), name = p.pop(); for (const x of p) dir = await dir.getDirectoryHandle(x, { create }); return [dir, name]; };
const bytes = async (dir, file) => { try { const [d, n] = await at(dir, file); return new Uint8Array(await (await (await d.getFileHandle(n)).getFile()).arrayBuffer()); } catch (e) { if (e.name === 'NotFoundError' || e.name === 'TypeMismatchError') return null; throw e; } };
const json = async (dir, file) => { try { return JSON.parse(new TextDecoder().decode(await bytes(dir, file))); } catch { return null; } };
const drop = async (dir, file) => { const [d, n] = await at(dir, file); await d.removeEntry(n); };
const same = (a, b) => !!a && a.length === b.length && a.every((x, i) => x === b[i]);

// Is this really the folder this Umbra runs from, and not a copy? Then a file put in it can be read back from the inside.
export async function own(dir) {
  const m = await json(dir, 'manifest.json'); if (m?.action?.default_popup !== 'popup.html' || !m.commands?.['toggle-site']) return false;
  const text = crypto.randomUUID(), f = await dir.getFileHandle(CHECK, { create: true });
  try { const w = await f.createWritable(); await w.write(text); await w.close(); return await fetch(chrome.runtime.getURL(CHECK), { cache: 'no-store' }).then(r => r.text()) === text; } catch (e) { if (e instanceof TypeError) return false; throw e; } finally { await dir.removeEntry(CHECK).catch(() => {}); }
}
// Pointing at the folder around it is fine too.
export async function inside(dir) {
  if (await own(dir)) return dir; let n = 0;
  for await (const x of dir.values()) { if (x.kind !== 'directory') continue; if (++n > 60) break; if (await own(x).catch(() => false)) return x; }
  return null;
}

// All or nothing. First every new file is written next to the old one, and only when all of them are there they change places. The stamp goes last: Umbra restarts when that one changes.
export async function replace(dir, files) {
  const old = await json(dir, LIST), last = ['manifest.json', STAMP], todo = [];
  const undo = async () => { for (const x of todo) { await x.w?.abort().catch(() => {}); if (!x.was) await drop(dir, x.file).catch(() => {}); else if (x.done) { const [d, n] = await at(dir, x.file), w = await (await d.getFileHandle(n)).createWritable(); await w.write(x.was); await w.close(); } } };
  const close = async x => { const w = x.w; x.w = null; x.done = true; await w.close(); };
  try {
    for (const [file, data] of files) {
      const was = await bytes(dir, file); if (same(was, data)) continue;
      const x = { file, was }; todo.push(x); const [d, n] = await at(dir, file, true); x.w = await (await d.getFileHandle(n, { create: true })).createWritable(); await x.w.write(data);
    }
    const r = await Promise.allSettled(todo.filter(x => !last.includes(x.file)).map(close)), bad = r.find(x => x.reason); if (bad) throw bad.reason;
    for (const f of last) { const x = todo.find(x => x.file === f); if (x) await close(x); }
  } catch (e) { await undo().catch(() => { throw new Error('half'); }); throw e; }
  // Only files that came with the old version. Anything else in the folder is yours.
  if (Array.isArray(old)) for (const f of old) if (typeof f === 'string' && !files.has(f)) await drop(dir, f).catch(() => {});
}
