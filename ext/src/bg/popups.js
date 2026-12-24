// Closes new windows that belong to advertising networks. Strict: every window a site opens by itself.
import { api, chain, hostOf, inList, isNl, isOn, noWww, site } from '../../lib/shared.js';
import { change, data, getCfg, groupOn } from './state.js';
import { count, tab } from './tabs.js';
import { toast } from './toast.js';
const born = new Map();
let sets;
async function isAd(url) {
  const host = hostOf(url); if (!host) return false;
  const c = await getCfg(), { groups } = await data('data/groups.json');
  if (!sets) { const { popup } = await data('data/net.json'); sets = Object.fromEntries(Object.entries(popup).map(([k, v]) => [k, { b: new Set(v.block), a: new Set(v.allow) }])); }
  const live = groups.filter(g => groupOn(c, g)).map(g => sets[g.id]), names = chain(host);
  return names.some(h => live.some(s => s.b.has(h))) && !names.some(h => live.some(s => s.a.has(h)));
}
// Signing in and paying often happens in a small window.
const SAFE = 'accounts.google.com accounts.youtube.com appleid.apple.com idmsa.apple.com login.microsoftonline.com login.live.com login.microsoft.com facebook.com github.com gitlab.com discord.com steamcommunity.com steampowered.com id.twitch.tv x.com twitter.com linkedin.com epicgames.com amazon.com auth0.com okta.com paypal.com stripe.com stripe.network adyen.com adyenpayments.com klarna.com mollie.com ideal.nl pay.google.com digid.nl eherkenning.nl'.split(' ');
const LOGIN = /(^|[./_-])(oauth2?|openid|saml2?|sso|authori[sz]e|auth|login|log-in|signin|sign-in|inloggen|aanmelden|account|checkout|payments?|betalen|betaling|3ds2?|idp)([./?_=-]|$)/i;
// One company, several addresses: a file in Outlook opens at SharePoint.
const FAMILY = ['microsoft.com office.com office365.com microsoft365.com cloud.microsoft live.com outlook.com sharepoint.com onedrive.com microsoftonline.com azure.com bing.com msn.com', 'google.com google.nl google.be google.de youtube.com youtu.be blogger.com withgoogle.com', 'atlassian.com atlassian.net bitbucket.org trello.com', 'facebook.com instagram.com whatsapp.com messenger.com threads.net', 'apple.com icloud.com', 'adobe.com behance.net', 'dropbox.com dropboxusercontent.com'].map(x => x.split(' '));
const family = (a, b) => FAMILY.some(f => inList(a, f) && inList(b, f));
const same = (a, b) => a === b || (!!hostOf(a) && hostOf(a) === hostOf(b));
const ask = async (tab, frameId) => await api.tabs.sendMessage(tab, { what: 'clicked' }, { frameId }).catch(() => null) ?? (frameId ? await api.tabs.sendMessage(tab, { what: 'clicked' }, { frameId: 0 }).catch(() => null) : null);
async function strict(tabId, url, from, c) {
  const host = hostOf(url);
  if (!c.windows || from.fine || !host || !from.host || inList(from.host, c.pops)) return false;
  if (site(host) === site(from.host) || family(host, from.host)) return false;
  if (inList(host, SAFE) || LOGIN.test(url.replace(/^https?:\/\//, '').split(/[?#]/)[0])) { from.fine = true; return false; }
  const click = await from.click; // No answer: the page was already open when this was turned on.
  // From the right-click menu, or a tab nobody can say the page opened.
  if (click?.ad && !click.own && !click.menu) { from.ad = true; return true; }
  if (!click || click.menu || (from.guess && click.ago > 2500) || (click.url && same(click.url, from.first ?? url))) { from.fine = true; return false; }
  return true;
}
async function tell(opener, from, url, c) {
  const nl = isNl(c), key = 'pop' + opener;
  await api.storage.session.set({ [key]: { url, host: noWww(from.host) } });
  const [title, ...b] = nl ? [from.ad ? 'Mogelijke reclame tegengehouden' : 'Venster tegengehouden', 'Openen', 'Hier altijd toestaan', 'Sluiten'] : [from.ad ? 'Possible ad stopped' : 'Window stopped', 'Open', 'Always allow here', 'Close'];
  await toast(opener, { title, host: hostOf(url), buttons: [[b[0], 'go', { what: 'popup' }], [b[1], 'no', { what: 'popup', always: true }], [b[2], 'bare', null]], ms: 9000 });
}
export async function openPopup(tab, always) {
  const key = 'pop' + tab.id, p = (await api.storage.session.get(key))[key]; if (!p) return; await api.storage.session.remove(key);
  if (always) await change(c => { if (!inList(p.host, c.pops)) c.pops = [...c.pops, p.host]; });
  mine.add(p.url); setTimeout(() => mine.delete(p.url), 3000);
  await api.tabs.create({ url: p.url, openerTabId: tab.id, index: tab.index + 1 });
}
async function check(tabId, url) {
  const from = born.get(tabId); if (!from) return;
  const c = await getCfg(); if (!isOn(c) || !(c.popups || c.windows)) return;
  const src = await api.tabs.get(from.opener).catch(() => null);
  from.host ??= hostOf(src?.url ?? '');
  if (src && inList(hostOf(src.url ?? ''), [...c.off, ...c.soft])) return;
  const ad = c.popups && !inList(from.host, c.pops) && await isAd(url), own = !ad && await strict(tabId, url, from, c);
  if (!(ad || own) || !born.has(tabId)) return;
  if (ad && (await from.click)?.url) from.ad = true; if (!born.has(tabId)) return;
  born.delete(tabId); count('p');
  const t = await tab(from.opener); if (t) t.popups++;
  await api.tabs.remove(tabId).catch(() => {});
  if (own || from.ad) await tell(from.opener, from, url, c);
}
const mine = new Set();
// Windows opened from a hidden, empty frame are not reported as opened by the page. The new tab does know where it came from.
async function guess(t) {
  // A tab you open yourself says where it is going right away, one from such a frame says nothing.
  if (FIREFOX || t.openerTabId === undefined || t.pendingUrl || t.url || born.has(t.id)) return;
  t = { ...await api.tabs.get(t.id).catch(() => t), openerTabId: t.openerTabId }; if (born.has(t.id)) return; // it may have moved on already
  const url = t.pendingUrl || t.url || ''; if (mine.has(url)) return;
  born.set(t.id, { opener: t.openerTabId, first: hostOf(url) ? url : undefined, guess: true, click: ask(t.openerTabId, 0) }); setTimeout(() => born.delete(t.id), 8000);
  if (hostOf(url)) check(t.id, url);
}
export function watchPopups() {
  api.tabs.onRemoved.addListener(id => { api.storage.session.remove('pop' + id).catch(() => {}); });
  api.tabs.onCreated.addListener(t => { setTimeout(guess, 60, t); });
  api.webNavigation.onCreatedNavigationTarget.addListener(d => {
    const from = { opener: d.sourceTabId, first: hostOf(d.url) ? d.url : undefined }; born.set(d.tabId, from);
    from.click = ask(d.sourceTabId, d.sourceFrameId); setTimeout(() => born.delete(d.tabId), 8000); check(d.tabId, d.url);
  });
  api.webNavigation.onBeforeNavigate.addListener(d => { if (d.frameId === 0) check(d.tabId, d.url); });
  api.webRequest.onBeforeRedirect.addListener(d => { if (d.type === 'main_frame') check(d.tabId, d.redirectUrl); }, { urls: ['<all_urls>'], types: ['main_frame'] });
}
