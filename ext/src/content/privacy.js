// Tells sites "do not sell or share my data" (Global Privacy Control).
try { Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true, configurable: true, enumerable: true }); } catch { }
