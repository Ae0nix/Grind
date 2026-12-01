import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { ThemePreference } from '../models/entities';
import {
  darkColors,
  lightColors,
  ThemeColors,
} from '../../shared/theme/tokens';
import { AppContainer, createAppContainer } from './container';

interface AppContextValue {
  container: AppContainer;
  colors: ThemeColors;
  isDark: boolean;
  themePreference: ThemePreference;
  setThemePreference: (pref: ThemePreference) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [container, setContainer] = useState<AppContainer | null>(null);
  const [initError, setInitError] = useState<string | null>(null);
  const [themePreference, setThemePreference] =
    useState<ThemePreference>('system');

  useEffect(() => {
    let active = true;
    createAppContainer()
      .then((c) => {
        if (active) setContainer(c);
      })
      .catch((err) => {
        if (active) {
          setInitError(
            err instanceof Error ? err.message : 'Errore avvio database'
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const isDark =
    themePreference === 'dark' ||
    (themePreference === 'system' && systemScheme === 'dark');
  const colors = isDark ? darkColors : lightColors;

  if (initError) {
    return null;
  }

  if (!container) {
    return null;
  }

  return (
    <AppContext.Provider
      value={{
        container,
        colors,
        isDark,
        themePreference,
        setThemePreference,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp deve essere usato dentro AppProvider');
  }
  return ctx;
}
