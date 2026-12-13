import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import fil from './locales/fil.json';

export type AppLocale = 'en' | 'fil';

const I18N_OPTIONS = {
  resources: {
    en: { translation: en },
    fil: { translation: fil },
  },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
};

let initPromise: Promise<unknown> | null = null;
function startInit(): Promise<unknown> {
  if (!initPromise) {
    initPromise = i18n.use(initReactI18next).init(I18N_OPTIONS);
  }
  return initPromise;
}

// Kick off i18n synchronously at module load to register react-i18next early,
// which prevents useTranslation from logging NO_I18NEXT_INSTANCE later.
startInit()
  .then(() => i18n.isInitialized)
  .catch(() => undefined);

export async function initI18n(): Promise<typeof i18n> {
  await startInit();
  return i18n;
}

export default i18n;
