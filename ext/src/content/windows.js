// The payment and sign in windows of the browser fetch something by themselves, where the network rules cannot see it. So a page may not send those to an IP grabber.
// A page can change nearly everything this is built on, so it only uses what it took hold of before the page began, and reads each address once.
// GRABS comes from ext/lib/grab.js, filled in by the build.
(() => {
  const G = GRABS, { apply, construct, defineProperty } = Reflect, U = URL, Err = DOMException, P = Promise, reject = P.reject, exec = RegExp.prototype.exec, cut = String.prototype.slice, ITER = Symbol.iterator, from = (o, k) => Object.getOwnPropertyDescriptor(o, k).get;
  const hostname = from(U.prototype, 'hostname'), href = from(U.prototype, 'href'), base = from(Node.prototype, 'baseURI'), doc = document, name = new RegExp(G.name, 'i'), home = new RegExp(G.home, 'i'), bare = /^(\[|[0-9.]+$)/;
  const set = list => { const o = { __proto__: null }; for (const x of list) o[x] = true; return o; }, grab = set(G.list), tunnel = set(G.tunnel), has = (re, x) => apply(exec, re, [x]) !== null;
  const within = (o, h) => { if (o[h]) return true; for (let i = 0; i < h.length; i++) if (h[i] === '.' && o[apply(cut, h, [i + 1])]) return true; return false; };
  const read = x => { try { const u = new U(x, apply(base, doc, [])); return { __proto__: null, h: apply(hostname, u, []), u: apply(href, u, []) }; } catch { return null; } };
  const me = read(self.origin)?.h ?? '', isGrab = h => within(grab, h) || has(name, 'https://' + h + '/'), free = me === 'localhost' || me === '127.0.0.1' || within(tunnel, me);
  const isBad = x => { const r = read(x); if (!r || !r.h || r.h === me) return false; return isGrab(r.h) || !free && (within(tunnel, r.h) || has(bare, r.h) && !has(home, r.u)); };
  const no = () => apply(reject, P, [new Err('Error retrieving a token.', 'NetworkError')]), wrap = (o, k, f) => { try { if (typeof o?.[k] === 'function') o[k] = new Proxy(o[k], { __proto__: null, ...f }); } catch { } };
  // Goes through a list once, and gives back a list that can only say the same again.
  const once = (list, f) => { const o = { __proto__: null }; let n = 0; for (const x of list) o[n++] = f(x); return { __proto__: null, o, n, list: { [ITER]: () => { let i = 0; return { next: () => i < n ? { done: false, value: o[i++] } : { done: true, value: undefined } }; } } }; };
  const isObj = x => x !== null && (typeof x === 'object' || typeof x === 'function'), some = (l, f) => { for (let i = 0; i < l.n; i++) if (f(l.o[i])) return true; return false; };

  // An IP grabber itself may not leave anything behind that keeps the warning away the next time.
  if (me && isGrab(me)) wrap(self.ServiceWorkerContainer?.prototype, 'register', { apply: () => apply(reject, P, [new Err('The operation is insecure.', 'SecurityError')]) });

  wrap(self, 'PaymentRequest', { construct(T, a, N) {
    if (!isObj(a[0]) || !a[0][ITER]) return construct(T, a, N);
    const l = once(a[0], m => { if (!isObj(m)) return m; const s = m.supportedMethods, data = m.data, c = { __proto__: null }; if (s !== undefined) c.supportedMethods = s + ''; if (data !== undefined) c.data = data; return c; });
    if (some(l, m => isObj(m) && m.supportedMethods !== undefined && has(/:/, m.supportedMethods) && isBad(m.supportedMethods))) throw new RangeError("Failed to construct 'PaymentRequest': Invalid payment method identifier format");
    defineProperty(a, 0, { value: l.list }); return construct(T, a, N);
  } });
  try { if (self.PaymentRequest) defineProperty(PaymentRequest.prototype, 'constructor', { value: PaymentRequest, writable: true, configurable: true, enumerable: false }); } catch { }

  const ask = (T, self_, a) => {
    const o = a[0]; if (!isObj(o)) return apply(T, self_, a); let bad = false; const c = { ...o }, id = o.identity, key = o.publicKey;
    c.identity = id; c.publicKey = key;
    if (isObj(key)) { const k = c.publicKey = { ...key }, r = key.rpId, rp = key.rp; if (r !== undefined) { k.rpId = r + ''; bad ||= isBad('https://' + k.rpId); } if (isObj(rp)) { k.rp = { ...rp }; const i = rp.id; if (i !== undefined) { k.rp.id = i + ''; bad ||= isBad('https://' + k.rp.id); } } }
    if (isObj(id)) { const i = c.identity = { ...id }, p = id.providers; i.providers = p; if (isObj(p) && p[ITER]) { const l = once(p, x => { if (!isObj(x)) return x; const u = x.configURL, y = { ...x }; y.configURL = u === undefined ? u : u + ''; return y; }); bad ||= some(l, x => isObj(x) && x.configURL !== undefined && isBad(x.configURL)); i.providers = l.list; } }
    for (const k of ['identity', 'publicKey']) if (c[k] === undefined) delete c[k];
    return bad ? no() : apply(T, self_, [c]);
  };
  for (const k of ['get', 'create']) wrap(self.CredentialsContainer?.prototype, k, { apply: ask });
  for (const [o, k] of [[self.IdentityProvider, 'getUserInfo'], [self.IdentityCredential, 'disconnect']]) wrap(o, k, { apply(T, self_, a) { const x = a[0]; if (!isObj(x)) return apply(T, self_, a); const u = x.configURL, c = { ...x }; if (u !== undefined) { c.configURL = u + ''; if (isBad(c.configURL)) return no(); } return apply(T, self_, [c]); } });
})();
