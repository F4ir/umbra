// Sees what a page lets you copy from a (hidden) text box, and tells Umbra when a command was stopped.
import { danger, TRAP } from '../../lib/paste.js';
import { tell } from './tell.js';
(() => {
  const say = text => { tell({ what: 'paste', text: text.slice(0, 20000) }); }; let keys = 0, menu = 0;
  document.addEventListener(KEY + 'v', e => say(String(e.detail)));
  addEventListener('keydown', e => { if (e.isTrusted && (e.ctrlKey || e.metaKey)) keys = Date.now(); }, true);
  addEventListener('contextmenu', e => { if (e.isTrusted) menu = Date.now(); }, true); addEventListener('pointerdown', e => { if (e.button !== 2) menu = 0; }, true);
  const inside = el => { for (let i = 0; i < 20; i++) { let r; try { r = el?.openOrClosedShadowRoot ?? el?.shadowRoot ?? globalThis.chrome?.dom?.openOrClosedShadowRoot?.(el); } catch { } const next = r?.activeElement; if (!next) return el; el = next; } return el; };
  const chosen = e => { const el = inside(e.composedPath()[0]), box = [el, inside(document.activeElement)].find(x => /^(textarea|input)$/.test(x?.localName ?? '')); return box ? String(box.value).slice(box.selectionStart ?? 0, box.selectionEnd ?? undefined) : String(getSelection()); };
  for (const how of ['copy', 'cut']) addEventListener(how, e => {
    const text = chosen(e); if (!danger(text)) return;
    // You copied it yourself. That is your business, unless this page tells you to press Windows + R.
    if ((Date.now() - keys < 1500 || Date.now() - menu < 30000) && !TRAP.test(document.body?.innerText ?? '')) return;
    e.preventDefault(); e.stopImmediatePropagation(); say(text);
  }, true);
})();
