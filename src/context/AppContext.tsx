import React, { createContext, useContext, useMemo } from 'react';
import { getValidatedConfig, AppConfig } from '../config/appConfig';

type AppContextValue = {
  config: AppConfig;
};

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const value = useMemo(() => ({ config: getValidatedConfig() }), []);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
