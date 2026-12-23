// Runs in the page: a question for your location first goes to Umbra. The page itself notices nothing of that.
(() => {
  const G = self.Geolocation?.prototype; if (!G) return;
  // Both halves of Umbra agree on a secret name before the page starts.
  const name = 'u' + crypto.getRandomValues(new Uint32Array(4)).join(''), E = self.CustomEvent, send = self.dispatchEvent.bind(self), on = self.addEventListener.bind(self), off = self.removeEventListener.bind(self);
  const hi = () => send(new E('umbra:hi', { detail: name })); let ready = false; const wait = new Map(); let n = 0;
  on('umbra:here', hi); on(name + 'ok', () => { ready = true; off('umbra:here', hi); }, { once: true });
  on(name + 'a', e => { const [id, go] = String(e.detail).split(' '), f = wait.get(+id); wait.delete(+id); f?.(go === '1'); }); hi();
  const ask = () => new Promise(y => { if (!ready) { y(true); return; } wait.set(++n, y); send(new E(name + 'q', { detail: String(n) })); });
  const no = f => { if (typeof f !== 'function') return; const e = Object.create(self.GeolocationPositionError?.prototype ?? null, { code: { value: 1 }, message: { value: 'User denied Geolocation' } }); f(e); };
  const real = { get: G.getCurrentPosition, watch: G.watchPosition, clear: G.clearWatch }, ids = new Map(); let fake = 1e6;
  const proxy = (k, f) => { try { G[k] = new Proxy(G[k], { apply: f }); } catch { } };
  proxy('getCurrentPosition', (t, me, a) => { if (typeof a[0] !== 'function') return Reflect.apply(t, me, a); ask().then(go => { if (go) Reflect.apply(real.get, me, a); else no(a[1]); }); });
  proxy('watchPosition', (t, me, a) => { if (typeof a[0] !== 'function') return Reflect.apply(t, me, a); const id = ++fake; ids.set(id, null); ask().then(go => { if (!ids.has(id)) return; if (go) ids.set(id, Reflect.apply(real.watch, me, a)); else no(a[1]); }); return id; });
  proxy('clearWatch', (t, me, a) => { if (!ids.has(a[0])) return Reflect.apply(t, me, a); const id = ids.get(a[0]); ids.delete(a[0]); if (id !== null) Reflect.apply(real.clear, me, [id]); });
})();
