// A fake "I am not a robot" check puts a command on your clipboard and asks you to paste it. That command never gets there.
// The page notices nothing: it thinks the copying worked. The other half, pasteask.js, lets Umbra tell you.
import { danger } from '../../lib/paste.js';
(() => {
  const { apply } = Reflect, P = Promise, done = P.resolve, E = CustomEvent, doc = document, fire = EventTarget.prototype.dispatchEvent, ITER = Symbol.iterator;
  const getType = self.ClipboardItem?.prototype.getType, read = Blob.prototype.text, types = self.ClipboardItem && Object.getOwnPropertyDescriptor(ClipboardItem.prototype, 'types')?.get;
  const stop = text => { if (!danger(text)) return false; apply(fire, doc, [new E(KEY + 'v', { detail: text })]); return true; };
  const wrap = (o, k, f) => { try { if (typeof o?.[k] === 'function') o[k] = new Proxy(o[k], { __proto__: null, apply: f }); } catch { } };
  wrap(self.Clipboard?.prototype, 'writeText', (f, me, a) => { if (!a.length) return apply(f, me, a); const text = a[0] + ''; return stop(text) ? apply(done, P, []) : apply(f, me, [text]); });
  // Goes through the list once, so it cannot say something else the second time.
  wrap(self.Clipboard?.prototype, 'write', async (f, me, a) => {
    if (!a[0]?.[ITER] || !getType || !types) return apply(f, me, a); const o = { __proto__: null }; let n = 0; for (const x of a[0]) o[n++] = x;
    for (let i = 0; i < n; i++) { let text = ''; try { const kinds = apply(types, o[i], []); for (let k = 0; k < kinds.length; k++) if (kinds[k] === 'text/plain') text = await apply(read, await apply(getType, o[i], ['text/plain']), []); } catch { } if (text && stop(text)) return; }
    return apply(f, me, [{ [ITER]: () => { let i = 0; return { next: () => i < n ? { done: false, value: o[i++] } : { done: true, value: undefined } }; } }]);
  });
  // The older way: while something is being copied, the page swaps it.
  wrap(self.DataTransfer?.prototype, 'setData', (f, me, a) => { if (a.length < 2) return apply(f, me, a); const text = a[1] + ''; return stop(text) ? undefined : apply(f, me, [a[0], text]); });
  wrap(self.DataTransferItemList?.prototype, 'add', (f, me, a) => { if (typeof a[0] !== 'string') return apply(f, me, a); return stop(a[0]) ? null : apply(f, me, a); });
})();
