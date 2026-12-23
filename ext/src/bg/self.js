// Newer files in the folder Umbra runs from? Then restart, so everything belongs together again.
import { api } from '../../lib/shared.js';
const stamp = async () => { try { return (await (await fetch(chrome.runtime.getURL('data/groups.json'), { cache: 'no-store' })).json()).stamp; } catch { return ''; } };
let busy = false;
export async function checkSelf() {
  if (FIREFOX || busy) return; busy = true;
  try {
    const a = await stamp(); if (!a || a === KEY) return;
    await new Promise(r => setTimeout(r, 3000)); if (await stamp() !== a) return;
    // Not in the middle of a video or song: the next check comes soon enough.
    if ((await api.tabs.query({ audible: true })).length) return;
    const { restarted = {} } = await api.storage.session.get('restarted'); if (restarted[a]) return;
    await api.storage.session.set({ restarted: { ...restarted, [a]: 1 } });
    chrome.runtime.reload();
  } finally { busy = false; }
}
