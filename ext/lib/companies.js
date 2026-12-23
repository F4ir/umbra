// Who is behind a domain. Own list, kept by hand. a = ads, t = visitor statistics, s = social, v = helpful parts of a site, m = video/audio, c = chat/feedback, k = consent
const D = `
Google|a|doubleclick.net googlesyndication.com googleadservices.com 2mdn.net adservice.google.com admob.com google-ads.com
Google Analytics|t|google-analytics.com googletagmanager.com googletagservices.com analytics.google.com app-measurement.com
Google|v|gstatic.com googleapis.com googleusercontent.com google.com recaptcha.net ggpht.com google.nl
YouTube|m|youtube.com ytimg.com googlevideo.com youtube-nocookie.com
Firebase|t|firebaseio.com crashlytics.com firebase.com
Meta|s|facebook.com facebook.net fbcdn.net fbsbx.com instagram.com cdninstagram.com whatsapp.net threads.net
Microsoft|a|bat.bing.com bing.com adnxs.com adnxs-simple.com xandr.com msn.com
Microsoft Clarity|t|clarity.ms
Microsoft|v|microsoft.com live.com office.net msauth.net azureedge.net msecnd.net windows.net aspnetcdn.com microsoftonline.com
LinkedIn|s|linkedin.com licdn.com
Amazon|a|amazon-adsystem.com adsystem.com assoc-amazon.com
Amazon|v|media-amazon.com ssl-images-amazon.com amazonaws.com cloudfront.net amazon.com awsstatic.com images-amazon.com
X (Twitter)|s|twitter.com x.com twimg.com t.co ads-twitter.com
TikTok|s|tiktok.com tiktokcdn.com byteoversea.com ibytedtos.com tiktokv.com ttwstatic.com analytics.tiktok.com
Snapchat|s|snapchat.com sc-static.net snap.com
Pinterest|s|pinterest.com pinimg.com
Reddit|s|reddit.com redditstatic.com redd.it redditmedia.com
Disqus|c|disqus.com disquscdn.com
Criteo|a|criteo.com criteo.net hlserve.com
Taboola|a|taboola.com taboolasyndication.com
Outbrain|a|outbrain.com outbrainimg.com zemanta.com
The Trade Desk|a|adsrvr.org
Magnite|a|rubiconproject.com magnite.com telaria.com tremorhub.com spotxchange.com spotx.tv springserve.com
PubMatic|a|pubmatic.com
OpenX|a|openx.net openx.com
Index Exchange|a|casalemedia.com indexww.com
Adform|a|adform.net adformdsp.net
Smart AdServer (Equativ)|a|smartadserver.com sascdn.com equativ.com
Improve Digital|a|360yield.com improvedigital.com
Teads|a|teads.tv
Sovrn|a|lijit.com sovrn.com viglink.com
TripleLift|a|3lift.com triplelift.com
Sharethrough|a|sharethrough.com
GumGum|a|gumgum.com
33Across|a|33across.com tynt.com
Media.net|a|media.net
Yahoo|a|yahoo.com adtech.de advertising.com yimg.com gemini.yahoo.com oath.com yieldmo.com btrll.com
Quantcast|a|quantserve.com quantcast.com quantcount.com
AppNexus|a|appnexus.com
AdRoll|a|adroll.com
RTB House|a|creativecdn.com rtbhouse.com
Seedtag|a|seedtag.com
Ogury|a|ogury.com ogury.co presage.io
Yieldlab|a|yieldlab.net
Yieldlove|a|yieldlove.com yieldlove-ad-serving.net
Ströer|a|stroeerdigitalgroup.de adscale.de stroeerdp.de
Onetag|a|onetag-sys.com
SmartyAds|a|smartyads.com
Bidswitch|a|bidswitch.net
MediaMath|a|mathtag.com
Lotame|a|crwdcntrl.net
LiveRamp|a|rlcdn.com liveramp.com pippio.com
ID5|a|id5-sync.com
Neustar|a|agkn.com
Tapad|a|tapad.com
Oracle|a|bluekai.com addthis.com addthisedge.com moatads.com moatpixel.com grapeshot.co.uk
Salesforce|a|krxd.net exelator.com
Nielsen|t|imrworldwide.com
Comscore|t|scorecardresearch.com comscore.com
DoubleVerify|a|doubleverify.com
Integral Ad Science|a|adsafeprotected.com iasds01.com
Primis|a|primis.tech sekindo.com
Ezoic|a|ezoic.net ezojs.com ezodn.com
Mediavine|a|mediavine.com
Raptive|a|adthrive.com raptive.com
Freestar|a|pub.network freestar.io
Venatus|a|vntsm.com
Playwire|a|playwire.com intergi.com
Snigel|a|snigelweb.com
Refinery89|a|refinery89.com
Adsterra|a|adsterra.com highperformanceformat.com effectivegatecpm.com effectiveratecpm.com
PropellerAds|a|propellerads.com onclickads.net propu.sh
PopAds|a|popads.net popcash.net
ExoClick|a|exoclick.com exosrv.com exdynsrv.com realsrv.com magsrv.com
TrafficJunky|a|trafficjunky.net trafficjunky.com
JuicyAds|a|juicyads.com
Clickadu|a|clickadu.com
MGID|a|mgid.com
RevContent|a|revcontent.com
Unity Ads|a|unityads.unity3d.com unity3d.com
AppLovin|a|applovin.com applvn.com
ironSource|a|supersonicads.com ironsrc.com
InMobi|a|inmobi.com
Smaato|a|smaato.net
Awin|a|awin1.com zenaps.com dwin1.com
TradeTracker|a|tradetracker.net
Daisycon|a|daisycon.com daisycon.io ds1.nl
TradeDoubler|a|tradedoubler.com
CJ|a|dotomi.com emjcd.com dpbolvw.net
Rakuten|a|linksynergy.com rakuten.com
Impact|a|impactradius-event.com impact.com
Skimlinks|a|skimresources.com skimlinks.com
Hotjar|t|hotjar.com hotjar.io
Adobe|t|omtrdc.net demdex.net 2o7.net everesttech.net adobedtm.com adobedc.net adobe.com
Adobe Fonts|v|typekit.net typekit.com
Segment|t|segment.com segment.io
Mixpanel|t|mixpanel.com mxpnl.com
Amplitude|t|amplitude.com
Heap|t|heapanalytics.com heap.io
FullStory|t|fullstory.com
Mouseflow|t|mouseflow.com
LogRocket|t|logrocket.com lr-ingest.io lr-in-prod.com
Contentsquare|t|contentsquare.net
Crazy Egg|t|crazyegg.com
Lucky Orange|t|luckyorange.com luckyorange.net
Matomo|t|matomo.cloud piwik.pro
Plausible|t|plausible.io
Simple Analytics|t|simpleanalytics.com simpleanalyticscdn.com
Cloudflare Analytics|t|cloudflareinsights.com
Cloudflare|v|cloudflare.com cloudflarestream.com
Chartbeat|t|chartbeat.com chartbeat.net
Parse.ly|t|parsely.com
Piano|t|piano.io tinypass.com cxense.com xiti.com at-o.net
New Relic|t|newrelic.com nr-data.net
Datadog|t|datadoghq.com datadoghq-browser-agent.com datadoghq.eu browser-intake-datadoghq.com browser-intake-datadoghq.eu
Dynatrace|t|dynatrace.com
Sentry|t|sentry.io sentry-cdn.com
Bugsnag|t|bugsnag.com
Yandex|t|mc.yandex.ru yandex.ru yandex.com yastatic.net yandex.net
VWO|t|visualwebsiteoptimizer.com vwo.com
Optimizely|t|optimizely.com
AB Tasty|t|abtasty.com
Kameleoon|t|kameleoon.eu kameleoon.com
Dynamic Yield|t|dynamicyield.com
Branch|t|branch.io app.link bnc.lt
AppsFlyer|t|appsflyer.com appsflyersdk.com
Adjust|t|adjust.com
Kochava|t|kochava.com
HubSpot|t|hubspot.com hs-analytics.net hs-scripts.com hsforms.net hubapi.com hs-banner.com hscollectedforms.net hsadspixel.net
Marketo|t|marketo.net marketo.com
Klaviyo|t|klaviyo.com
Braze|t|braze.com braze.eu appboycdn.com
Permutive|a|permutive.com permutive.app
Statcounter|t|statcounter.com
Webtrends|t|webtrends.com webtrendslive.com
Snowplow|t|snplow.net snowplowanalytics.com
Relay42|t|relay42.com svtrd.com
Blueconic|t|blueconic.net
Squeezely|t|squeezely.tech sqzl.eu
OneSignal|t|onesignal.com
Pushwoosh|t|pushwoosh.com
Attentive|a|attentivemobile.com attn.tv
Intercom|c|intercom.io intercomcdn.com
Zendesk|c|zendesk.com zdassets.com zopim.com
Drift|c|drift.com driftt.com
Tawk|c|tawk.to
Crisp|c|crisp.chat
LiveChat|c|livechatinc.com
Trustpilot|c|trustpilot.com
Usabilla|c|usabilla.com
Qualtrics|c|qualtrics.com
SurveyMonkey|c|surveymonkey.com
OneTrust|k|onetrust.com cookielaw.org cookiepro.com
Cookiebot|k|cookiebot.com cookiebot.eu
Didomi|k|privacy-center.org didomi.io
Sourcepoint|k|sp-prod.net privacy-mgmt.com
Usercentrics|k|usercentrics.eu usercentrics.com
TrustArc|k|trustarc.com truste.com
Quantcast Choice|k|cmp.quantcast.com
Consentmanager|k|consentmanager.net consentmanager.mgr.consensu.org
CookieYes|k|cookieyes.com
Iubenda|k|iubenda.com
Vimeo|m|vimeo.com vimeocdn.com
Twitch|m|twitch.tv ttvnw.net jtvnw.net
Spotify|m|spotify.com scdn.co spotifycdn.com
SoundCloud|m|soundcloud.com sndcdn.com
JW Player|m|jwplayer.com jwpcdn.com jwpltx.com jwpsrv.com
Brightcove|m|brightcove.com brightcove.net bcovlive.io
Dailymotion|m|dailymotion.com dmcdn.net
Akamai|v|akamaihd.net akamaized.net akamai.net go-mpulse.net akstat.io
Fastly|v|fastly.net fastlylabs.com
jsDelivr|v|jsdelivr.net
unpkg|v|unpkg.com
jQuery|v|jquery.com
Font Awesome|v|fontawesome.com
Bootstrap|v|bootstrapcdn.com
hCaptcha|v|hcaptcha.com
Stripe|v|stripe.com stripe.network
PayPal|v|paypal.com paypalobjects.com
Adyen|v|adyen.com
Klarna|v|klarna.com klarnacdn.net
Shopify|v|shopify.com shopifycdn.com shopifysvc.com
WordPress|v|wp.com wordpress.com gravatar.com
Wix|v|wixstatic.com parastorage.com
Squarespace|v|squarespace.com squarespace-cdn.com sqspcdn.com
Mapbox|v|mapbox.com
Apple|v|apple.com mzstatic.com cdn-apple.com
Giphy|v|giphy.com
Imgur|v|imgur.com
GitHub|v|github.com githubusercontent.com githubassets.com github.io
Sanoma|a|sanoma.fi headerlift.com
DPG Media|a|dpgmedia.net dpgmedia.cloud
STER|a|ster.nl
bol|a|partner.bol.com
`;
const map = new Map();
for (const line of D.trim().split('\n')) { const [name, cat, hosts] = line.split('|'); for (const h of hosts.split(' ')) map.set(h, { name, cat }); }
export function company(host) {
  for (let h = host; h.includes('.'); h = h.slice(h.indexOf('.') + 1)) { const c = map.get(h); if (c) return c; }
  return null;
}
export const cats = ['a', 't', 's', 'c', 'k', 'm', 'v', 'o'];
