// Asks Umbra something. After an update a page that was still open keeps its old scripts, and those get no answer any more: null.
import { ask } from '../../lib/ask.js';
/** Reads what Umbra saved. Nothing when Umbra renewed itself just at this moment. */
export const read = async keys => { try { return await chrome.storage.local.get(keys); } catch { return null; } };
export const tell = async m => { try { return await ask(m) ?? null; } catch { return null; } };
