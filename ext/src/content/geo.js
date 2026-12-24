// Runs in the page: a question for your location first goes to Umbra. The page itself notices nothing of that.
// The page can replace everything the browser offers, such as String or Map. So what is needed later is put aside now, before the page starts.
(() => {
  const G = self.Geolocation?.prototype; if (!G) return;
  const { apply } = Reflect, make = Object.create, E = self.CustomEvent, detail = Object.getOwnPropertyDescriptor(E.prototype, 'detail').get, Err = self.GeolocationPositionError?.prototype ?? null;
  const send = self.dispatchEvent.bind(self), on = self.addEventListener.bind(self), off = self.removeEventListener.bind(self);
  // Both halves of Umbra agree on a secret name.
  const name = 'u' + crypto.getRandomValues(new Uint32Array(4)).join(''), wait = make(null), ids = make(null); let ready = false, n = 0, fake = 1e6;
  const hi = () => send(new E('umbra:hi', { detail: name }));
  on('umbra:here', hi); on(name + 'ok', () => { ready = true; off('umbra:here', hi); }, { once: true });
  on(name + 'a', e => { const d = apply(detail, e, []); for (const k in wait) if (d === k + ' 1' || d === k + ' 0') { const f = wait[k]; delete wait[k]; f(d === k + ' 1'); return; } }); hi();
  const ask = f => { if (!ready) { f(true); return; } wait[++n] = f; send(new E(name + 'q', { detail: '' + n })); };
  const no = f => { if (typeof f === 'function') f(make(Err, { code: { value: 1, __proto__: null }, message: { value: 'User denied Geolocation', __proto__: null }, __proto__: null })); };
  const { getCurrentPosition: get, watchPosition: watch, clearWatch: clear } = G, proxy = (k, f) => { try { G[k] = new Proxy(G[k], { apply: f }); } catch { } };
  proxy('getCurrentPosition', (t, me, a) => { if (typeof a[0] !== 'function') return apply(t, me, a); ask(go => { if (go) apply(get, me, a); else no(a[1]); }); });
  proxy('watchPosition', (t, me, a) => { if (typeof a[0] !== 'function') return apply(t, me, a); const id = ++fake; ids[id] = 0; ask(go => { if (!(id in ids)) return; if (go) ids[id] = apply(watch, me, a); else { delete ids[id]; no(a[1]); } }); return id; });
  proxy('clearWatch', (t, me, a) => { const id = +a[0]; if (!(id in ids)) return apply(t, me, a); const was = ids[id]; delete ids[id]; if (was) apply(clear, me, [was]); });
})();
