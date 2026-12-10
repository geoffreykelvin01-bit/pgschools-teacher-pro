# Android app file (APK / AAB) and Google Play

The web app is already installable. This turns the same app into an Android file you can share on WhatsApp or list on Google Play. It is a Trusted Web Activity: it opens your live site in a full-screen shell, so every deploy updates the app for everyone with no new release.

This could not be built where the app was written (the Android build tools cannot be downloaded there). Do it once on your own computer.

## Easiest: PWABuilder (no installs)
1. Deploy the app to its final HTTPS address.
2. Open https://www.pwabuilder.com, paste the address, press Start.
3. Choose **Package for stores, Android**. Set package id `com.pgschools.teacherpro`, then download the zip.
4. It contains `app-release-signed.apk` (share on WhatsApp) and an `.aab` (for Google Play), a `signing.keystore` and `signing-key-info.txt`. **Keep the keystore and its passwords safe. You cannot update the Play listing without them.**
5. Copy the SHA-256 fingerprint from `assetlinks.json` in the zip into `public/.well-known/assetlinks.json`, deploy again, and check that `https://YOUR-DOMAIN/.well-known/assetlinks.json` opens in a browser. Without this step the app shows an address bar at the top.

## Or: Bubblewrap on your computer (needs Node 18+ and Java)
1. `npm i -g @bubblewrap/cli`
2. Replace `YOUR-DOMAIN.example` in `twa-manifest.json`, then run `bubblewrap init --manifest https://YOUR-DOMAIN/manifest.webmanifest` (it offers to install the Android tools) and `bubblewrap build`.
3. Run `bubblewrap fingerprint` and put the SHA-256 in `public/.well-known/assetlinks.json`. Deploy again.

## Google Play
A Play developer account costs a one-time fee of USD 25. Upload the `.aab`, add screenshots (the demo on the start page is a good source), a short description, and the privacy policy address `https://YOUR-DOMAIN/privacy.html`. The privacy notice is marked as a draft: have it checked before a public launch.
