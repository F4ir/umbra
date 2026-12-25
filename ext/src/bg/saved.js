// Reads what Umbra keeps for itself. A crash or a full disk can damage one of these, and that must never stop the rest: what is wrong counts as not there, and gets made again.
import { api } from '../../lib/shared.js';
const obj = v => !!v && typeof v === 'object' && !Array.isArray(v), arr = Array.isArray, text = v => typeof v === 'string', num = Number.isFinite, texts = v => arr(v) ? v.filter(text) : undefined;
const part = p => obj(p) && text(p.kind) && [p.rules, p.broad, p.off, p.on, p.scriptlets].every(arr) && [p.hosts, p.regexHosts, p.generic].every(obj) && p.rules.every(r => obj(r) && obj(r.action) && obj(r.condition)) && p.scriptlets.every(s => obj(s) && [s.a, s.m, s.x].every(arr));
const numbers = v => Object.fromEntries(Object.entries(v).filter(x => num(x[1])));
const FIT = {
  dyn: v => obj(v) && { ...v, parts: arr(v.parts) ? v.parts.filter(part) : [], docs: texts(v.docs), grab: texts(v.grab), time: num(v.time) ? v.time : undefined, lines: num(v.lines) ? v.lines : undefined },
  incognito: v => obj(v) && num(v.since) && num(v.salt) && text(v.filters) && arr(v.firm) && [v.cookies, v.lists, v.was, v.open, v.sites].every(obj) && Object.values(v.lists).every(arr) && v,
  stats: v => obj(v) && [v.total, v.days, v.who].every(obj) && { ...v, total: numbers(v.total), who: numbers(v.who), days: Object.fromEntries(Object.entries(v.days).filter(x => /^\d{4}-\d\d-\d\d$/.test(x[0]) && obj(x[1])).map(([k, d]) => [k, numbers(d)])) },
  yt: v => obj(v) && { ...v, r: arr(v.r) ? v.r : undefined, t: num(v.t) ? v.t : undefined },
  news: v => obj(v) && text(v.v) && v, once: v => texts(v),
};
export const saved = async key => FIT[key]((await api.storage.local.get(key))[key]) || undefined;
