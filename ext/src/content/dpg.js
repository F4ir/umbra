// Dutch and Belgian news sites of DPG Media: opens "Instellen" and clicks "Alles weigeren".
import { tell } from './tell.js';
(async () => {
  const c = await tell({ what: 'consentOn' }); if (!c?.on) return;
  let step = 0, tries = 0;
  const find = id => { for (const e of document.body?.querySelectorAll(':scope > div[id], :scope > div') ?? []) { const b = e.shadowRoot?.getElementById(id) ?? null; if (b) return b; } return document.getElementById(id); };
  const timer = setInterval(() => {
    if (++tries > 150) { clearInterval(timer); return; }
    const no = find('pg-reject-btn'); if (no) { clearInterval(timer); no.click(); tell({ what: 'refused' }); return; }
    const set = find('pg-configure-btn'); if (set && step !== tries && (step === 0 || tries - step > 12)) { step = tries; set.click(); }
  }, 100);
})();
