// Sites that pretend to be another one, like dlscord.com. This only looks at the address, so nothing is sent anywhere.
import { chain, noWww, site } from './shared.js';
// Name in the address: the real site, then what else belongs to the same company. A name with "-" in front is also a normal word, or too short to compare letter by letter.
const BRANDS = Object.fromEntries(`
discord discord.com discordapp.com discordapp.net discord.gg discord.gift discord.gifts discord.new discord.media discordstatus.com discordmerch.com
steamcommunity steamcommunity.com
steampowered store.steampowered.com steampowered.com
-steam store.steampowered.com steampowered.com steamcommunity.com steamgames.com steam-chat.com steamstatic.com s.team steamdeck.com
roblox roblox.com rbx.com
minecraft minecraft.net
curseforge curseforge.com
modrinth modrinth.com
epicgames epicgames.com epicgames.dev unrealengine.com
fortnite fortnite.com
playstation playstation.com sony.com
nintendo nintendo.com nintendo.nl nintendo.co.jp nintendo-europe.com
rockstargames rockstargames.com
paypal paypal.com paypal.me paypalobjects.com paypal-community.com paypal-support.com
coinbase coinbase.com
binance binance.com binance.us
metamask metamask.io
trustwallet trustwallet.com
-ledger ledger.com
google google.com
youtube youtube.com youtu.be youtube-nocookie.com youtubekids.com
facebook facebook.com fb.com facebook.net
instagram instagram.com
whatsapp whatsapp.com whatsapp.net wa.me
telegram telegram.org telegram.me t.me
snapchat snapchat.com
tiktok tiktok.com
twitter x.com twitter.com
twitch twitch.tv
linkedin linkedin.com
reddit reddit.com
netflix netflix.com
spotify spotify.com
disneyplus disneyplus.com
amazon amazon.nl amazon.com
aliexpress aliexpress.com
-apple apple.com icloud.com
icloud icloud.com
microsoft microsoft.com microsoftonline.com live.com office.com
-outlook outlook.com outlook.live.com
dropbox dropbox.com
github github.com github.io githubusercontent.com
rabobank rabobank.nl rabobank.com
abnamro abnamro.nl abnamro.com
-ing ing.nl ing.com
-asnbank asnbank.nl
-snsbank snsbank.nl
-bunq bunq.com
revolut revolut.com
digid digid.nl
mijnoverheid mijn.overheid.nl mijnoverheid.nl overheid.nl
belastingdienst belastingdienst.nl
postnl postnl.nl postnl.com
-dhl dhl.com dhl.nl dhlparcel.nl
marktplaats marktplaats.nl
vinted vinted.nl vinted.com
coolblue coolblue.nl
-bol bol.com
-tikkie tikkie.me
-ziggo ziggo.nl
-kpn kpn.com
-odido odido.nl`.trim().split('\n').map(l => { const [n, ...hosts] = l.split(' '); return [n.replace('-', ''), { hosts, plain: n[0] === '-' }]; }));
// Of the short names only these: the others are one letter away from too many normal words.
const SHORT = ['github', 'roblox', 'paypal'], NAMES = Object.keys(BRANDS), OWN = new Set(NAMES.flatMap(n => BRANDS[n].hosts));
// Next to a well-known name these belong to somebody who wants your password or money.
const LURE = new Set('login log-in signin sign-in logon inloggen aanmelden verify verified verification verificatie verifieren verifieer secure security beveiliging veiligheid account accounts unlock recover recovery herstel nitro gift gifts giveaway giveaways airdrop robux vbucks wallet betaalverzoek betalen betaling pakket pakketje levering bezorging zending incasso support helpdesk klantenservice password wachtwoord reset rewards bevestig bevestigen bevestiging deblokkeren blokkade refund'.split(' '));
// Everybody can put a page on these, so there the name in front counts.
export const HOSTING = 'vercel.app netlify.app github.io gitlab.io pages.dev workers.dev web.app firebaseapp.com weebly.com wixsite.com blogspot.com herokuapp.com glitch.me replit.app repl.co onrender.com godaddysites.com webflow.io framer.app framer.website surge.sh square.site wordpress.com mystrikingly.com webador.nl jouwweb.nl'.split(' ');
// Real words and sites that happen to be one letter away from a name above.
const REAL = new Set('lithub paypay finance finances financed discard discords discardo netfilm netflex nintenduo fortnine titter witter twister twitters youtuber youtubers revolt revolution telegraf telegrams snapchats drop-box dropboxes redditgifts allexpress playstations 1minecraft 9minecraft'.split(' '));

// Company networks and libraries put themselves behind the real address.
const PASS = /prox|(^|\.)(mcas\.ms|mcas-gov\.us|goskope\.com)$/;

