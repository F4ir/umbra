// Search engines and social sites send clicks through their own address first. This opens the real address.
import { target } from '../../lib/clean.js';
const fix = e => {
  const a = e.target?.closest?.('a[href]'); if (!a) return;
  const to = target(a.href, location.href); if (to) a.href = to;
  if (/(^|\.)google\./.test(location.hostname) && !a.href.includes(location.hostname)) { a.removeAttribute('ping'); a.removeAttribute('onmousedown'); a.removeAttribute('data-jsarwt'); }
};
for (const n of ['pointerdown', 'mousedown', 'click', 'auxclick', 'contextmenu', 'focusin']) addEventListener(n, fix, true);
