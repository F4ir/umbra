// YouTube: the lists remove ads from the video data. This is the safety net on top, plus sponsors, Shorts and channels.
import { tell } from './tell.js';
(async () => {
  const cfg = await tell({ what: 'yt' });
  if (!cfg?.on) return;
  const $ = (s, r = document) => r.querySelector(s), nl = cfg.nl;
  // How this page was loaded. YouTube can drop the mark from the address later, so the address itself says nothing.
  const loadedOff = /[?&]umbra=off/.test(performance.getEntriesByType('navigation')[0]?.name ?? location.href);
  const videoId = () => new URLSearchParams(location.search).get('v') || /^\/(?:embed|shorts|live)\/([\w-]{11})/.exec(location.pathname)?.[1] || '';
  const top = self === self.top, watching = () => location.pathname === '/watch';

  // The newest rules go where the page script can read them at once, before YouTube starts. Without storage it uses the built-in ones.
  const keep = (r = {}) => { try { for (const k of Object.keys(localStorage)) if (/^u[0-9a-f]{16}$/.test(k) && k !== KEY) localStorage.removeItem(k); const old = JSON.parse(localStorage.getItem(KEY)) ?? {}; localStorage.setItem(KEY, JSON.stringify({ mark: old.mark, r: r.r, t: r.t ?? 0, calm: r.calm ?? 0 })); } catch { } };
  if (!loadedOff) keep(cfg.rules);

  // Channel of the video on screen: { id: "@name" or "/channel/UC..", name }
  const channel = () => {
    if (!watching()) return null;
    const flexy = $('ytd-watch-flexy'); if (flexy && flexy.getAttribute('video-id') && flexy.getAttribute('video-id') !== videoId()) return null;
    const a = $('ytd-watch-metadata ytd-video-owner-renderer ytd-channel-name a[href], #owner ytd-channel-name a[href], .slim-owner-icon-and-title[href]');
    const href = a?.getAttribute('href'); if (!href) return null;
    let id = href; try { id = decodeURIComponent(href); } catch { }
    return { id: id.toLowerCase().replace(/^\/(?=@)/, ''), name: a.textContent.trim() || href };
  };
  chrome.runtime.onMessage.addListener((m, s, reply) => { if (m?.what === 'channel' && top) reply(channel()); });
  const go = off => { const key = 'umbra-' + videoId() + off, last = +sessionStorage.getItem(key) || 0; if (Date.now() - last < 20000) return; sessionStorage.setItem(key, Date.now()); const u = new URL(location.href); if (off) u.searchParams.set('umbra', 'off'); else u.searchParams.delete('umbra'); location.replace(u); };
  let checked = '';
  const checkChannel = () => {
    if (!top || !watching() || checked === videoId()) return;
    if (!cfg.channels.length && !loadedOff) return;
    const ch = channel(); if (!ch) return;
    checked = videoId();
    const ok = cfg.channels.some(c => c.id === ch.id);
    if (ok !== loadedOff) go(ok);
  };

  // Styles
  const look = () => {
    const css = ['ytd-enforcement-message-view-model,yt-playability-error-supported-renderers:has(ytd-enforcement-message-view-model){display:none!important}'];
    if (cfg.shorts) css.push('ytd-reel-shelf-renderer,ytd-rich-shelf-renderer[is-shorts],ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts]),grid-shelf-view-model:has(a[href^="/shorts/"]),ytd-guide-entry-renderer:has(a[title="Shorts"]),ytd-mini-guide-entry-renderer:has(a[href^="/shorts"]),ytd-mini-guide-entry-renderer[aria-label="Shorts"],yt-tab-shape[tab-title="Shorts"],ytm-reel-shelf-renderer,ytm-pivot-bar-item-renderer:has(.pivot-shorts),ytd-video-renderer:has(a[href^="/shorts/"]),ytd-rich-item-renderer:has(a[href^="/shorts/"]),yt-lockup-view-model:has(a[href^="/shorts/"]){display:none!important}');
    if (cfg.comments) css.push('ytd-comments,#comments,ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-comments-section"],ytm-comments-entry-point-header-renderer{display:none!important}');
    if (cfg.focus) css.push('#related,ytd-watch-next-secondary-results-renderer,.ytp-ce-element,.ytp-endscreen-content,.ytp-fullscreen-grid,.ytp-suggested-action,.html5-endscreen{display:none!important}');
    css.push('.umbra-seg{position:absolute;top:0;height:100%;background:#a07bff;opacity:.85;pointer-events:none;z-index:41}.umbra-toast{position:absolute;right:16px;bottom:72px;z-index:2000;display:flex;gap:14px;align-items:center;padding:10px 14px;border-radius:12px;background:rgba(18,15,28,.92);color:#f2eefc;font:500 13px/1.3 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.45)}.umbra-toast button{all:unset;cursor:pointer;color:#b79bff;font-weight:600}.umbra-toast button:focus-visible{outline:2px solid #b79bff;border-radius:4px}');
    return css.join('\n'); };
  const st = document.createElement('style'); st.textContent = look();
  const put = () => (document.head ?? document.documentElement)?.append(st); if (document.documentElement) put(); else new MutationObserver((_, o) => { if (document.documentElement) { o.disconnect(); put(); } }).observe(document, { childList: true });

  // What the page script sees in the player. Trouble goes to the background, which looks for newer rules at once.
  let seen = {}, asked = '', pass = () => {};
  const report = async why => {
    if (asked.includes(videoId() + why)) return; asked += videoId() + why + ' ';
    const r = await tell({ what: 'trouble', why }); if (!r?.again) return;
    const x = await tell({ what: 'yt' }); if (x) keep(x.rules);
    const key = 'umbra-again', last = +sessionStorage.getItem(key) || 0;
    if (Date.now() - last > 60000) { sessionStorage.setItem(key, Date.now()); location.reload(); }
  };
  if (top) {
    document.addEventListener(KEY + 'p', e => { try { seen = JSON.parse(e.detail); } catch { return; } if (loadedOff) return; if (seen.stuck) report('stuck'); if (seen.plays && !asked) { asked = ' '; tell({ what: 'fine' }); } });
    pass = () => document.dispatchEvent(new CustomEvent(KEY + 'c', { detail: JSON.stringify(STORE ? {} : { quality: cfg.quality, next: cfg.noNext, awake: cfg.awake }) }));
    pass(); addEventListener('yt-navigate-finish', () => pass(), true);
  }

  // An ad that still gets through: jump to its end.
  let adSince = 0, wasMuted = null, rate = 1;
  const player = () => $('.html5-video-player');
  const skipAd = () => {
    const p = player(), v = p && $('video', p); if (!v) return;
    if ((seen.ad && seen.id === videoId()) || p.classList.contains('ad-showing') || p.classList.contains('ad-interrupting')) {
      if (!adSince) { adSince = Date.now(); wasMuted = v.muted; rate = v.playbackRate; tell({ what: 'adskip' }); report('ad'); }
      v.muted = true;
      if (Number.isFinite(v.duration) && v.duration > 0 && v.duration < 1200 && v.currentTime < v.duration - 0.3) { try { v.playbackRate = 16; v.currentTime = v.duration - 0.05; } catch { } }
      $('.ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad button, button[class*="skip-ad"], button[class*="ad-skip"]', p)?.click();
    } else if (adSince) { adSince = 0; v.muted = !!wasMuted; v.playbackRate = rate; wasMuted = null; }
  };
  const wall = () => {
    const e = $('ytd-enforcement-message-view-model'); if (!e) return;
    const box = e.closest('tp-yt-paper-dialog, ytd-popup-container > *'); if (box) { box.remove(); $('tp-yt-iron-overlay-backdrop')?.remove(); const v = $('video'); if (v?.paused) v.play().catch(() => {}); }
  };

  // Sponsors: SponsorBlock only gets the first 4 characters of a scrambled video id, so it cannot see what you watch.
  let segs = [], known = [], segFor = '', undone = new Set(), drawn = '', tries = 0, triedFor = ''; const found = (n, off) => { if (top && !loadedOff) tell({ what: 'found', n, off }); };
  // Everything known about the video is fetched at once, so switching a kind on or off counts right away.
  const pickSegs = () => {
    drawn = ''; for (const x of document.querySelectorAll('.umbra-seg')) x.remove(); segs = known.filter(s => cfg.cats.includes(s.c));
    found(segs.length, [...new Set(known.map(s => s.c))].filter(c => !cfg.cats.includes(c)));
  };
  const loadSegs = async () => {
    const id = videoId(); if (!cfg.sponsor || id === segFor) return;
    if (triedFor !== id) tries = 0; triedFor = segFor = id; segs = []; known = []; undone = new Set(); drawn = ''; for (const x of document.querySelectorAll('.umbra-seg')) x.remove(); found(null); if (!id) return;
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id)))].map(b => b.toString(16).padStart(2, '0')).join('');
    const list = await tell({ what: 'segments', prefix: h.slice(0, 4) }).then(x => x ?? null);
    if (segFor !== id) return; if (!Array.isArray(list)) { if (tries++ < 3) setTimeout(() => { if (segFor === id) { segFor = '?'; loadSegs(); } }, 4000 * tries); return; }
    tries = 0; known = (list.find(x => x.videoID === id)?.segments ?? []).map(s => ({ a: s.segment[0], b: s.segment[1], c: s.category, len: s.videoDuration })).filter(s => s.b - s.a > 1); pickSegs();
  };
  const draw = v => {
    if (!segs.length || !Number.isFinite(v.duration) || drawn === segFor) return;
    const bar = $('.ytp-progress-bar', player()) ; if (!bar) return; drawn = segFor;
    for (const s of segs) { const d = document.createElement('div'); d.className = 'umbra-seg'; d.style.left = s.a / v.duration * 100 + '%'; d.style.width = (Math.min(s.b, v.duration) - s.a) / v.duration * 100 + '%'; bar.append(d); }
  };
  const toast = (s, v) => {
    const p = player(); if (!p) return; $('.umbra-toast', p)?.remove();
    const t = document.createElement('div'); t.className = 'umbra-toast'; const x = document.createElement('span'); x.textContent = (nl ? { sponsor: 'Sponsor', selfpromo: 'Eigen reclame', interaction: 'Oproep om te abonneren', intro: 'Intro', preview: 'Vooruitblik', outro: 'Aftiteling', filler: 'Opvulling', music_offtopic: 'Stuk zonder muziek' } : { sponsor: 'Sponsor', selfpromo: 'Self promotion', interaction: 'Reminder to subscribe', intro: 'Intro', preview: 'Preview', outro: 'Credits', filler: 'Filler', music_offtopic: 'Part without music' })[s.c] + (nl ? ' overgeslagen' : ' skipped');
    const b = document.createElement('button'); b.textContent = nl ? 'Toch bekijken' : 'Watch anyway'; b.onclick = e => { e.stopPropagation(); undone.add(s); v.currentTime = s.a; t.remove(); };
    t.append(x, b); p.append(t); setTimeout(() => t.remove(), 5000);
  };
  const skipSponsor = () => {
    if (!segs.length || adSince) return; const v = $('video', player() ?? document); if (!v) return; draw(v);
    for (const s of segs) if (!undone.has(s) && v.currentTime >= s.a && v.currentTime < s.b - 0.6) {
      if (s.len && Math.abs(s.len - v.duration) > 3) return;
      const from = v.currentTime; v.currentTime = s.b; tell({ what: 'sponsor', sec: s.b - from }); toast(s, v); break;
    }
  };

  const nav = () => {
    if (cfg.shorts && top && location.pathname.startsWith('/shorts/')) { location.replace('/watch?v=' + videoId()); return; }
    if (top && loadedOff && !watching()) { go(false); return; }
    loadSegs();
  };
  const tick = () => { if (!chrome.runtime?.id) { clearInterval(timer); return; } if (!loadedOff) { if (cfg.skip) { skipAd(); wall(); } skipSponsor(); } checkChannel(); if (videoId() !== segFor) loadSegs(); };
  addEventListener('yt-navigate-finish', nav, true); nav();
  // You change a setting while YouTube is open: it counts at once, without loading the page again.
  chrome.storage.onChanged.addListener(async (c, area) => {
    if (area !== 'local' || !c.cfg) return; const x = await tell({ what: 'yt' }); if (!x) return; const { on, rules, nl: _, ...rest } = x, had = cfg.sponsor, cats = cfg.cats.join(); Object.assign(cfg, rest);
    const css = look(); if (st.textContent !== css) { st.textContent = css; dispatchEvent(new Event('resize')); } pass(); checked = '';
    if (had !== cfg.sponsor) { segFor = '?'; known = []; if (cfg.sponsor) loadSegs(); else { segs = []; drawn = ''; for (const e of document.querySelectorAll('.umbra-seg')) e.remove(); found(null); } } else if (cats !== cfg.cats.join() && known.length) pickSegs();
  });
  const timer = setInterval(tick, 250);
})();
