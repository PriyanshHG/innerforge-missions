# InnerForge Missions

An offline-first mission tracker with real analytics, a command palette, undo/redo, and file-based sync — wrapped as a PWA and an Android APK.

**Red on black by default — theme and accent are yours to pick.** The default is `#E02020` on pure black; Settings → Appearance adds System/Light/Dark themes, accent swatches, and a free custom colour picker that recolours the whole app (including the animated gradient text).

## Stack

Vite · React 19 · TypeScript · Zustand · Zod · vite-plugin-pwa · Vitest · Playwright · Capacitor (Android)

## Views

- **Today** — the day's ticks, streaks and countdown
- **Missions** — grid/list of missions with filters, search and an editor sheet
- **Insights** — charts: bars, ring, calendar heat map, streaks
- **Settings** — mission window, appearance (theme, accent, reduce motion), backup/export, file sync, reset

Extras: `⌘K` / `Ctrl K` command palette, `⌘Z` / `⇧⌘Z` undo-redo, `N` new mission, `T` toggle appearance, `1–4` view switch, single-file build for running straight from disk.

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run dev` | Dev server with HMR |
| `npm run build` | Typecheck + production build to `dist/` |
| `npm run build:single` | Build + package into `release/innerforge-missions.html` (double-click, offline) |
| `npm test` | Vitest unit tests |
| `npm run e2e` | Playwright end-to-end tests |
| `npx cap sync android` | Copy the web build into the Android project |

## Android APK

The repo ships a Capacitor Android project (`android/`) and a GitHub Actions workflow (`.github/workflows/build-apk.yml`) that builds a release APK on every push to `main` — artifact: `innerforge-missions-apk`.

Local build (needs Android SDK + JDK 21):

```bash
npm run build && npx cap sync android
cd android && ./gradlew assembleRelease
# output: android/app/build/outputs/apk/release/app-release.apk
```

## Design language

Borrowed from [innerforge-money](https://github.com/PriyanshHG/innerforge-money):

- **Name & icon** — InnerForge, an anvil/forge mark, not a wallet
- **Colour** — one strong seed per theme (InnerForge red `#E02020` by default, any custom accent in Settings), everything else neutral greys
- **Type** — heavy weights (700–900), tight letter-spacing (−0.3 to −1.2)
- **Surfaces** — flat cards, 1px hairline borders, 14–18 px radii, no drop shadows
- **Canvas** — pure black with a red ambient glow and a gradient hero card

## Migrating from the original tracker

Open the old tracker, click **⬇ Backup**, then use **Restore** here. Missions, ticks, page ranges and history migrate automatically — old backups (`mission-tracker-*.json`) and stored data keep working after the rename.

## Storage

Everything stays on-device: `localStorage` for state, IndexedDB for the optional file-sync handle. No accounts, no network calls.
