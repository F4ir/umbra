// Is this a command that fetches something and runs it? That is what a fake "I am not a robot" check lets you paste.
// Also runs inside pages, which can change nearly everything. So it only uses what it took hold of at the start.
const { apply } = Reflect, exec = RegExp.prototype.exec, cut = String.prototype.slice, has = (re, s) => apply(exec, re, [s]) !== null;
const GET = 'curl|wget|irm|iwr|finger|nslookup|certutil|base64|echo|type|invoke-restmethod|invoke-webrequest|bitsadmin|tftp', RUN = 'cmd|powershell|pwsh|iex|invoke-expression|(ba|z|da|k)?sh|python3?|perl|osascript|node|mshta';
// All parts of one row have to be in the same line. Separate parts, because one long pattern gets very slow on a strange text.
const BAD = [
  [/\b(powershell|pwsh)(\.exe)?\b/i, /\s[-/]e(c|n[a-z]*)?\s|\s[-/]w[a-z]*\s+(h[a-z]*|1)\b|\biex\b|\birm\b|\biwr\b|\bcurl\b|\bwget\b|invoke-|downloadstring|downloadfile|downloaddata|start-bitstransfer|frombase64|webclient|xmlhttp/i],
  // In a normal sentence with a link in it, it is not a command.
  [/(^ ?|[;&|(\\/] ?|\/c |\bstart |headless |min )(powershell|pwsh)(\.exe)?\s+\S/i, /https?:|start-process|\\\\/i],
  [/\b(iex|invoke-expression)\b/i, /\birm\b|\biwr\b|\bcurl\b|\bwget\b|invoke-(rest|web)|downloadstring|https?:|frombase64|webclient/i],
  [/\b(irm|iwr|invoke-restmethod|invoke-webrequest)\b/i, /[|;]/, /\b(start-process|saps|start)\b/i],
  [/\bmshta(\.exe)?\s/i, /https?:|javascript:|vbscript:|\\\\|[a-z0-9-]\.[a-z]{2}/i],
  [/\b(msiexec|rundll32|regsvr32|wscript|cscript|conhost|cmstp|forfiles|pcalua|installutil|msbuild|wmic|ssh)(\.exe)?\s/i, /https?:|javascript:|scrobj|\\\\|proxycommand|localcommand|powershell|mshta/i],
  [/\bcmd(\.exe)?\s/i, /\s\/[a-z:]*[ckr]\b/i, /https?:|\bcurl\b|powershell|pwsh|mshta|certutil|bitsadmin|\bfinger\b|nslookup|\bftp\b|tftp|msiexec|rundll32|regsvr32|\\\\|\bfor \/f|\| ?cmd/i],
  [/\bcertutil(\.exe)?\s/i, /[-/](urlcache|decode)/i], [/\bbitsadmin(\.exe)?\s/i, /\/transfer/i],
  [new RegExp('\\b(' + GET + ')(\\.exe)?\\s', 'i'), new RegExp('\\| ?(sudo )?(/(usr/)?bin/)?(' + RUN + ')(\\.exe)?( |$)', 'i')],
  [/(^|[\s;&(/])(ba|z|da|k)?sh\s(-[a-z]+\s)?[<$( ]{0,6}(curl|wget)\b/i],
  [/\b(curl|wget)(\.exe)?\s/i, /[&;]/, /\bstart\b|chmod|\bsh\b|\bbash\b|\.\/|\.(exe|bat|cmd|ps1|vbs|js|msi|hta)\b/i],
  [/\bosascript\s+-e\b/i], [/\bpython3?\s+-c\b/i, /urllib|requests|https?:|exec\(|b64decode/i],
  [/^ ?\\\\[^\\ ]+\\/, /\.(exe|lnk|js|jse|vbs|bat|cmd|ps1|hta|msi|scr|url|library-ms)\b/i], [/^ ?search(-ms)?:/i, /crumb|location/i],
];
const SKIP = { '^': 1, '`': 1, '"': 1, "'": 1, __proto__: null }, SPACE = { ' ': 1, '\t': 1, '\u00a0': 1, '\u200b': 1, '\u3000': 1, '\u2800': 1, __proto__: null }, LINE = 4000, MOST = 1e6;
const fits = (row, s) => { for (let i = 0; i < row.length; i++) if (!has(row[i], s)) return false; return true; };
export function danger(text) {
  // Quotes and carets are put in between to hide the words, and a lot of spaces to push the command out of view.
  let line = '', all = '', gap = false; const test = () => { if (line.length > 3) for (let i = 0; i < BAD.length; i++) if (fits(BAD[i], line)) return true; return false; };
  const size = text.length;
  for (let i = 0; i < size; i++) {
    // Absurdly long: then the beginning and the end.
    if (i === MOST / 2 && size > MOST) { if (test()) return true; line = ''; i = size - MOST / 2; }
    const c = text[i]; if (c === '\n' || c === '\r') { if (test()) return true; if (all.length < LINE) all += line + ' '; line = ''; gap = false; continue; }
    if (SKIP[c]) continue; if (SPACE[c]) { if (!gap) line += ' '; gap = true; continue; }
    gap = false; line += c; if (line.length > LINE) { if (test()) return true; line = apply(cut, line, [LINE - 600]); }
  }
  // First fetch it, and run it on the next line.
  return test() || all !== '' && fits(BAD[2], all + line);
}
// "Press Windows + R": said by a page that wants you to run something.
export const TRAP = /(\bwin(dows)?\b|⊞|❖|\bwindows[- ]?(key|toets|button|logo))[^a-z0-9.]{0,12}(key|toets|button|knop|logo)?[^a-z0-9.]{0,12}(\+|and|en|plus)?[^a-z0-9.]{0,8}\br\b|\bwindows-?toets\b.{0,30}\bR\b/i;
// Places where people copy commands on purpose.
export const TRUST = 'github.com gitlab.com bitbucket.org stackoverflow.com stackexchange.com superuser.com serverfault.com askubuntu.com microsoft.com visualstudio.com python.org nodejs.org npmjs.com pypi.org bun.sh bun.com deno.com deno.land rust-lang.org rustup.rs go.dev docker.com chocolatey.org scoop.sh winget.run winstall.app brew.sh claude.ai claude.com anthropic.com openai.com chatgpt.com gemini.google.com aistudio.google.com perplexity.ai deepseek.com mistral.ai huggingface.co ollama.com jetbrains.com digitalocean.com cloudflare.com ubuntu.com debian.org archlinux.org fedoraproject.org redhat.com kde.org proxmox.com readthedocs.io pnpm.io yarnpkg.com astral.sh nixos.org tailscale.com ohmyposh.dev starship.rs massgrave.dev christitus.com google.com'.split(' ');
