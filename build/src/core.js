// Turns filter list text into browser rules, hide rules and page scripts.
// Used by the build and, inside the extension, for own filters and list updates.
import { dnrRulesetFromRawLists } from '../vendor/flat/js/static-dnr-filtering.js';
import { expandRemoveparamsRule, minimizeRuleset } from '../vendor/flat/js/ubo-parser.js';
import * as sfp from '../vendor/flat/js/static-filtering-parser.js';
import redirectResources from '../vendor/flat/js/redirect-resources.js';

const paths = [];
for (const [name, d] of redirectResources) {
  if (name === 'click2load.html') continue;
  const p = '/web_accessible_resources/' + name;
  paths.push([name, p]);
  for (const a of [].concat(d.alias ?? [])) paths.push([a, p]);
}
const OK = /^(allow|block|redirect|modifyHeaders|allowAllRequests)$/;
const HOST_RE = /^\|\|([a-z0-9.-]+)\^$/;

function minimalHosts(list) {
  const all = new Set(list);
  return [...all].filter(h => {
    for (let i = h.indexOf('.'); i > 0; i = h.indexOf('.', i + 1)) if (all.has(h.slice(i + 1))) return false;
    return true;
  });
}

export const secret = 'umbra-trusted';
const envOf = firefox => [firefox ? 'firefox' : 'chromium', 'native_css_has', 'mv3', 'ublock', 'ubol'];
export const prune = (text, firefox) => sfp.utils.preparser.prune(text, envOf(firefox)).replace(/ \\\r?\n {4}/g, ' ');
// Only the lists of uBlock itself may use the strong page scripts.
// This one says yes to cookies on DPG sites. Umbra says no there, see content/dpg.js.
const UNWANTED = /^myprivacy\.dpgmedia.*pg-accept-btn.*$/gm;
export const joinLists = lists => lists.map(l => ({ ...l, text: l.text.replace(UNWANTED, '') })).map(l => l.url.startsWith('https://ublockorigin.github.io/uAssets/filters/') ? `!#trusted on ${secret}\n${l.text}\n!#trusted off ${secret}` : l.text.replace(/^!#trusted.*/gm, '')).join('\n');
function lineHash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0; }
const isFilter = l => l !== '' && !/^(!|# |\[)/.test(l);
export const lineHashes = text => text.split(/\r?\n/).filter(isFilter).map(lineHash);
// Keeps only the lines that were not in the lists this version was built with.
export function onlyNew(text, known) {
  const has = h => { let l = 0, r = known.length; while (l < r) { const m = l + r >>> 1; if (known[m] < h) l = m + 1; else r = m; } return known[l] === h; };
  return text.split(/\r?\n/).filter(l => l.startsWith('!#trusted') || (isFilter(l) && !has(lineHash(l)))).join('\n');
}
export async function compile(text, { firefox = false, trusted = false } = {}) {
  const env = envOf(firefox);
  if (trusted) text = `!#trusted on ${secret}\n${text}`;
  const res = await dnrRulesetFromRawLists([{ name: 'l', text, trustedSource: trusted }], { env, extensionPaths: paths, secret });
  const rules = [], regex = [], popup = { block: [], allow: [] }, docs = [], docsAllow = [], hostsOnly = [], skipped = [];
  for (const rule of res.network.ruleset) {
    if (rule._error || !OK.test(rule.action?.type)) { skipped.push(rule._error?.[0] ?? rule.action?.type); continue; }
    const c = rule.condition ??= {};
    if (c.excludedResourceTypes) {
      c.excludedResourceTypes = c.excludedResourceTypes.filter(t => t !== 'popup');
      if (!c.excludedResourceTypes.length) delete c.excludedResourceTypes;
    }
    const plain = c.requestDomains && !c.urlFilter && !c.regexFilter ? c.requestDomains : HOST_RE.test(c.urlFilter ?? '') ? [HOST_RE.exec(c.urlFilter)[1]] : null;
    const free = !c.initiatorDomains && !c.excludedInitiatorDomains && !c.domainType;
    if (plain && free && rule.action.type === 'block' && !c.resourceTypes) hostsOnly.push(...plain);
    if (c.resourceTypes?.includes('popup')) {
      if (plain && !c.initiatorDomains && (rule.action.type === 'block' || rule.action.type === 'allow')) popup[rule.action.type].push(...plain);
      c.resourceTypes = c.resourceTypes.filter(t => t !== 'popup');
      if (!c.resourceTypes.length) continue;
    }
    if (c.resourceTypes?.includes('main_frame') && (rule.action.type === 'block' || rule.action.type === 'allow')) {
      if (plain && free) (rule.action.type === 'block' ? docs : docsAllow).push(...plain);
      if (rule.action.type === 'block') {
        c.resourceTypes = c.resourceTypes.filter(t => t !== 'main_frame');
        if (!c.resourceTypes.length) continue;
      }
    }
    if (c.requestDomains) c.requestDomains = minimalHosts(c.requestDomains);
    (c.regexFilter ? regex : rules).push(rule);
  }
  for (const r of rules.slice()) if (r.action.redirect?.transform?.queryTransform?.removeParams) expandRemoveparamsRule(r, rules);
  const clean = list => minimizeRuleset(list).map((r, i) => {
    const out = { id: i + 1 };
    if (r.priority > 1) out.priority = r.priority;
    out.action = strip(r.action); out.condition = strip(r.condition);
    for (const k of ['requestDomains', 'initiatorDomains', 'excludedRequestDomains', 'excludedInitiatorDomains', 'topDomains', 'excludedTopDomains'])
      if (out.condition[k]) out.condition[k] = [...new Set(out.condition[k])];
    return out;
  });
  return {
    rules: clean(rules), regex: clean(regex), popup, docs: minimalHosts(docs), docsAllow, hostsOnly: minimalHosts([...hostsOnly, ...docs]), skipped,
    ...cosmetic(res), scriptlets: [...(res.scriptlet?.values() ?? [])],
  };
}
const strip = o => JSON.parse(JSON.stringify(o, (k, v) => k.startsWith('_') ? undefined : v));

function cosmetic(res) {
  const hosts = {}, regexHosts = {}, generic = {}, broad = [], genericOff = [], genericOn = [];
  const add = (h, sel) => {
    const to = h.startsWith('/') || h.includes('/') ? regexHosts : hosts;
    (to[h] ??= new Set()).add(sel);
  };
  for (const { key, selector } of res.genericCosmeticFilters ?? []) {
    if (key) (generic[key] ??= new Set()).add(selector); else broad.push(selector);
  }
  const skip = new Set((res.genericCosmeticExceptions ?? []).map(e => e.selector));
  for (const [sel, d] of res.specificCosmetic ?? []) {
    // Some lists hide the whole page of an advertising company. A blank page helps nobody: Umbra warns when a site sends you there.
    if (d.rejected || /^(html|body|:root|\*)$/i.test(sel.trim())) continue;
    for (const h of d.matches ?? []) add(h, sel);
    for (const h of d.excludeMatches ?? []) add(h, '!' + sel);
  }
  const set = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [...v]]));
  for (const k in generic) { for (const s of skip) generic[k].delete(s); if (!generic[k].size) delete generic[k]; }
  genericOff.push(...(res.network.generichideExclusions ?? []));
  genericOn.push(...(res.network.generichideInclusions ?? []));
  return { hosts: set(hosts), regexHosts: set(regexHosts), generic: set(generic), broad: [...new Set(broad)].filter(s => !skip.has(s)), genericOff, genericOn };
}

// YouTube changes all the time, so its page scripts are never "old rules plus new ones" but always one complete set.
const YT = /(^|\.)(youtube|youtube-nocookie|youtubekids)\.com$/;
export const YT_GROUPS = ['ads', 'privacy'];
export const isYt = s => { const m = s.matches?.length ? s.matches : s.excludeMatches ?? []; return m.length > 0 && m.every(h => YT.test(h)); };
export async function youtubeRules(lists, firefox) {
  const text = prune(joinLists(lists), firefox).split(/\r?\n/).filter(l => l.startsWith('!#trusted') || (l.includes('youtube') && /#@?#\+js\(/.test(l) && !l.startsWith('!'))).join('\n');
  const r = await compile(text, { firefox }), seen = new Set(), out = [];
  for (const s of r.scriptlets) {
    if (!isYt(s)) continue;
    const x = [s.args[0]?.replace(/\.js$/, '') ?? '', s.trustedSource ? 1 : 0, s.args.slice(1), s.matches ?? [], s.excludeMatches ?? []], k = JSON.stringify(x);
    if (!seen.has(k)) { seen.add(k); out.push(x); }
  }
  return out;
}
