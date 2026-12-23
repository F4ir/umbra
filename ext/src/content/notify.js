// Sites may only ask to send notifications after a click. Asking out of nowhere is answered with "no".
(() => {
  const real = self.Notification?.requestPermission; if (!real) return;
  const fake = new Proxy(real, { apply(t, me, args) {
    if (Notification.permission !== 'default' || navigator.userActivation?.isActive) return Reflect.apply(t, me, args);
    if (typeof args[0] === 'function') args[0]('denied');
    return Promise.resolve('denied');
  } });
  try { Notification.requestPermission = fake; } catch { }
  const sub = self.PushManager?.prototype?.subscribe;
  if (sub) PushManager.prototype.subscribe = new Proxy(sub, { apply(t, me, args) {
    if (Notification.permission !== 'default' || navigator.userActivation?.isActive) return Reflect.apply(t, me, args);
    return Promise.reject(new DOMException('Registration failed - permission denied', 'NotAllowedError'));
  } });
})();
