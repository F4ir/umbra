// Speed, volume and a floating window for the video on any site. These functions run in the page itself.
const run = async (tab, func, args = []) => (await chrome.scripting.executeScript({ target: { tabId: tab, allFrames: true }, func, args }).catch(() => [])).map(r => r.result).filter(Boolean);
const look = () => {
  const all = [...document.querySelectorAll('video,audio')].filter(v => v.readyState > 0 || !v.paused), size = v => (v.paused ? 0 : 1e7) + v.offsetWidth * v.offsetHeight;
  const v = all.sort((a, b) => size(b) - size(a))[0]; if (!v) return null;
  let own = false; try { const u = new URL(v.currentSrc || v.src, location.href); own = u.protocol === 'blob:' || u.origin === location.origin || !!v.crossOrigin; } catch { own = !!v.srcObject; }
  return { size: size(v), rate: v.playbackRate, gain: self.$umbraGain?.get(v)?.gain.value ?? 1, loud: own && !v.mediaKeys, pip: v.tagName === 'VIDEO' && document.pictureInPictureEnabled && !v.disablePictureInPicture, inPip: document.pictureInPictureElement === v };
};
export const video = async tab => (await run(tab, look)).sort((a, b) => b.size - a.size)[0] ?? null;
export const speed = (tab, x) => run(tab, x => { for (const v of document.querySelectorAll('video,audio')) if (v.readyState > 0) { v.preservesPitch = true; v.playbackRate = x; } }, [x]);
// Above 100% the sound goes through an amplifier. That is only allowed for the site's own video, others would fall silent.
export const volume = (tab, x) => run(tab, x => {
  const map = self.$umbraGain ??= new WeakMap();
  for (const v of document.querySelectorAll('video,audio')) {
    if (!v.readyState) continue; let g = map.get(v);
    if (!g) {
      if (x === 1 || v.mediaKeys) continue;
      let own = false; try { const u = new URL(v.currentSrc || v.src, location.href); own = u.protocol === 'blob:' || u.origin === location.origin || !!v.crossOrigin; } catch { } if (!own) continue;
      try { const c = self.$umbraAudio ??= new AudioContext(), s = c.createMediaElementSource(v); g = c.createGain();
        // The limiter stops crackling. It makes everything a bit louder by itself, the last step takes that off again.
        const l = c.createDynamicsCompressor(), o = c.createGain(); l.threshold.value = -3; l.knee.value = 0; l.ratio.value = 12; o.gain.value = 10 ** (-2.75 * .6 / 20);
        g.connect(l).connect(o).connect(c.destination); g.$from = s; map.set(v, g); } catch { continue; }
    }
    self.$umbraAudio.resume(); g.gain.value = x;
    // 100% is the sound of the site itself, with nothing in between. The volume of the player is never touched.
    g.$from.disconnect(); g.$from.connect(x === 1 ? self.$umbraAudio.destination : g);
  }
}, [x]);
export const float = tab => run(tab, () => {
  if (document.pictureInPictureElement) { document.exitPictureInPicture(); return; }
  const v = [...document.querySelectorAll('video')].filter(v => v.readyState > 0 && v.offsetWidth > 100).sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight)[0];
  v?.requestPictureInPicture().catch(() => {});
});
// Is the page dark already? Then turning it around would make it light.
export const isDark = async tab => (await chrome.scripting.executeScript({ target: { tabId: tab }, func: () => {
  if (document.adoptedStyleSheets === undefined || getComputedStyle(document.documentElement).filter.includes('invert')) return false;
  for (const e of [document.body, document.documentElement]) { const m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?/.exec(e ? getComputedStyle(e).backgroundColor : ''); if (m && m[4] !== '0') return .2126 * m[1] + .7152 * m[2] + .0722 * m[3] < 90; }
  return false;
} }).catch(() => []))[0]?.result ?? false;
export const darkNow = tab => chrome.scripting.insertCSS({ target: { tabId: tab }, files: ['content/dark.css'] }).catch(() => {});
