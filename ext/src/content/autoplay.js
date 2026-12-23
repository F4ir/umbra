// Videos and sound only start after you clicked or pressed a key. Only runs when you turned it on.
const P = HTMLMediaElement.prototype, play = P.play, may = new WeakSet();
const okay = v => { if (may.has(v)) return true; if (navigator.userActivation?.isActive) { may.add(v); return true; } return false; };
P.play = function () { return okay(this) ? play.apply(this, arguments) : Promise.reject(new DOMException('play() failed because the user didn\'t interact with the document first.', 'NotAllowedError')); };
addEventListener('play', e => { if (e.target instanceof HTMLMediaElement && !okay(e.target)) e.target.pause(); }, true);
