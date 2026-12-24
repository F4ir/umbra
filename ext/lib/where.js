// Finding out where you are: by asking the browser, or by looking up your IP address.
const LOOKUP = 'country.is my-ip.io ipecho.net geolocation-db.com ipapi.io geoiplookup.io ip.guide reallyfreegeoip.org api.techniknews.net eth0.me ipleak.net whatismyipaddress.com whatismyip.akamai.com hostip.info myip.la apip.cc trackip.net curlmyip.net ip.nf iplist.cc tnedi.me ipify.org ipinfo.io ip-api.com ip-api.io ipapi.co ipapi.com ipapi.is ipwho.is ipwhois.app ipwhois.io freegeoip.app freeipapi.com geojs.io ipgeolocation.io ipgeolocation.abstractapi.com ipstack.com ipdata.co ipregistry.co db-ip.com icanhazip.com ifconfig.me ifconfig.co ident.me checkip.amazonaws.com myip.com extreme-ip-lookup.com jsonip.com seeip.org geoplugin.net smart-ip.net ip.sb ip2location.io ipquery.io ipbase.com iplocation.net wtfismyip.com myexternalip.com bigdatacloud.net l2.io'.split(' ');
// Sending something from a page straight to somebody's chat. That is how home-made IP grabbers report back.
// Also when part of the address is written in code, such as %77ebhooks.
const HOOK = '^https?://([^/?#@]*@)?([a-z]+\\.)?discord(app)?\\.com/([^?#]*%|/*api/+(v[0-9]+/+)?webhooks/)', CHAT = ['api.telegram.org', 'webhook.lewisakura.moe', 'hooks.hyra.io'];
// Every site at Cloudflare tells your address on this page, also to another site.
const TRACE = '^https?://[^/?#]+/+cdn-cgi/+trace|^https?://httpbin\\.org/ip';
export const ASK = [{ requestDomains: [...LOOKUP, ...CHAT] }, { regexFilter: TRACE }, { regexFilter: HOOK }];
const hook = new RegExp(HOOK, 'i'), trace = new RegExp(TRACE, 'i');
export const kindOf = (url, host) => hook.test(url) || CHAT.includes(host) ? 'hook' : trace.test(url) || LOOKUP.some(h => host === h || host.endsWith('.' + h)) ? 'ip' : '';
// Sites that are about where you are. Umbra stays out of the way there, the browser itself asks for permission.
export const PLACES = 'openstreetmap.org waze.com maps.apple.com here.com komoot.com komoot.nl 9292.nl ns.nl anwb.nl flitsmeister.com flitsmeister.nl belgiantrain.be thuisbezorgd.nl takeaway.com lieferando.de just-eat.co.uk ubereats.com uber.com deliveroo.co.uk deliveroo.be doordash.com dominos.nl dominos.be newyorkpizza.nl bolt.eu felyx.com go-sharing.com buienradar.nl buienradar.be buienalarm.nl weeronline.nl weer.nl weerplaza.nl knmi.nl meteo.be weather.com accuweather.com windy.com yr.no'.split(' ');
const GOOGLE = 'com nl be de fr es it co.uk'.split(' ');
export const MAPS = [...GOOGLE.flatMap(x => [`*://*.google.${x}/maps*`, `*://maps.google.${x}/*`]), '*://*.bing.com/maps*'];
export const isPlace = (url, host) => PLACES.some(h => host === h || host.endsWith('.' + h)) || /^https?:\/\/(maps\.google\.[a-z.]+\/|([^/]+\.)?(google\.[a-z.]+|bing\.com)\/maps)/.test(url);
