// Back key: without the tizen object the app may not see the remote's Return key (keyCode 10009),
// so re-send it as the GoBack key the app understands.
export function installBackShim() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  if (window.tizen) return;
  document.addEventListener('keydown', function (e) {
    if (e.keyCode !== 10009) return;
    var target = e.target || document;
    target.dispatchEvent(new KeyboardEvent('keydown', { key: 'GoBack', bubbles: true, cancelable: true }));
  }, true);
}
