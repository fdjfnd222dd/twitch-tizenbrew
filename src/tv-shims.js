// Remote keys. Twitch's Samsung key hook reads Back (and the media keys) only through
// tizen.tvinputdevice.getKey(), and TizenBrew's mods page has no window.tizen, so it bails out.
// Its generic hook still maps key "Escape" / keyCode 27 to "back" on keydown, and dialogs close on
// Escape keyup, so the remote's Return key (keyCode 10009) is re-sent as Escape (keydown and keyup).
// MediaPlayPause (10252) has no handler there either; it is re-sent as PlayTV (415) or PauseTV (19),
// which the generic hook does read.
var BACK = 10009;
var PLAY_PAUSE = 10252;

function synthetic(type, key, keyCode) {
  var ev = new KeyboardEvent(type, { key: key, code: key, bubbles: true, cancelable: true });
  // Chromium 69 ignores keyCode/which in the init dict.
  Object.defineProperty(ev, 'keyCode', { get: function () { return keyCode; } });
  Object.defineProperty(ev, 'which', { get: function () { return keyCode; } });
  return ev;
}

function videoPlaying() {
  var v = document.querySelector && document.querySelector('video');
  return !!(v && !v.paused && !v.ended);
}

export function installBackShim() {
  if (typeof document === 'undefined' || typeof window === 'undefined' || !window.addEventListener) return;
  if (window.__tzKeyShim) return;
  window.__tzKeyShim = true;
  var busy = false;
  function onKey(e) {
    if (busy) return;
    if (e.keyCode !== BACK && e.keyCode !== PLAY_PAUSE) return;
    if (window.tizen && window.tizen.tvinputdevice) return; // the app's own Samsung hook works
    var out;
    if (e.keyCode === BACK) out = synthetic(e.type, 'Escape', 27);
    else if (e.type === 'keydown') out = videoPlaying() ? synthetic('keydown', 'PauseTV', 19) : synthetic('keydown', 'PlayTV', 415);
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
    busy = true;
    try {
      (document.activeElement || document).dispatchEvent(out);
    } finally {
      busy = false;
    }
  }
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onKey, true);
}
