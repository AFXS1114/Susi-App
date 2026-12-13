/**
 * Firebase bootstrap (P0).
 *
 * - `initializeFirebase()` verifies the native SDK is present at startup and
 *   fails loudly if it is not (spec P0, Rule 1).
 * - `useFirebaseEmulators()` points Auth and Firestore at the local Emulator
 *   Suite so dev builds never talk to the production project. Emulator host
 *   for Android is 10.0.2.2 (the emulator's view of the host loopback).
 *
 * No secrets in source: the Firebase client config is bundled at build time
 * from google-services.json (restricted Android key + SHA-1). It is never
 * read here and never logged (spec Rules 1, 5).
 *
 * React Native Firebase v27 exposes a **modular API only** (no default
 * namespace export): the default app is auto-initialized from
 * google-services.json at launch, and services are obtained through the
 * `get*` getters.
 */
import { getApp } from '@react-native-firebase/app';
import type { FirebaseApp } from '@react-native-firebase/app';
import { getAuth, connectAuthEmulator } from '@react-native-firebase/auth';
import type { Auth } from '@react-native-firebase/auth';
import { getFirestore, connectFirestoreEmulator } from '@react-native-firebase/firestore';
import type { Firestore } from '@react-native-firebase/firestore';

export interface FirebaseServices {
  app: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
}

/** Host-side address of the Firebase Emulator Suite as seen from an Android device. */
export const EMULATOR_HOST = '10.0.2.2';
export const AUTH_EMULATOR_PORT = 9099;
export const FIRESTORE_EMULATOR_PORT = 8080;

let initialized = false;

export function initializeFirebase(): FirebaseServices {
  const app = getApp();
  if (!app) {
    // Fail loudly at startup (Rule 1). Generic message; no config values.
    throw new Error('Susi: Firebase could not initialize on this build.');
  }
  initialized = true;
  return { app, auth: getAuth(app), firestore: getFirestore(app) };
}

export function useFirebaseEmulators(): void {
  const app = getApp();
  // Auth emulator (dev builds only; passed via `firebase emulators` +
  // App Check debug token where App Check is enabled).
  connectAuthEmulator(getAuth(app), `${EMULATOR_HOST}:${AUTH_EMULATOR_PORT}`, {
    disableWarnings: true,
  });
  connectFirestoreEmulator(getFirestore(app), EMULATOR_HOST, FIRESTORE_EMULATOR_PORT);
  initialized = true;
}

export function isFirebaseInitialized(): boolean {
  return initialized;
}
