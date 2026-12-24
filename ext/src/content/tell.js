// Asks Umbra something. After an update a page that was still open keeps its old scripts, and those get no answer any more: null.
export const tell = async m => { try { return await chrome.runtime.sendMessage(m); } catch { return null; } };
