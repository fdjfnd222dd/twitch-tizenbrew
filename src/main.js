// TizenBrew module entry: runs only in the top frame of samsung.tv.twitch.tv, once.
import { installPolyfills } from './polyfills.js';
import { installBackShim } from './tv-shims.js';
import { startAdblock } from './adblock.js';

if (window.top === window && window.location && window.location.hostname === 'samsung.tv.twitch.tv' && !window.__tzTwitch) {
  window.__tzTwitch = '1.0.0';
  installPolyfills();
  installBackShim();
  startAdblock();
}
