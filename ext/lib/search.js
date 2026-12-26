// Search engines: which results are there, and of which site is each one?
import { cleanHost, site } from './shared.js';
import { target } from './clean.js';
import { HOSTING } from './fake.js';
const TLD = 'com nl be de at ch fr es it pt pl se no dk fi ie ca com.au com.tr com.br com.mx co.uk co.in co.za co.nz co.jp'.split(' ');
export const SEARCH = [...TLD.map(x => `*://www.google.${x}/search*`), '*://*.bing.com/search*', '*://duckduckgo.com/*', '*://html.duckduckgo.com/*'];
export const engine = host => /^www\.google\.[a-z.]{2,6}$/.test(host) ? 'google' : /(^|\.)bing\.com$/.test(host) ? 'bing' : /(^|\.)duckduckgo\.com$/.test(host) ? 'duck' : '';
export const LINKS = { google: '#search a:has(h3),#botstuff a:has(h3)', bing: '#b_results>.b_algo h2 a', duck: 'article h2 a,.result h2 a' };
// Around all results. A block of one result never reaches this far.
export const EDGE = 'body,main,ol,ul,#rso,#search,#botstuff,#center_col,#b_results,#links,.results';
// Never part of a result: ads, questions of other people, other searches and the buttons for the next page.
export const OTHER = '#bres,#tads,#tadsb,[data-q],[data-initq],[role=navigation],form';
// Of these Google often shows the name and no address: "Reddit · r/nederlands".
const NAMED = { reddit: 'reddit.com', youtube: 'youtube.com', facebook: 'facebook.com', instagram: 'instagram.com', tiktok: 'tiktok.com', pinterest: 'pinterest.com', quora: 'quora.com', x: 'x.com', linkedin: 'linkedin.com', threads: 'threads.com', twitch: 'twitch.tv', vimeo: 'vimeo.com', dailymotion: 'dailymotion.com', 'stack overflow': 'stackoverflow.com' };
// Google hides the real address behind one of its own. What stands above a result still says which site it is.
export function hostOfLink(href, base, shown, name) {
  let u; try { u = new URL(target(href, base) ?? href, base); } catch { return ''; }
  if (/^https?:$/.test(u.protocol) && !engine(u.hostname) && u.hostname !== new URL(base).hostname) return cleanHost(u.hostname);
  const m = /^\s*(?:https?:\/\/)?((?:[\p{L}\d-]+\.)+\p{L}{2,})(?=$|[\s/:›])/u.exec(shown ?? ''); if (m) return cleanHost(m[1]);
  const k = /^\s*([\p{L} ]{1,20}?)\s+·/u.exec(name ?? '')?.[1].toLowerCase() ?? ''; return Object.hasOwn(NAMED, k) ? NAMED[k] : '';
}
// Hiding nl.voorbeeld.com hides voorbeeld.com. Where everybody can make a site, only that one site goes.
export const whole = host => HOSTING.some(h => host.endsWith('.' + h)) || host.endsWith('.wordpress.com') ? host : site(host);
