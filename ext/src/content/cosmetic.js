// Hides what is left of ads, banners and pop-ups on a page.
import { read, tell } from './tell.js';
import { all, attr, classes, form, kind, sheets, tag, top as root, within } from './dom.js';
import { bucketOf, chain, entities, hostOf, inList, isOn, withDefaults } from '../../lib/shared.js';
(async () => {
  const host = location.hostname.replace(/\.$/, '') || hostOf(self.origin); if (!host || !document) return;
  let top = host; try { const a = location.ancestorOrigins; if (a?.length) top = hostOf(a[a.length - 1]) || host; else if (self !== self.top) top = hostOf(document.referrer) || host; } catch { }
  const names = [...chain(host), ...entities(host), '*'], nums = [...new Set(names.map(bucketOf))];
  const got = await read(['cfg', 'rx', 'urx', ...nums.map(n => 'h' + n), ...nums.map(n => 'u' + n)]); if (!got) return;
  const c = withDefaults(got.cfg);
  if (!isOn(c) || inList(top, [...c.off, ...c.soft]) || inList(host, [...c.off, ...c.soft])) return;
  if (/(^|\.)youtube(-nocookie)?\.com$/.test(host) && (!c.yt.on || (c.channels.length && /[?&]umbra=off/.test(location.search)))) return;

  const order = ORDER, on = g => typeof g === 'string' ? g === 'c' || c.lists.some(l => l.on && 'l' + l.url === g) : !order[g] ? false : order[g][0] === 'cookies' ? c.cookies : c.groups[order[g][0]] ?? order[g][1];
  const hide = new Set(), except = new Set();
  const take = sels => { if (Array.isArray(sels)) for (const s of sels) if (s[0] === '!') except.add(s.slice(1)); else hide.add(s); };
  const num = g => /^\d+$/.test(g) ? +g : g;
  for (const n of nums) for (const b of [got['h' + n], got['u' + n]]) if (b) for (const h of names) if (Object.hasOwn(b, h)) for (const g in b[h]) if (on(num(g))) take(b[h][g]);
  const here = host + location.pathname;
  for (const x of [got.rx, got.urx].flatMap(x => Array.isArray(x) ? x : [])) {
    const [g, re, sels] = x ?? []; if (typeof re !== 'string' || !on(num(g))) continue;
    let ok = false; try { ok = re.startsWith('/') ? new RegExp(re.slice(1, -1)).test(host) : here.startsWith(re) || here.includes('.' + re); } catch { }
    if (ok) take(sels);
  }
  for (const s of except) hide.delete(s);

  const css = [], proc = [];
  for (const s of hide) if (s[0] === '{') try { proc.push(JSON.parse(s)); } catch { } else css.push(s + '{display:none!important}');
  if (css.length) {
    const text = css.join('\n');
    try { const sheet = new CSSStyleSheet(); sheet.replaceSync(text); sheets(document).push(sheet); } catch { }
    tell({ what: 'insertCSS', css: text });
  }
  if (proc.length) {
    await tell({ what: 'procedural' });
    if (self.ProceduralFiltererAPI) {
      const api = new self.ProceduralFiltererAPI();
      const easy = proc.filter(p => p.cssable), hard = proc.filter(p => !p.cssable);
      if (easy.length) api.addDeclaratives(easy);
      if (hard.length) api.addProcedurals(hard);
    }
  }

  // General rules: tell the background which names the page uses, it adds what belongs to ads.
  const seen = new Set(); let fresh = [], first = true, busy = false, timer, stop = false;
  // An empty box far outside the screen is no ad but bait: a site puts it there to see whether somebody hides it. Leave it alone.
  const bait = el => {
    if (!el.style?.length || el.childElementCount || el.textContent.trim().length > 3) return false;
    const s = el.style, far = v => parseFloat(v) <= -90, tiny = v => /^[0-2](\.\d+)?px$/.test(v);
    return /absolute|fixed/.test(s.position) && (far(s.left) || far(s.top) || far(s.right) || far(s.bottom) || (tiny(s.width) && tiny(s.height)));
  };
  // The same with an empty line of one or two pixels. Whether it is one shows only when the page has its looks, so those wait. As soon as something is put in, it counts like the rest.
  const wait = new Set(), left = new WeakSet(), empty = el => !el.childElementCount && !el.textContent.trim();
  const settle = () => { for (const el of wait) { const h = el.isConnected ? el.offsetHeight : 9; if (!h && document.readyState === 'loading') continue; wait.delete(el); if (h !== 1 && h !== 2) note(el); } };
  const look = el => {
    if (form(el)) { note(el); return; }
    if (bait(el)) return;
    if (/^(div|span|p)$/.test(el.localName) && !left.has(el) && /ad|banner|sponsor|pub/i.test(el.className + el.id) && empty(el)) { left.add(el); wait.add(el); plan(); return; }
    if (left.has(el) && empty(el)) return;
    note(el);
  };
  const note = el => {
    // A page that keeps making up new names must not fill the memory.
    if (seen.size > 200000) seen.clear();
    const id = attr(el, 'id'); if (id) { const k = '#' + id; if (!seen.has(k)) { seen.add(k); fresh.push(k); } }
    for (const n of classes(el)) { const k = '.' + n; if (!seen.has(k)) { seen.add(k); fresh.push(k); } }
  };
  const scan = el => { if (kind(el) !== 1) return; look(el); for (const x of within(el, '[id],[class]')) look(x); };
  const send = async () => {
    timer = undefined; if (stop || busy) return; settle(); if (!fresh.length && !first) return;
    busy = true; const keys = fresh; fresh = [];
    const r = await tell({ what: 'generic', host, first, keys, except: [...except] });
    first = false; busy = false;
    if (r?.stop || !chrome.runtime?.id) { stop = true; mo.disconnect(); return; }
    if (fresh.length) plan();
  };
  const plan = (ms = 60) => { timer ??= setTimeout(send, ms); };
  // A dialog that was hidden still keeps everything behind it from being clicked. Then it has to close as well. A site that keeps opening it wins after a few times.
  let closed = 0; const free = () => { for (const d of all(document, 'dialog[open]')) if (closed < 20 && d.matches(':modal') && getComputedStyle(d).display === 'none') { closed++; d.close(); } };
  addEventListener('pointerdown', free, true);
  const mo = new MutationObserver(ms => {
    for (const m of ms) if (m.attributeName === 'open') { if (tag(m.target) === 'dialog') setTimeout(free, 400); } else if (m.type === 'attributes') { left.delete(m.target); look(m.target); } else { for (const n of m.addedNodes) scan(n); if (left.has(m.target)) look(m.target); }
    if (fresh.length) plan();
  });
  mo.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'id', 'open'] });
  if (root(document)) scan(root(document));
  document.addEventListener('DOMContentLoaded', () => plan());
  send();
})();
