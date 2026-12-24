// The other half: passes the question on to Umbra and brings the answer back.
import { tell } from './tell.js';
(() => {
  let name = '';
  addEventListener('umbra:hi', e => { name = String(e.detail); addEventListener(name + 'q', q => { const id = String(q.detail), back = go => dispatchEvent(new CustomEvent(name + 'a', { detail: id + ' ' + (go ? 1 : 0) })); tell({ what: 'place' }).then(r => back(r?.go === true), () => back(false)); }); dispatchEvent(new CustomEvent(name + 'ok')); }, { once: true });
  dispatchEvent(new CustomEvent('umbra:here'));
})();
