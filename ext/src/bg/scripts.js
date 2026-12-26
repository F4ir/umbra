// Page scripts: registered with the browser so they run before the page does.
import { api, isOn, patternsFor, PRIVATE } from '../../lib/shared.js';
import { TRUST } from '../../lib/paste.js';
import { MAPS, PLACES } from '../../lib/where.js';
import { SEARCH } from '../../lib/search.js';
import { incognitoOn } from './incognito.js';
import { data, getCfg, groupOn, serial } from './state.js';

// Frames that cookie notices use. Everything for cookies and pop-ups only runs there and on the page itself, which keeps pages fast.
const CMP = ['*://*/*message_id=*', '*://*/*requestUUID=*', '*://*/*consentUUID=*', '*://*.trustarc.com/*', '*://*.consentmanager.net/*', '*://union.barstoolsports.com/*', '*://cookies.flitsmeister.com/*', '*://connect.buyee.jp/*', '*://*.clym-widget.net/*', '*://*.clym-sdk.net/*', '*://ecoprivacy.ecocerved.it/*', '*://cookielaw.emea.fcagroup.com/*', '*://fundingchoicesmessages.google.com/*', '*://plus.gmx.com/*', '*://consent.pdf24.org/*', '*://www.tiktok.com/*', '*://*.truecaller.com/*', '*://*.web.de/*', '*://*.gmx.net/*', '*://*.dropbox.com/*'];
const DPG = 'dpgmedia.nl dpgmedia.be dpgmediagroup.net ad.nl volkskrant.nl trouw.nl parool.nl nu.nl tweakers.net bd.nl bndestem.nl destentor.nl ed.nl gelderlander.nl pzc.nl tubantia.nl indebuurt.nl autotrack.nl autoweek.nl libelle.nl flair.nl margriet.nl donaldduck.nl veronicasuperguide.nl vtwonen.nl intermediair.nl nationalevacaturebank.nl independer.nl sportnieuws.nl buienradar.nl rtl.nl rtlnieuws.nl videoland.com qmusic.nl qmusic.be joe.nl joe.be hln.be demorgen.be humo.be 7sur7.be vtm.be vtmgo.be streamz.be goedgevoel.be mijnenergie.be livios.be'.split(' ').map(h => '*://*.' + h + '/*');
const PLAYERS = 'youtube.com youtube-nocookie.com youtubekids.com twitch.tv netflix.com disneyplus.com primevideo.com hbomax.com max.com videoland.com npo.nl npostart.nl vimeo.com spotify.com soundcloud.com tiktok.com viaplay.com ziggogo.tv'.split(' ');
const TOP_ONLY = new Set(['cookies', 'popups', 'notify', 'social']);
export const applyScripts = serial(async () => {
  const c = await getCfg(), { groups, scripts } = await data('data/groups.json'), list = [];
  if (!STORE && await incognitoOn()) list.push({ id: 'first', js: ['content/first.js'], matches: ['<all_urls>'], excludeMatches: [], allFrames: false, runAt: 'document_start', persistAcrossSessions: true });
  if (isOn(c)) {
    const YT = ['*://*.youtube.com/*', '*://*.youtube-nocookie.com/*'];
    const not = [...patternsFor([...c.off, ...c.soft]), ...(c.yt.on ? [] : YT), ...(c.channels.length ? ['*://*.youtube.com/*umbra=off*'] : [])];
    const add = (id, js, o = {}) => list.push({ id, js, matches: ['<all_urls>'], excludeMatches: not, allFrames: true, runAt: 'document_start', persistAcrossSessions: true, ...o });
    const set = (id, world, gs, o) => { const w = world.toLowerCase(), on = gs.filter(g => groupOn(c, g) && scripts[g.id]?.[world]).map(g => `scriptlets/${g.id}-${w}.js`); if (on.length) add(id, [`scriptlets/begin-${id}.js`, ...on, `scriptlets/end-${id}.js`], { world, ...o }); };
    const light = groups.filter(g => TOP_ONLY.has(g.id)), rest = groups.filter(g => !TOP_ONLY.has(g.id));
    set('page-main', 'MAIN', groups, { matchOriginAsFallback: true, excludeMatches: [...new Set([...not, ...YT])] });
    // YouTube makes empty, locked frames. Nothing can run there, and trying gives a message in the error list.
    if (c.yt.on) set('page-main-yt', 'MAIN', groups, { matches: YT });
    set('page-isolated', 'ISOLATED', rest, { matchOriginAsFallback: true });
    set('extra-top', 'ISOLATED', light, { allFrames: false });
    set('extra-frames', 'ISOLATED', light, { matches: CMP });
    add('cosmetic', ['content/cosmetic.js'], { matchOriginAsFallback: true });
    if (c.cookies) { add('consent', ['content/consent.js'], { allFrames: false, runAt: 'document_end' }); add('consent-frames', ['content/consent.js'], { matches: CMP }); add('dpg', ['content/dpg.js'], { matches: DPG, allFrames: false }); }
    if (c.gpc) add('privacy', ['content/privacy.js'], { world: 'MAIN' });
    if (c.windows) add('clicks', ['content/clicks.js'], { matchOriginAsFallback: true });
    // Not on YouTube: that never asks, and its locked frames would only give messages in the error list.
    if (c.loc) for (const [id, world] of [['geo', 'MAIN'], ['geoask', 'ISOLATED']]) add(id, [`content/${id}.js`], { world, matchOriginAsFallback: true, excludeMatches: [...new Set([...not, ...patternsFor([...PLACES, ...c.locYes]), ...MAPS, ...YT])] });
    if (c.grab) add('windows', ['content/windows.js'], { world: 'MAIN', matchOriginAsFallback: true, excludeMatches: [...new Set([...not, ...YT])] });
    if (c.paste) for (const [id, world] of [['paste', 'MAIN'], ['pasteask', 'ISOLATED']]) add(id, [`content/${id}.js`], { world, matchOriginAsFallback: true, excludeMatches: [...new Set([...not, ...YT, ...patternsFor([...TRUST, 'localhost', '127.0.0.1', ...c.pasteOk])])] });
    if (c.notify) add('notify', ['content/notify.js'], { world: 'MAIN' });
    if (c.results) add('results', ['content/results.js'], { matches: SEARCH, allFrames: false });
    if (c.links) add('links', ['content/links.js'], { matches: ['*://*.facebook.com/*', '*://*.instagram.com/*', '*://*.youtube.com/*', '*://*.bing.com/*', '*://*.reddit.com/*', '*://*.linkedin.com/*', '*://duckduckgo.com/*', '*://*.google.com/*', '*://*.google.nl/*', '*://*.google.be/*', '*://*.google.de/*', '*://*.google.co.uk/*', '*://*.google.fr/*', '*://*.google.es/*', '*://*.google.it/*'], allFrames: false });
    if (c.yt.on) for (const world of ['MAIN', 'ISOLATED']) add('yt-' + world.toLowerCase(), [`scriptlets/yt-${world.toLowerCase()}.js`], { matches: [...YT, '*://*.youtubekids.com/*'], world });
    // Also on pages with an allowed channel: this script brings you back when you open another video.
    if (c.yt.on) add('youtube', ['content/youtube.js'], { matches: YT, excludeMatches: patternsFor(c.off) });
    // Things you turned on for one site.
    if (!STORE && c.dark.length) add('dark', undefined, { css: ['content/dark.css'], matches: patternsFor(c.dark), excludeMatches: [], allFrames: false });
    if (!STORE && c.unlock.length) add('unlock', ['content/unlock.js'], { css: ['content/unlock.css'], matches: patternsFor(c.unlock), excludeMatches: [], world: 'MAIN', matchOriginAsFallback: false });
    // Sites you open to watch something may start by themselves.
    if (c.autoplay) add('autoplay', ['content/autoplay.js'], { world: 'MAIN', excludeMatches: [...patternsFor(c.off), ...patternsFor(PLAYERS)] });
  }
  const cur = (await api.scripting.getRegisteredContentScripts()).map(s => s.id);
  if (cur.length) await api.scripting.unregisterContentScripts({ ids: cur });
  for (const s of list) { if (!s.js) delete s.js; if (!s.excludeMatches.length) delete s.excludeMatches; }
  // One that is refused must not take the others with it.
  if (list.length) await api.scripting.registerContentScripts(list).catch(async () => { for (const s of list) await api.scripting.registerContentScripts([s]).catch(() => {}); });
});
export async function applyPrivacy() {
  if (PRIVATE) return;
  const c = await getCfg(), on = isOn(c), p = api.privacy;
  const set = (s, v) => (v === undefined ? s?.clear({}) : s?.set({ value: v }))?.catch?.(() => {});
  try {
    // A browser connects to a site while you click, before any rule can stop it. That alone shows your address.
    await set(p.network?.networkPredictionEnabled, on && c.grab ? false : undefined);
    await set(p.network?.webRTCIPHandlingPolicy, on && c.webrtc ? 'default_public_interface_only' : undefined);
    await set(p.services?.passwordSavingEnabled, await incognitoOn() ? false : undefined);
    await set(p.websites?.thirdPartyCookiesAllowed, on && c.thirdParty ? false : undefined);
  } catch { }
}
