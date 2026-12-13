# Twitch (ad-free) for TizenBrew

A TizenBrew module that opens Twitch's own Samsung TV web app (`https://samsung.tv.twitch.tv/`) with live ads
swapped out or stripped. Made for older Samsung TVs such as a 2020 TU7000 (Tizen 5.5, Chromium 69).

When Twitch stitches an ad into a live playlist, the module asks for the same stream with other player types
(site on web and iOS, popout, mobile_web, embed, then autoplay at 360p), all at once and signed out (signed-in
backups carry the same ads), and plays the first clean one in that order. If none is clean, it strips the ad
segments. Your own stream request stays signed in.

The remote's Back key is re-sent as Escape, because Twitch's Samsung key handler needs the `tizen` object that
TizenBrew's mods page lacks. Play/Pause is re-sent as Play or Pause for the same reason. The ad-block code is vendored from [Riscooo/twitch-sin-anuncios](https://github.com/Riscooo/twitch-sin-anuncios)
(MIT), based on the TwitchAdSolutions approach.

## Install on the TV

1. Open TizenBrew on the TV.
2. Open the module manager and pick **Add GitHub module**.
3. Type `fdjfnd222dd/twitch-tizenbrew` and confirm.
4. Launch **Twitch (ad-free)** from TizenBrew.

## Log in

Pick **Sign In** in the app. It shows a code: on your phone, open `twitch.tv/activate`, log in and type the code.

## Develop

```
npm install
npm run build
npm run check
npm test
node test/live.cjs <live channel> 60
```

`test/live.cjs` plays the real TV app headless in Firefox (or Chrome with `MOTOR=chromium`) with a Tizen 5.5 user
agent. `TARDE=1` injects the script after page load instead of at start. `dist/userScript.js` is committed because
TizenBrew loads it straight from GitHub (via jsDelivr); ship fixes as new tags.

## License

MIT, see [LICENSE](LICENSE).
