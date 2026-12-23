// Runs in the page itself, before YouTube does. RULES are the ones this version was built with, newer ones come from KEY in localStorage.
// `all` holds every page script that exists: name -> [function, only in the isolated world, needs a trusted list].
export function core(all, RULES, KEY, isolated) {
  let st = {}; try { st = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { }
  const rules = st.r && st.t > RULES.t ? st.r : RULES.r, host = location.hostname, hit = h => host === h || host.endsWith('.' + h);
  const calm = st.calm > Date.now(); // the rules themselves were the problem: only the safety net for now
  if (!calm) {
    const stop = new Set(rules.filter(r => !r[3].length && r[4].some(hit)).map(r => r[0] + JSON.stringify(r[2])));
    for (const [name, trusted, args, on, off] of rules) {
      const f = all[name + '.js'] ?? all[name];
      if (!f || !!f[1] !== isolated || (f[2] && !trusted) || !on.some(hit) || off.some(hit) || stop.has(name + JSON.stringify(args))) continue;
      try { f[0](...args); } catch { }
    }
  }
  if (isolated || self !== self.top || host !== 'www.youtube.com') return;

  // The rest looks at the player, only through functions that have been there for years.
  const text = JSON.stringify(rules), marks = [];
  for (const m of [st.mark, ...(text.match(/userAgent\*=\\+"\w+\\+"\]\+=\{\\+"params/g) ?? []).map(x => /"(\w+)/.exec(x)[1]).sort((a, b) => (b === 'eafg') - (a === 'eafg')), ...(/userAgent=\/([\w|]+)\//.exec(text)?.[1].split('|') ?? [])]) if (m && !marks.includes(m)) marks.push(m);
  const strip = new RegExp(`; (${[...marks, 'channel', 'oaeb', 'eafg', 'yaf4'].join('|')})(?=\\))`, 'g');
  const agent = mark => { const c = window.ytcfg?.data_?.INNERTUBE_CONTEXT?.client; if (!c?.userAgent) return false; c.userAgent = c.userAgent.replace(strip, ''); if (mark) c.userAgent = c.userAgent.replace(/(Mozilla\/5\.0 \([^)]+)/, '$1; ' + mark); return true; };
  let cfg = null, id = '', since = 0, hung = 0, tries = 0, wait = 400, quality = '', told = '', mark = '', started = '', pressed = 0;
  const say = o => { const d = JSON.stringify({ id, ...o }); if (d !== told) { told = d; document.dispatchEvent(new CustomEvent(KEY + 'p', { detail: d })); } };
  document.addEventListener(KEY + 'c', e => { try { cfg = JSON.parse(e.detail); quality = ''; } catch { } });
  const look = () => {
    if (location.pathname !== '/watch') return;
    const p = document.getElementById('movie_player'), now = new URLSearchParams(location.search).get('v'); if (!p?.getPlayerStateObject || !now) return;
    if (now !== id) { id = now; since = 0; hung = 0; tries = 0; wait = 400; quality = ''; mark = ''; }
    const s = p.getPlayerStateObject(), v = p.querySelector('video'), r = p.getPlayerResponse?.(), d = r?.videoDetails; if (!v || d?.videoId !== id) return;
    const ad = p.getAdState?.() === 1 || p.classList.contains('ad-showing') || p.classList.contains('ad-interrupting');
    const plays = !ad && v.readyState > 2 && v.currentTime > 0;
    if (plays) started = id;
    if (cfg?.quality && plays) {
      const have = p.getAvailableQualityLevels?.().filter(q => q !== 'auto') ?? [], order = ['highres', 'hd2160', 'hd1440', 'hd1080', 'hd720', 'large', 'medium', 'small', 'tiny'], q = have.find(q => order.indexOf(q) >= order.indexOf(cfg.quality)) ?? have.at(-1);
      if (q && quality !== id + q) { quality = id + q; p.setPlaybackQualityRange?.(q, q); }
    }
    // The switch in the player itself, and the cancel button for when that one is gone.
    // YouTube remembers the switch, so put it back when the option is turned off again.
    const b = p.querySelector(`.ytp-autonav-toggle-button[aria-checked=${!!cfg?.next}]`), was = localStorage.getItem('yt-next-was') === '1';
    if (cfg && b && (cfg.next || was) && performance.now() - pressed > 1500) { pressed = performance.now(); b.click(); cfg.next ? localStorage.setItem('yt-next-was', '1') : localStorage.removeItem('yt-next-was'); }
    if (cfg?.next) { if (v.ended) p.querySelector('.ytp-autonav-endscreen-upnext-cancel-button')?.click(); }
    if (cfg?.awake && !v.paused && typeof window._lact === 'number') window._lact = Date.now();
    // When YouTube makes ad blockers wait (an empty first answer), ask for the video again the way a preview does.
    const okay = r.playabilityStatus?.status === 'OK' && !d.isLive, broken = okay && p.querySelector('.ytp-error')?.offsetHeight > 0;
    // Only at the start: later on it is just a slow connection.
    const stuck = !ad && started !== id && okay && v.readyState < 2 && !v.buffered.length && (s?.isBuffering || broken);
    // An ad that never loads holds up the video just the same.
    if (ad && v.readyState < 1) { hung ||= performance.now(); if (performance.now() - hung > 3500) { say({ ad, stuck: true }); return; } } else hung = 0;
    if (!stuck) { since = 0; if (plays && mark && st.mark !== mark) { st.mark = mark; try { localStorage.setItem(KEY, JSON.stringify({ ...JSON.parse(localStorage.getItem(KEY)), mark })); } catch { } } say({ ad, plays }); return; }
    since ||= performance.now(); const time = performance.now() - since;
    if (!calm && tries < Math.min(marks.length, 3) && time > wait) {
      mark = marks[tries++]; since = 0; wait = 2000; if (!agent(mark)) return;
      p.loadVideoById(id, r.playerConfig?.playbackStartConfig?.startSeconds || parseInt(new URLSearchParams(location.search).get('t'), 10) || 0);
    } else if (time > (calm ? 25000 : 2500)) say({ stuck: true });
  };
  setInterval(look, 100);
}
