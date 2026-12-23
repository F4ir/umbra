// Dutch and Belgian news sites of DPG Media: opens "Instellen" and clicks "Alles weigeren".
(async () => {
  const c = await chrome.runtime.sendMessage({ what: 'consentOn' }).catch(() => null); if (!c?.on) return;
  let step = 0, tries = 0;
  const find = id => { for (const e of document.body?.querySelectorAll(':scope > div[id], :scope > div') ?? []) { const b = e.shadowRoot?.getElementById(id) ?? null; if (b) return b; } return document.getElementById(id); };
  const timer = setInterval(() => {
    if (++tries > 150) { clearInterval(timer); return; }
    const no = find('pg-reject-btn'); if (no) { clearInterval(timer); no.click(); chrome.runtime.sendMessage({ what: 'refused' }).catch(() => {}); return; }
    const set = find('pg-configure-btn'); if (set && step !== tries && (step === 0 || tries - step > 12)) { step = tries; set.click(); }
  }, 100);
})();
