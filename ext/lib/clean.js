// The real address behind a link, without the parts that only follow you.
const NAMES = new Set('fbclid gclid gclsrc dclid gbraid wbraid msclkid igshid igsh yclid twclid ttclid li_fat_id mc_cid mc_eid _hsenc _hsmi mkt_tok oly_anon_id oly_enc_id vero_id wickedid s_cid ref_src ref_url _openstat _branch_match_id srsltid gad_source gad_campaignid'.split(' '));
export function target(href, base) {
  let u; try { u = new URL(href, base); } catch { return; }
  const h = u.hostname.replace(/^www\./, ''), q = k => u.searchParams.get(k); let to;
  if (/^google\./.test(h) && u.pathname === '/url') to = q('q') || q('url');
  else if (/^(l|lm)\.(facebook|instagram)\.com$/.test(h) || /^facebook\.com$/.test(h) && u.pathname === '/l.php') to = q('u');
  else if (h === 'youtube.com' && u.pathname === '/redirect') to = q('q');
  else if (h === 'duckduckgo.com' && u.pathname === '/l/') to = q('uddg');
  else if (h === 'out.reddit.com') to = q('url');
  else if (h === 'linkedin.com' && u.pathname === '/redir/redirect') to = q('url');
  else if (/bing\.com$/.test(h) && u.pathname.startsWith('/ck/a')) { const x = q('u'); if (x?.startsWith('a1')) try { to = new TextDecoder().decode(Uint8Array.from(atob(x.slice(2).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))); } catch { } }
  if (!to || !/^https?:\/\//.test(to)) return;
  try { const t = new URL(to); for (const k of ['fbclid', 'gclid', 'msclkid', 'igshid']) t.searchParams.delete(k); return t.href; } catch { }
}
export function cleanLink(href) {
  let u; try { u = new URL(target(href) ?? href); } catch { return href; }
  if (!/^https?:$/.test(u.protocol)) return href;
  const h = u.hostname.replace(/^www\./, ''), drop = [...u.searchParams.keys()].filter(k => NAMES.has(k) || /^(utm_|hsa_|pk_|mtm_|matomo_)/.test(k) || (/(^|\.)(youtube\.com|youtu\.be|spotify\.com)$/.test(h) && ['si', 'pp', 'feature'].includes(k)) || (/(^|\.)tiktok\.com$/.test(h) && /^(_|is_from|sender_)/.test(k)));
  // Deleting rewrites the whole address, so only when there is something to remove.
  for (const k of drop) u.searchParams.delete(k);
  if (/(^|\.)amazon\./.test(h) && /\/ref=[^/]*$/.test(u.pathname)) u.pathname = u.pathname.replace(/\/ref=[^/]*$/, '');
  return u.href;
}
