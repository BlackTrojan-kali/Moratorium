import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { useAuth } from './AuthContext';

import {
  getAccountSettings,
  updateAccountSettings,
} from '../features/settings/api';

import type {
  AccountSettings,
  SettingsUpdate,
} from '../features/settings/api';

import '../styles/settings.css';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const THEME_STORAGE_KEY = 'morapay.theme';

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system';
}

function readStoredTheme(): ThemeMode | null {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemeMode(value) ? value : null;
  } catch {
    return null;
  }
}

function writeStoredTheme(mode: ThemeMode) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Storage may be unavailable in restricted contexts.
  }
}

function resolveThemeMode(mode: ThemeMode): ResolvedTheme {
  if (mode === 'dark') return 'dark';
  if (mode === 'light') return 'light';
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

interface PreferencesContextValue {
  data: AccountSettings | null;
  loading: boolean;
  saving: boolean;
  error: string;
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemeMode) => Promise<void>;
  toggleTheme: () => Promise<void>;
  reload: () => void;
  save: (update: SettingsUpdate) => Promise<void>;
}

const PreferencesContext =
  createContext<PreferencesContextValue | null>(null);

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Unable to load your settings.';
}

export function PreferencesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = useAuth();

  const [theme, setThemeState] = useState<ThemeMode>(
    () => readStoredTheme() ?? 'system',
  );
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(
    () => resolveThemeMode(readStoredTheme() ?? 'system'),
  );

  // Keep documentElement[data-theme] synchronized immediately and react to OS changes.
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    function applyTheme() {
      const nextResolved: ResolvedTheme =
        theme === 'dark' || (theme === 'system' && media.matches)
          ? 'dark'
          : 'light';
      root.dataset.theme = nextResolved;
      setResolvedTheme(nextResolved);
    }

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => {
      media.removeEventListener('change', applyTheme);
    };
  }, [theme]);

  return (
    <PreferencesSession
      key={user?.id ?? 'signed-out'}
      theme={theme}
      resolvedTheme={resolvedTheme}
      onThemeChange={setThemeState}
    >
      {children}
    </PreferencesSession>
  );
}

function PreferencesSession({
  children,
  theme,
  resolvedTheme,
  onThemeChange,
}: {
  children: ReactNode;
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  onThemeChange: (next: ThemeMode) => void;
}) {
  const { user } = useAuth();

  const [data, setData] =
    useState<AccountSettings | null>(null);

  const [loading, setLoading] = useState(Boolean(user));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  const lock = useRef(false);

  useEffect(() => {
    if (!user) return;

    let active = true;

    setLoading(true);
    setError('');

    getAccountSettings()
      .then(result => {
        if (!active) return;
        setData(result);
        // If no explicit browser preference is stored yet, adopt the account theme.
        const remoteTheme = result.preferences?.theme;
        if (isThemeMode(remoteTheme) && !readStoredTheme()) {
          onThemeChange(remoteTheme);
        }
      })
      .catch(caught => {
        if (active) setError(errorMessage(caught));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id, revision, onThemeChange]);

  const save = useCallback(
    async (update: SettingsUpdate) => {
      if (!data) {
        throw new Error('Load your settings before saving.');
      }

      if (lock.current) {
        throw new Error('A settings change is already being saved.');
      }

      lock.current = true;
      setSaving(true);

      try {
        const result = await updateAccountSettings(
          update,
          data.version,
          data.csrfToken,
        );

        setData(result);

        if (update.section === 'preferences' && isThemeMode(update.values.theme)) {
          writeStoredTheme(update.values.theme);
          onThemeChange(update.values.theme);
        }
      } finally {
        lock.current = false;
        setSaving(false);
      }
    },
    [data, onThemeChange],
  );

  const setTheme = useCallback(
    async (next: ThemeMode) => {
      // 1. Instant UI update + localStorage persistence (works signed-out and signed-in)
      onThemeChange(next);
      writeStoredTheme(next);
      document.documentElement.dataset.theme = resolveThemeMode(next);

      // 2. Silent remote sync when signed in and no other settings write is in progress
      if (!data || lock.current) return;

      try {
        await save({
          section: 'preferences',
          values: { ...data.preferences, theme: next },
        });
      } catch {
        // Remote sync failure must never block instant visual theme switching.
      }
    },
    [data, onThemeChange, save],
  );

  const toggleTheme = useCallback(async () => {
    const next: ThemeMode = resolvedTheme === 'dark' ? 'light' : 'dark';
    await setTheme(next);
  }, [resolvedTheme, setTheme]);

  return (
    <PreferencesContext.Provider
      value={{
        data,
        loading,
        saving,
        error,
        theme,
        resolvedTheme,
        setTheme,
        toggleTheme,
        reload: () => {
          if (!lock.current) {
            setRevision(value => value + 1);
          }
        },
        save,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const context = useContext(PreferencesContext);

  if (!context) {
    throw new Error('PreferencesProvider is required.');
  }

  return context;
}
