/**
 * Single source of truth for the product name (spec Section 2).
 * App title, splash, login, receipts, and notifications all use this.
 */
export const APP_NAME = 'Susi';

export type AppConfig =
  { ok: true; appName: string } | { ok: false; appName: string; reason: string };

/**
 * Startup config validation (spec P0: fail loudly at startup if the runtime
 * environment is not coherent). The Firebase client config is bundled at build
 * time from google-services.json, so there is no client-side secret to validate
 * here; we verify the app identity and report a safe, generic reason on failure
 * (no config values are ever leaked into the message — spec Rule 5/6).
 */
export function getValidatedConfig(): AppConfig {
  if (typeof APP_NAME !== 'string' || APP_NAME.trim().length === 0) {
    return { ok: false, appName: 'Susi', reason: 'invalid_app_name' };
  }
  return { ok: true, appName: APP_NAME };
}

/**
 * React hook wrapper so screens can call `useAppConfig()` from context files.
 */
export function useAppConfig(): AppConfig {
  return getValidatedConfig();
}
