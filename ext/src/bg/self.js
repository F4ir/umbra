// Newer files in the folder Umbra runs from? Then restart, so everything belongs together again.
import { api } from '../../lib/shared.js';
const stamp = async () => { try { return (await (await fetch(chrome.runtime.getURL('data/groups.json'), { cache: 'no-store' })).json()).stamp; } catch { return ''; } };
let busy = false;
// A page that starts loading at the very moment of a restart can hang for good: the browser never asks the site for it. So first a quiet moment, at most five seconds.
const loading = async () => (await api.tabs.query({ status: 'loading' })).filter(x => /^https?:/.test(x.pendingUrl || x.url || ''));
export async function restart() { for (let i = 0; i < 20 && (await loading()).length; i++) await new Promise(r => setTimeout(r, 250)); chrome.runtime.reload(); }
// And did one hang all the same, then load it again.
export async function loosen() {
  if (FIREFOX) return; const waits = async () => (await loading()).filter(x => x.pendingUrl && x.pendingUrl !== x.url), before = await waits(); if (!before.length) return;
  const moved = new Set(), on = d => { if (!d.frameId) moved.add(d.tabId); }; api.webNavigation.onCommitted.addListener(on); await new Promise(r => setTimeout(r, 3000)); api.webNavigation.onCommitted.removeListener(on);
  const now = await waits(); for (const x of before) if (!moved.has(x.id) && now.some(y => y.id === x.id && y.pendingUrl === x.pendingUrl)) await api.tabs.update(x.id, { url: x.pendingUrl }).catch(() => {});
}
export async function checkSelf() {
  if (FIREFOX || busy) return; busy = true;
  try {
    const a = await stamp(); if (!a || a === KEY) return;
    await new Promise(r => setTimeout(r, 3000)); if (await stamp() !== a) return;
    // Not in the middle of a video or song: the next check comes soon enough.
    if ((await api.tabs.query({ audible: true })).length) return;
    const { restarted = {} } = await api.storage.session.get('restarted'); if (restarted[a]) return;
    await api.storage.session.set({ restarted: { ...restarted, [a]: 1 } });
    await restart();
  } finally { busy = false; }
}
