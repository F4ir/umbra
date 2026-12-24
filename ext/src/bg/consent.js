// Answers the cookie banner script (DuckDuckGo autoconsent): always "no".
import { inList, hostOf, isOn } from '../../lib/shared.js';
import { snippets } from '../../../build/vendor/autoconsent/lib/eval-snippets.ts';
import { filterCompactRules } from '../../../build/vendor/autoconsent/lib/encoding.ts';
import { api } from '../../lib/shared.js';
import { data, getCfg } from './state.js';
import { count, tab } from './tabs.js';
const send = (s, m) => api.tabs.sendMessage(s.tab.id, m, { frameId: s.frameId }).catch(() => {});
const done = new Map();
export const isConsent = m => typeof m?.type === 'string' && !m.what;
export async function consent(m, s) {
  if (!s.tab) return;
  if (m.type === 'init') {
    const c = await getCfg();
    if (!isOn(c) || !c.cookies || inList(hostOf(s.tab.url ?? ''), [...c.off, ...c.soft])) return;
    return send(s, { type: 'initResp', config: { enabled: true, autoAction: 'optOut', disabledCmps: [], enablePrehide: true, enableCosmeticRules: true, enableGeneratedRules: true, detectRetries: 30, isMainWorld: false, prehideTimeout: 2000, enableHeuristicDetection: true, enablePopupMutationObserver: true, visualTest: false, logs: { lifecycle: false, rulesteps: false, detectionsteps: false, evals: false, errors: false, messages: false, waits: false }, performanceLoggingEnabled: false, heuristicPopupSearchTimeout: 100, detectionBatchSize: 20, enableHeuristicHitTest: true, heuristicMode: 'reject', detectMultipleCmps: true }, rules: { autoconsent: [], compact: filterCompactRules(await data('data/consent.json'), { url: s.url ?? '', mainFrame: s.frameId === 0 }) } });
  }
  if (m.type === 'eval') {
    const fn = snippets[m.snippetId]; let result = false;
    if (fn) try { const r = await api.scripting.executeScript({ target: { tabId: s.tab.id, frameIds: [s.frameId] }, world: 'MAIN', func: fn }); result = r[0]?.result; } catch { }
    return send(s, { id: m.id, type: 'evalResp', result: !!result });
  }
  if (m.type === 'optOutResult' && m.result) refused(s);
}
// Once per page, also when a notice sits in more than one frame.
export async function refused(s) {
  const key = s.tab.id + '|' + hostOf(s.tab.url ?? ''); if (Date.now() - (done.get(key) ?? 0) < 20000) return;
  if (done.size > 200) done.clear(); done.set(key, Date.now());
  count('c'); const t = await tab(s.tab.id); if (t) t.cookie++;
}
