import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';

const ThemeContext = createContext(null);
const THEME_KEY = 'pet_theme';

const resolveTheme = (pref, systemDark) => {
  if (pref === 'system') return systemDark ? 'dark' : 'light';
  return pref;
};

export function ThemeProvider({ children }) {
  const [pref, setPref] = useState(() => localStorage.getItem(THEME_KEY) || 'light');
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  const theme = resolveTheme(pref, systemDark);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const setTheme = useCallback((next) => {
    const allowed = ['light', 'dark', 'system'];
    const value = allowed.includes(next) ? next : 'light';
    setPref(value);
    localStorage.setItem(THEME_KEY, value);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  const value = useMemo(() => ({ theme, pref, setTheme, toggleTheme }), [theme, pref, setTheme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
