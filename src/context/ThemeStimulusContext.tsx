import React, { createContext, useContext, useEffect, useState } from 'react';
import type { StimulusMode, ThemeMode } from '@/types/lichee';
import { supabase } from '@/lib/supabase';

interface ThemeStimulusContextValue {
  theme: ThemeMode;
  stimulusMode: StimulusMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setStimulusMode: (mode: StimulusMode) => void;
}

const STORAGE_THEME_KEY = 'lichee:theme';
const STORAGE_STIMULUS_KEY = 'lichee:stimulus_mode';

const ThemeStimulusContext = createContext<ThemeStimulusContextValue | undefined>(undefined);

export function ThemeStimulusProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });

  const [stimulusMode, setStimulusState] = useState<StimulusMode>(() => {
    const saved = localStorage.getItem(STORAGE_STIMULUS_KEY);
    if (saved === 'low_stimulus' || saved === 'quick_action' || saved === 'normal') {
      return saved;
    }
    return 'normal';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.classList.toggle('dark', theme === 'dark');
    localStorage.setItem(STORAGE_THEME_KEY, theme);

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0B0D0E' : '#F8F9FA');
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-stimulus', stimulusMode);
    localStorage.setItem(STORAGE_STIMULUS_KEY, stimulusMode);
  }, [stimulusMode]);

  const syncPreferenceToSupabase = async (patch: { theme?: ThemeMode; stimulus_mode?: StimulusMode }) => {
    if (!supabase) return;
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    await supabase.from('user_preferences').update(patch).eq('user_id', data.user.id);
  };

  const setTheme = (next: ThemeMode) => {
    setThemeState(next);
    void syncPreferenceToSupabase({ theme: next });
  };

  const toggleTheme = () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
  };

  const setStimulusMode = (next: StimulusMode) => {
    setStimulusState(next);
    void syncPreferenceToSupabase({ stimulus_mode: next });
  };

  return (
    <ThemeStimulusContext.Provider
      value={{ theme, stimulusMode, setTheme, toggleTheme, setStimulusMode }}
    >
      {children}
    </ThemeStimulusContext.Provider>
  );
}

export function useThemeStimulus() {
  const ctx = useContext(ThemeStimulusContext);
  if (!ctx) {
    throw new Error('useThemeStimulus must be used within ThemeStimulusProvider');
  }
  return ctx;
}
