// Right-click, select and copy on sites that forbid it. Only runs where you turned it on.
const stop = e => e.stopImmediatePropagation(), field = e => e.target?.closest?.('input,textarea,[contenteditable]');
for (const n of ['contextmenu', 'copy', 'cut', 'selectstart']) addEventListener(n, stop, true);
addEventListener('paste', e => { if (e.target?.closest?.('input,textarea')) stop(e); }, true);
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !field(e) && /^[ac]$/i.test(e.key)) stop(e); }, true);
