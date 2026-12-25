// Speed, volume and a floating window for the video on any site. These functions run in the page itself.
const run = async (tab, func, args = []) => (await chrome.scripting.executeScript({ target: { tabId: tab, allFrames: true }, func, args }).catch(() => [])).map(r => r.result).filter(Boolean);
// Every player, also the ones a site keeps inside a closed box of its own (shadow root).
// May this sound go through an amplifier? Only when it really comes from the site itself. An address can also send you on to another server, and then the browser gives silence.
const mine = () => {
  const known = new Map(), box = globalThis.chrome?.dom?.openOrClosedShadowRoot;
  self.$umbraMedia ??= () => { const out = [], into = r => { out.push(...r.querySelectorAll('video,audio')); for (const e of r.querySelectorAll('*')) if (e instanceof HTMLElement) { let q = null; try { q = e.openOrClosedShadowRoot ?? (box ? box(e) : e.shadowRoot); } catch { } if (q instanceof ShadowRoot) into(q); } }; into(document); return out; };
  self.$umbraOwn ??= async v => {
    const src = v.currentSrc || v.src; if (v.srcObject || src.startsWith('blob:') || src.startsWith('data:')) return true;
    try { if (!v.crossOrigin && new URL(src, location.href).origin !== location.origin) return false; } catch { return false; }
    if (v.crossOrigin) return true;
    if (v.videoWidth && v.readyState > 1) try { const c = new OffscreenCanvas(1, 1).getContext('2d'); c.drawImage(v, 0, 0, 1, 1); c.getImageData(0, 0, 1, 1); return true; } catch { return false; }
    if (!known.has(src)) { const stop = new AbortController(), t = setTimeout(() => stop.abort(), 3000); known.set(src, await fetch(src, { mode: 'same-origin', headers: { range: 'bytes=0-0' }, signal: stop.signal }).then(x => x.ok, () => false)); clearTimeout(t); stop.abort(); }
    return known.get(src);
  };
};
const look = async () => {
  const all = self.$umbraMedia().filter(v => v.readyState > 0 || !v.paused), size = v => (v.paused ? 0 : 1e7) + v.offsetWidth * v.offsetHeight;
  const v = all.sort((a, b) => size(b) - size(a))[0]; if (!v) return null;
  return { size: size(v), rate: v.playbackRate, gain: self.$umbraGain?.get(v)?.gain.value ?? 1, loud: !v.mediaKeys && await self.$umbraOwn(v), pip: v.tagName === 'VIDEO' && document.pictureInPictureEnabled && !v.disablePictureInPicture, inPip: v.getRootNode().pictureInPictureElement === v };
};
export const video = async tab => (await run(tab, mine), await run(tab, look)).sort((a, b) => b.size - a.size)[0] ?? null;
export const speed = async (tab, x) => { await run(tab, mine); return run(tab, x => { for (const v of self.$umbraMedia()) if (v.readyState > 0) { v.preservesPitch = true; v.playbackRate = x; } }, [x]); };
// Above 100% the sound goes through an amplifier. That is only allowed for the site's own video, others would fall silent.
export const volume = async (tab, x) => { await run(tab, mine); return run(tab, async x => {
  const map = self.$umbraGain ??= new WeakMap();
  for (const v of self.$umbraMedia()) {
    if (!v.readyState) continue; let g = map.get(v);
    if (!g) {
      if (x === 1 || v.mediaKeys) continue;
      if (!await self.$umbraOwn(v)) continue;
      // On a page nobody clicked on, the browser keeps an amplifier asleep, and the sound with it.
      const a = self.$umbraAudio ??= new AudioContext(); if (a.state !== 'running') { await Promise.race([a.resume().catch(() => {}), new Promise(r => setTimeout(r, 400))]); if (a.state !== 'running') continue; }
      try { const c = a, s = c.createMediaElementSource(v); g = c.createGain();
        // The limiter stops crackling. It makes everything a bit louder by itself, the last step takes that off again.
        const l = c.createDynamicsCompressor(), o = c.createGain(); l.threshold.value = -3; l.knee.value = 0; l.ratio.value = 12; o.gain.value = 10 ** (-2.75 * .6 / 20);
        g.connect(l).connect(o).connect(c.destination); g.$from = s; map.set(v, g); } catch { continue; }
    }
    self.$umbraAudio.resume(); g.gain.value = x;
    // 100% is the sound of the site itself, with nothing in between. The volume of the player is never touched.
    g.$from.disconnect(); g.$from.connect(x === 1 ? self.$umbraAudio.destination : g);
  }
}, [x]); };
export const float = async tab => { await run(tab, mine); return run(tab, () => {
  if (document.pictureInPictureElement) { document.exitPictureInPicture(); return; }
  const v = self.$umbraMedia().filter(v => v.tagName === 'VIDEO' && v.readyState > 0 && v.offsetWidth > 100).sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight)[0];
  v?.requestPictureInPicture().catch(() => {});
}); };
// Is the page dark already? Then turning it around would make it light.
export const isDark = async tab => (await chrome.scripting.executeScript({ target: { tabId: tab }, func: () => {
  if (document.adoptedStyleSheets === undefined || getComputedStyle(document.documentElement).filter.includes('invert')) return false;
  for (const e of [document.body, document.documentElement]) { const m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?/.exec(e ? getComputedStyle(e).backgroundColor : ''); if (m && m[4] !== '0') return .2126 * m[1] + .7152 * m[2] + .0722 * m[3] < 90; }
  return false;
} }).catch(() => []))[0]?.result ?? false;
export const darkNow = tab => chrome.scripting.insertCSS({ target: { tabId: tab }, files: ['content/dark.css'] }).catch(() => {});
