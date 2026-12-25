// Asks the background something. The browser can stop that part at any moment, also in the middle of a question. Then it starts again by itself and the question is asked once more.
const wait = ms => new Promise(r => setTimeout(r, ms));
export async function ask(m, more = 3) {
  try { const r = await chrome.runtime.sendMessage(m); if (r !== undefined || !more) return r; } catch (e) { if (!more || !chrome.runtime?.id || !/receiving end|(channel|port) (is )?closed/i.test(String(e?.message))) throw e; }
  await wait(80 * (4 - more)); return ask(m, more - 1);
}
