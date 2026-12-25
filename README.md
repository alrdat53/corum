# Chromium Browser (Android)

A minimal Android browser built on the system Chromium WebView.

## Features
- Address bar: URLs, or typed text as a Google search
- Back / forward / reload (becomes stop while loading) / home
- Progress bar, page title, external links (tel:, mailto:, intents) handed to Android
- DevTools: enable USB debugging, then open `chrome://inspect` in desktop Chrome and attach to the page

## Build the APK with GitHub Actions
1. Push this folder to a GitHub repository (branch `main`).
2. Open the **Actions** tab, run **Build Android APK**, or push a commit.
3. Download the `chromium-browser-debug` artifact and install `app-debug.apk` on the phone
   (allow installs from unknown sources).

## Build locally
Requires JDK 17, Android SDK (API 34) and Gradle 8.9:

    gradle :app:assembleDebug

The APK is written to `app/build/outputs/apk/debug/app-debug.apk`.

## Limitations
- Single tab (the desktop version has tabs).
- Debug-signed APK only; a Play Store release needs a signing key.
