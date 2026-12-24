// IP grabbers: links made to find out the IP address of whoever opens them.
import { company } from './companies.js';
// The addresses Grabify offers its users, collected by DeGrabify (CC0).
export const GRAB = 'https://gist.githubusercontent.com/JonasLong/82e98e4072ba592f130edc53cdaa386d/raw/DeGrabify%2520Plain%2520Domain%2520Blocklist';
// Someone else keeps that list, so it can never stop a well-known company, and never a whole ending like "com".
export const readGrab = text => [...new Set(text.toLowerCase().split(/\r?\n/).map(l => l.trim()).filter(l => /^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/.test(l) && !company(l)))].slice(0, 1000);
// Unknown ones that say what they are in their name. Not "clipgrab" or "iplogistics".
export const GRAB_NAME = '^https?://([^/?#]*[.@-])?(grabify|ip-?(logger|grabber|graber|grab|snatcher|stealer|puller|catcher)s?[0-9]*[.-]|iplogs?\\.)[^/?#]*';

// A link can have a name in front: http://nice-site.nl@address/. The browser goes to the address behind the @.
const AS = '^https?://([^/?#@]*@)?';
// Not certain, but suspicious. Umbra stops these too and says that it is not sure.
// Services that show who opened a link. Also stopped as a hidden picture on another site.
export const SPY = 'webhook.site webhook.cool webhook-test.com postb.in rbaskets.in requestcatcher.com requestbin.com requestbin.net pipedream.net beeceptor.com hookb.in canarytokens.com canarytokens.org canarytokens.net interact.sh oast.pro oast.live oast.site oast.online oast.fun oast.me burpcollaborator.net oastify.com'.split(' ');
// A site that runs on somebody's own computer, or an address that only hides a bare IP address.
export const TUNNEL = 'devtunnels.ms zrok.io bore.pub tunnelto.dev nip.io sslip.io duckdns.org ddns.net hopto.org zapto.org ngrok.io ngrok.app ngrok.dev ngrok-free.app ngrok-free.dev trycloudflare.com serveo.net loca.lt localhost.run lhr.life lhr.rocks pinggy.link pinggy.online pagekite.me tunnelmole.net localtunnel.me'.split(' ');
// Cheap endings that Grabify and others hand out.
const CHEAP = 'pics icu quest monster lol mom boats yachts beauty hair fun best click site online space store top club life shop bar cloud xyz wiki tattoo guru photo cfd sbs cyou rest skin makeup autos homes'.split(' ');
const BARE = AS + '[0-9]{1,3}\\.[0-9]{1,3}\\.[0-9]{1,3}\\.[0-9]{1,3}[:/].*', BARE6 = AS + '\\[(::ffff:|64:ff9b:|[23][0-9a-f]{0,3}:).*';
export const maybe = page => {
  const to = why => ({ type: 'redirect', redirect: { regexSubstitution: page + '?maybe=' + why + '#\\0' } }), any = '^https?://.*', main = ['main_frame'];
  return [
    { action: to('spy'), condition: { regexFilter: any, requestDomains: SPY, resourceTypes: main } },
    { action: to('tunnel'), condition: { regexFilter: any, requestDomains: TUNNEL, resourceTypes: main } },
    { action: to('ip'), condition: { regexFilter: BARE, resourceTypes: main } },
    { action: to('ip'), condition: { regexFilter: BARE6, resourceTypes: main } },
    // The code these services make: a few capitals and digits.
    { action: to('look'), condition: { regexFilter: '^https?://[^/?#]+/[A-Z0-9]{5,8}(\\.[a-z0-9]{2,4})?/?([?].*)?$', isUrlFilterCaseSensitive: true, requestDomains: CHEAP, resourceTypes: main } },
    // A well-known name on a cheap ending, like imgur.pics.
    { action: to('look'), condition: { regexFilter: '^https?://([^/?#]*[.@])?(discord|imgur|gyazo|prnt|steam|roblox|youtube|snapchat|instagram|tiktok|whatsapp)[a-z0-9.-]*/.*', requestDomains: CHEAP, resourceTypes: main } },
  ];
};
// The same addresses as a hidden picture or frame on another site. Not what a script asks for: online games talk to their server like that.
export const hidden = (from, sites) => {
  const c = { domainType: 'thirdParty', excludedInitiatorDomains: [...TUNNEL, 'localhost', '127.0.0.1', ...from], ...(sites.length ? { excludedRequestDomains: sites } : {}), resourceTypes: ['image', 'sub_frame', 'ping', 'stylesheet', 'font', 'object'] };
  return [...[{ requestDomains: TUNNEL }, { regexFilter: BARE }, { regexFilter: BARE6 }].map(x => ({ action: { type: 'block' }, condition: { ...x, ...c } })), { action: { type: 'allow' }, condition: { regexFilter: HOME, resourceTypes: c.resourceTypes } }];
};
// Your own network is never suspicious.
export const HOME = '^https?://(10|127|192\\.168|169\\.254|172\\.(1[6-9]|2[0-9]|3[01])|100\\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7]))\\.[0-9.]+(:[0-9]+)?/';
