import React, { createContext, useCallback, useContext, useState } from 'react';
import { onAuthStateChanged, reload } from '@react-native-firebase/auth';
import type { AppLocale } from '../i18n';
import { initI18n } from '../i18n';
import { initializeFirebase } from '../services/firebase';

export type AuthState =
  | { status: 'idle' }
  | { status: 'signedIn'; uid: string; email: string | null }
  | { status: 'unverified'; uid: string; email: string | null }
  | { status: 'signedOut' };

type AuthContextValue = {
  auth: AuthState;
  locale: AppLocale;
  setLocale: (locale: AppLocale) => void;
  refreshAuth: () => Promise<boolean>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// Guard i18n init so the expensive async promise isn't repeated across renders
// or re-mounts. i18n is already started at module load in ../i18n; this just
// ensures the react-i18next integration is registered before first paint.
let i18nInitialized = false;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState>({ status: 'idle' });
  const [locale, setLocaleState] = useState<AppLocale>('en');

  React.useEffect(() => {
    if (!i18nInitialized) {
      i18nInitialized = true;
      // initI18n() is idempotent — it resolves the promise already started in
      // ./src/i18n at module load rather than re-initializing i18next.
      initI18n().catch(() => undefined);
    }

    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    try {
      const { auth: firebaseAuth } = initializeFirebase();
      unsubscribe = onAuthStateChanged(firebaseAuth, (user) => {
        if (cancelled) return;
        if (!user) {
          setAuth({ status: 'signedOut' });
        } else if (!user.emailVerified) {
          setAuth({ status: 'unverified', uid: user.uid, email: user.email });
        } else {
          setAuth({ status: 'signedIn', uid: user.uid, email: user.email });
        }
      });
    } catch {
      Promise.resolve().then(() => {
        if (!cancelled) setAuth({ status: 'signedOut' });
      });
    }

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const refreshAuth = useCallback(async (): Promise<boolean> => {
    try {
      const { auth: firebaseAuth } = initializeFirebase();
      const user = firebaseAuth.currentUser;
      if (!user) {
        setAuth({ status: 'signedOut' });
        return false;
      }
      await reload(user);
      const refreshed = firebaseAuth.currentUser;
      if (refreshed && refreshed.emailVerified) {
        setAuth({ status: 'signedIn', uid: refreshed.uid, email: refreshed.email });
        return true;
      }
      if (refreshed) {
        setAuth({ status: 'unverified', uid: refreshed.uid, email: refreshed.email });
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const setLocale = useCallback((next: AppLocale) => {
    setLocaleState(next);
    import('../i18n').then(({ default: i18n }) => {
      i18n.changeLanguage(next).catch(() => undefined);
    });
  }, []);

  return (
    <AuthContext.Provider value={{ auth, locale, setLocale, refreshAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
