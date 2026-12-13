// Live check: Twitch's real TV app (samsung.tv.twitch.tv) in headless Playwright with the built bundle injected.
// Ported from Riscooo/twitch-sin-anuncios pruebas/navegador.cjs (MIT, Risco).
// Usage: node test/live.cjs <channel> [seconds] [screenshot.png]
//   MOTOR=chromium  use Chrome (/usr/bin/google-chrome, or CHROME=path) instead of Firefox
//   TARDE=1         inject after the page has loaded (worse than TizenBrew, which injects at page start)
//   SIN_SCRIPT=1    no bundle (baseline)
//   PRUEBA='{"normalConAnunciosHasta":40,"soloBajaHasta":20}'  seconds from first frame (ad simulation)
const path = require('path');
const fs = require('fs');
const { firefox, chromium } = require(process.env.PLAYWRIGHT_CORE || path.join(__dirname, '../node_modules/playwright-core'));

const channel = process.argv[2] || 'kaicenat';
const seconds = +(process.argv[3] || 60);
const screenshot = process.argv[4];
const useChromium = process.env.MOTOR === 'chromium';
const BUNDLE = fs.readFileSync(path.join(__dirname, '../dist/userScript.js'), 'utf8');
const TIZEN_55_UA = 'Mozilla/5.0 (SMART-TV; LINUX; Tizen 5.5) AppleWebKit/537.36 (KHTML, like Gecko) 69.0.3497.106/5.5 TV Safari/537.36';

function chromePath() {
  const options = [process.env.CHROME, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].filter(Boolean);
  return options.find((p) => fs.existsSync(p));
}

(async () => {
  // Allow autoplay with sound, as on the TV; otherwise headless keeps the video paused and the app only jumps to live.
  const browser = useChromium
    ? await chromium.launch({ headless: true, executablePath: chromePath(), args: ['--autoplay-policy=no-user-gesture-required'] })
    : await firefox.launch({ headless: true, firefoxUserPrefs: { 'media.autoplay.default': 0, 'media.autoplay.blocking_policy': 0 } });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, userAgent: TIZEN_55_UA });
  if (process.env.PRUEBA) {
    const plan = JSON.parse(process.env.PRUEBA);
    await context.addInitScript({ content: `window.__pruebaPendiente = ${JSON.stringify(plan)};` });
  }
  // Stalls: count the video's 'waiting' events and the time from each one until it plays again.
  // Media events don't bubble, so listen in the capture phase on document (catches videos created later).
  await context.addInitScript({ content: `(() => {
    const s = window.__stalls = { waiting: 0, ms: 0, since: 0 };
    const end = () => { if (s.since) { s.ms += Date.now() - s.since; s.since = 0; } };
    document.addEventListener('waiting', () => { s.waiting++; if (!s.since) s.since = Date.now(); }, true);
    document.addEventListener('playing', end, true);
    document.addEventListener('timeupdate', (e) => { if (e.target && e.target.readyState >= 3) end(); }, true);
  })();` });
  if (!process.env.SIN_SCRIPT && !process.env.TARDE) await context.addInitScript({ content: BUNDLE });
  const page = await context.newPage();
  const messages = [];
  page.on('console', (m) => { const t = m.text(); if (t.includes('Twitch sin anuncios') || m.type() === 'error') messages.push(`${m.type()}: ${t}`.slice(0, 300)); });
  const playlists = [];
  let adsOnTheWire = 0;
  page.on('response', async (r) => {
    const u = r.url();
    if (/\.m3u8/.test(u)) {
      playlists.push(u.split('?')[0].slice(0, 90));
      try { const text = await r.text(); if (/stitched-ad|,Amazon/.test(text)) adsOnTheWire++; } catch (e) { /* ignore */ }
    }
  });
  await page.goto(`https://samsung.tv.twitch.tv/${channel}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  if (process.env.TARDE && !process.env.SIN_SCRIPT) await page.evaluate(BUNDLE);
  // The cookie notice opens with "Reject" focused: press Enter, as with the remote.
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(4000);
    const notice = await page.evaluate(() => /Cookies and Advertising|Cookies y opciones|Start Watching|Empezar a ver/.test(document.body.innerText));
    if (!notice) break;
    await page.keyboard.press('Enter');
  }
  await page.evaluate(() => {
    const p = window.__pruebaPendiente;
    if (!p) return;
    const now = Date.now();
    window.__twitchSinAnunciosPrueba = {};
    for (const k of Object.keys(p)) window.__twitchSinAnunciosPrueba[k] = now + p[k] * 1000;
  });
  const stallsAtStart = await page.evaluate(() => { const s = window.__stalls; return s ? { waiting: s.waiting, ms: s.ms + (s.since ? Date.now() - s.since : 0) } : { waiting: 0, ms: 0 }; });
  const samples = [];
  for (let i = 0; i < seconds / 5; i++) {
    await page.waitForTimeout(5000);
    const v = await page.evaluate(() => {
      const video = document.querySelector('video');
      return video ? { t: +video.currentTime.toFixed(1), paused: video.paused, w: video.videoWidth, h: video.videoHeight, ready: video.readyState, error: video.error && video.error.code } : null;
    });
    if (v) v.ad = await page.evaluate(() => /\bAd\b|Anuncio|Commercial/i.test(document.body.innerText));
    samples.push(v);
  }
  if (screenshot) await page.screenshot({ path: screenshot });
  const state = await page.evaluate(() => ({ tz: window.__tzTwitch, adblock: window.__twitchSinAnuncios }));
  const log = await page.evaluate(() => (window.__twitchSinAnunciosRegistro || []).map((x) => new Date(x.t).toISOString().slice(14, 19) + ' ' + x.m));
  const channels = await page.evaluate(() => {
    const c = window.__twitchSinAnunciosCanales || {};
    return Object.keys(c).map((k) => ({ channel: k, servidas: c[k].servidas, vistas: c[k].vistas, porFuente: c[k].porFuente, costuras: c[k].costuras, fuente: c[k].fuente }));
  });
  const stallsEnd = await page.evaluate(() => { const s = window.__stalls; return s ? { waiting: s.waiting, ms: s.ms + (s.since ? Date.now() - s.since : 0) } : { waiting: 0, ms: 0 }; });
  // Only the measured window counts (startup buffering and the cookie notice are left out).
  const stalls = { waiting: stallsEnd.waiting - stallsAtStart.waiting, seconds: +((stallsEnd.ms - stallsAtStart.ms) / 1000).toFixed(1) };
  const times = samples.filter(Boolean).map((s) => s.t);
  const advancing = times.length >= 2 && times[times.length - 1] > times[0];
  console.log(JSON.stringify({
    engine: useChromium ? 'chromium' : 'firefox', inject: process.env.SIN_SCRIPT ? 'none' : process.env.TARDE ? 'late' : 'init',
    url: page.url(), state, adsOnTheWire, stalls, samples, channels, log, messages: messages.slice(-25), playlists: [...new Set(playlists)].slice(0, 12),
  }, null, 1));
  console.log(`SUMMARY video ${advancing ? 'advancing' : 'NOT advancing'} (${times[0]} -> ${times[times.length - 1]}), ${messages.filter((m) => m.includes('[Twitch sin anuncios]')).length} [Twitch sin anuncios] log lines, ${stalls.waiting} waiting events, ${stalls.seconds}s stalled`);
  await browser.close();
  process.exit(advancing ? 0 : 2);
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
