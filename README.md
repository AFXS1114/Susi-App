# Susi

**Susi** (Filipino for "key") — a landlord room-rental management app for small landlords (4–20 rooms). Track rooms, tenants, leases, meter readings, bills, and payments, with one-tap receipts and reminders.

- **Client:** Expo (React Native) + TypeScript + React Native Firebase, development build, **Android first**.
- **Backend:** Firebase (project `susi-db-ca29f`). No custom API server — **Firestore Security Rules are the server-side security boundary**.
- **Offline-first:** Firestore on-device cache; money events are append-only, idempotent documents.

## Repository layout

```
/                  Expo app root (no subfolders by design)
  App.tsx          Root component; APP_NAME is the single product-name source
  src/
    config/        Startup config validation (fails loudly)
    context/       App + Auth providers
    contracts/     Domain entities, repository interfaces, View props (0A.4)
    i18n/          en/fil translation tables
    theme/         Design tokens (Section 7)
    services/      Firebase bootstrap + emulator wiring
  firebase.json  Firebase CLI config (emulator ports)
  firebase/
    firestore.rules / storage.rules / firestore.indexes.json
    tests/         Rules test suite (run against the Emulator Suite)
  tests/           Unit tests (bill math, status logic)
  .claude/agents/  Subagent definitions (Builder, UI Designer, Tester)
```

## Prerequisites (Windows 11 / PowerShell)

| Tool                 | Required version                                                                       | Check                        |
| -------------------- | -------------------------------------------------------------------------------------- | ---------------------------- |
| Node.js              | 22.x                                                                                   | `node --version`             |
| JDK                  | **21+** (Firebase Emulator Suite / firebase-tools; Android Studio's bundled JBR works) | `java -version`              |
| Android Studio / SDK | API 34+, build-tools                                                                   | Android Studio → SDK Manager |
| adb                  | any recent                                                                             | `adb --version`              |

> `firebase-tools` v15 requires Java 21 or newer. On a machine whose
> `java` is 17, point `JAVA_HOME` at Android Studio's bundled JBR:
> `C:\Program Files\Android\Android Studio\jbr`.

## Setup

```powershell
npm install
npm run expo-doctor
```

The real `google-services.json` must sit in the repo root for Android builds;
it is **gitignored** — copy `google-services.example.json` as the template for
EAS builds. The Android API key inside must be restricted in Google Cloud
Console to package `com.AFXS.susi` + your signing SHA-1s.

## Running the app (dev, against emulators)

```powershell
# Terminal 1 - start Auth + Firestore emulators (project susi-db-ca29f)
npx firebase emulators:start --only auth,firestore

# Terminal 2 - start the app
npx expo start
```

The dev build uses `useFirebaseEmulators()` (see `src/services/firebase.ts`) so
local development **never touches the production Firebase project**.

## Tests

```powershell
# Unit tests (bill computation, status logic)
npm test

# Security Rules tests (requires emulators; runs the whole spec-10 suite)
npm run emulators:up

# Storage rules compile gate (pushes storage.rules to the storage emulator)
npm run test:storage-rules

# Lint / format
npm run lint
npm run format
```

## Firebase console checklist (owner action items, Section 8)

- [ ] Enable Email/Password auth
- [ ] Enable email-enumeration protection
- [ ] Set password policy (min length)
- [ ] Restrict the Android API key (package + SHA-1)
- [ ] Create Firestore, choose region (cannot change later — recommend `asia-southeast1`)
- [ ] Enable App Check (Play Integrity) once stable

## Build phases

See `landlord-app-ai-agent-prompt.md` Section 11. P0 (this commit):
foundation, global-deny rules, rules test harness, theme tokens, i18n,
contracts, subagent definitions.
