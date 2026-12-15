import { Moon, Sun } from 'lucide-react';

import { usePreferences } from '../app/PreferencesContext';
import { useTranslation } from '../i18n/I18nContext';

/**
 * Compact circular icon button that toggles directly between light and dark
 * mode. Placed alongside the language switch across both workspace and public
 * headers.
 */
export function ThemeToggle() {
  const { resolvedTheme, toggleTheme } = usePreferences();
  const { t } = useTranslation();

  const isDark = resolvedTheme === 'dark';
  const label = isDark ? t('shell.switchToLight') : t('shell.switchToDark');

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => void toggleTheme()}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
    >
      {isDark ? (
        <Sun size={19} aria-hidden="true" />
      ) : (
        <Moon size={19} aria-hidden="true" />
      )}
    </button>
  );
}
