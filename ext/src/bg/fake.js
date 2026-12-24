// Stops you before you type a password on a site that pretends to be another one, see lib/fake.js.
import { api, hostOf, inList, isOn } from '../../lib/shared.js';
import { fake } from '../../lib/fake.js';
import { allowed } from './rules.js';
import { getCfg } from './state.js';
// Only once the site opens: what a rule already stopped, such as an IP grabber, keeps its own warning. And only at this one moment, otherwise the fake site can stay behind in your history and "back" brings you there again.
export const watchFake = () => api.webNavigation.onCommitted.addListener(async d => {
  // A page the browser prepares behind your back is not the one you are looking at.
  if (d.frameId || d.documentLifecycle === 'prerender') return;
  const host = hostOf(d.url); if (!host || !fake(host)) return;
  const c = await getCfg(); if (!c.fake || !isOn(c) || inList(host, [...c.off, ...c.soft, ...c.fakeOk, ...c.grabOk]) || await allowed(host, d.tabId)) return;
  const to = chrome.runtime.getURL('blocked.html') + '?fake#' + d.url;
  // The warning takes the place of the page.
  const [r] = await api.scripting.executeScript({ target: { tabId: d.tabId }, injectImmediately: true, args: [to, host], func: (to, host) => { if (location.hostname.replace(/\.$/, '') === host) location.replace(to); return 1; } }).catch(() => []);
  // A page can hold that back. Then the browser itself does it, and no page can stop that.
  for (const ms of r ? [400, 800, 1500] : [0]) { await new Promise(y => setTimeout(y, ms)); const x = await api.tabs.get(d.tabId).catch(() => null); if (!x || hostOf(x.url ?? '') !== host || await allowed(host, d.tabId)) return; await api.tabs.update(d.tabId, { url: to }).catch(() => {}); }
});