// Letters that look like another one.
const LOOK = { а: 'a', ɑ: 'a', α: 'a', Ь: 'b', с: 'c', ϲ: 'c', ԁ: 'd', е: 'e', ε: 'e', ҽ: 'e', ɡ: 'g', ց: 'g', һ: 'h', հ: 'h', і: 'i', ı: 'i', ι: 'i', ӏ: 'l', ј: 'j', к: 'k', κ: 'k', ⅼ: 'l', м: 'm', п: 'n', ո: 'n', о: 'o', ο: 'o', օ: 'o', σ: 'o', р: 'p', ρ: 'p', ԛ: 'q', г: 'r', ѕ: 's', т: 't', τ: 't', υ: 'u', ս: 'u', ц: 'u', ν: 'v', ѵ: 'v', ԝ: 'w', ш: 'w', ω: 'w', х: 'x', χ: 'x', у: 'y', ү: 'y', γ: 'y', ᴢ: 'z', ø: 'o', đ: 'd', ł: 'l', ħ: 'h', ŧ: 't', ß: 'b', æ: 'ae' };
// Letters from another alphabet travel as "xn--...": this turns them back (RFC 3492).
export function readable(label) {
  if (!label.startsWith('xn--')) return label;
  const s = label.slice(4), at = s.lastIndexOf('-'), out = at > 0 ? [...s.slice(0, at)] : [], num = c => c >= 48 && c < 58 ? c - 22 : c >= 97 && c < 123 ? c - 97 : 99;
  let n = 128, i = 0, bias = 72; const code = at > 0 ? s.slice(at + 1) : s;
  for (let p = 0; p < code.length;) {
    const old = i; for (let w = 1, k = 36; ; k += 36) { const d = num(code.charCodeAt(p++)); if (!(d < 36)) return label; i += d * w; const t = Math.min(26, Math.max(1, k - bias)); if (d < t) break; w *= 36 - t; if (w > 1e9 || i > 1e9) return label; }
    const len = out.length + 1; let d = old ? (i - old) >> 1 : Math.floor((i - old) / 700), k = 0; d += Math.floor(d / len); while (d > 455) { d = Math.floor(d / 35); k += 36; } bias = k + Math.floor(36 * d / (d + 38));
    n += Math.floor(i / len); i %= len; if (n > 0x10ffff || n >= 0xd800 && n < 0xe000) return label; out.splice(i++, 0, String.fromCodePoint(n));
  }
  return out.join('');
}
const plain = s => [...s.normalize('NFKD')].map(c => LOOK[c] ?? c).join('').replace(/[\u0300-\u036f]/g, '');
// Everything that looks the same becomes the same: 0 and o, 1 and l and i, rn and m.
const fold = s => s.replace(/0/g, 'o').replace(/[1il|]/g, 'l').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/8/g, 'b').replace(/rn/g, 'm').replace(/vv/g, 'w');
const FOLD = new Map(NAMES.map(n => [fold(n), n])), WORDS = new Set([...REAL].map(fold));
// How many typing mistakes are between two words. Two letters the other way round is one. Stops counting above max.
export function apart(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1; let p = [], q = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const r = [i]; for (let j = 1; j <= b.length; j++) { r[j] = Math.min(q[j] + 1, r[j - 1] + 1, q[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p[j - 2] + 1); } if (Math.min(...r) > max) return max + 1; p = q; q = r; }
  return q[b.length];
}
// The well-known name this word looks like, but is not.
function like(word) {
  if (REAL.has(word)) return ''; const latin = plain(word), other = latin !== word; if (BRANDS[latin]) return other ? latin : '';
  const f = fold(latin), same = FOLD.get(f); if (WORDS.has(f)) return ''; if (same && (other || !BRANDS[same].plain)) return same;
  for (const n of NAMES) if (!BRANDS[n].plain && (n.length > 6 || SHORT.includes(n)) && Math.abs(n.length - latin.length) < 3 && apart(f, fold(n), n.length > 11 ? 2 : 1) <= (n.length > 11 ? 2 : 1)) return n;
  return '';
}
// Companies buy misspelled addresses themselves and send you on to the real site. Does this lead to the site it looks like?
export const home = (host, to) => { const r = fake(host); return Object.entries(BRANDS).some(([n, b]) => b.hosts[0] === r && (chain(to).some(h => b.hosts.includes(h)) || !b.plain && site(to).split('.')[0] === n)); };
// Is this address made to look like a well-known site? Gives the real one, or ''.
export function fake(host) {
  host = noWww(host.toLowerCase()); if (!host.includes('.') || /^[\d.]+$/.test(host) || host.includes(':') || chain(host).some(h => OWN.has(h))) return '';
  const real = n => BRANDS[n].hosts[0], base = HOSTING.find(h => host.endsWith('.' + h)), own = base ? host.slice(0, -base.length - 1).split('.').at(-1) + '.' + base : site(host), front = host.slice(0, -own.length - 1);
  // discord.com.something.xyz: the address in front is only for show.
  if (front && !PASS.test(host)) for (const n of NAMES) for (const h of BRANDS[n].hosts) if (h.length > 5 && ('.' + front + '.').includes('.' + h + '.')) return h;
  const word = readable(own.split('.')[0]), hit = like(word); if (hit) return real(hit);
  // roblox.com.xx: these four only have the address they are known for.
  if (/^(roblox|discord|steamcommunity|steampowered)$/.test(word) && /\.com?\.[a-z]{2}$/.test(own)) return real(word);
  // paypal-login.com and discordnitro.site
  const parts = word.split('-'), lure = parts.some(p => LURE.has(p)); if (REAL.has(word)) return '';
  if (parts.length > 1) for (const p of parts) { const n = BRANDS[p] ? p : like(p); if (n && (lure || n !== p)) return real(n); }
  for (const n of NAMES) if (n.length > 5 && !BRANDS[n].plain) for (const p of parts) if (p.startsWith(n) && LURE.has(p.slice(n.length)) || p.endsWith(n) && LURE.has(p.slice(0, -n.length))) return real(n);
  return '';
}
