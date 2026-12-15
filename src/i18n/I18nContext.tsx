import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { usePreferences } from '../app/PreferencesContext';
import { languages, messages, type Language, type MessageKey } from './messages';

const STATUS_LABELS: Record<string, { fr: string; en: string }> = {
  Draft: { fr: 'Brouillon', en: 'Draft' },
  'Under review': { fr: 'En instruction', en: 'Under review' },
  'Action required': { fr: 'Action requise', en: 'Action required' },
  Recommended: { fr: 'Recommandé', en: 'Recommended' },
  Approved: { fr: 'Approuvé', en: 'Approved' },
  Rejected: { fr: 'Rejeté', en: 'Rejected' },
  Active: { fr: 'Actif', en: 'Active' },
  Completed: { fr: 'Soldé', en: 'Completed' },
  Overdue: { fr: 'En retard', en: 'Overdue' },
  Defaulted: { fr: 'En défaut', en: 'Defaulted' },
  Paid: { fr: 'Payée', en: 'Paid' },
  'Partially paid': { fr: 'Partiellement payée', en: 'Partially paid' },
  Scheduled: { fr: 'Planifiée', en: 'Scheduled' },
};

const PRIORITY_LABELS: Record<string, { fr: string; en: string }> = {
  high: { fr: 'Élevée', en: 'High' },
  medium: { fr: 'Moyenne', en: 'Medium' },
  low: { fr: 'Faible', en: 'Low' },
};

const DOC_KIND_LABELS: Record<string, { fr: string; en: string }> = {
  request_letter: { fr: 'Lettre de demande signée', en: 'Signed request letter' },
  debt_statement: { fr: 'Relevé de dette CNPS', en: 'CNPS debt statement' },
  deposit_proof: { fr: 'Preuve de paiement d’acompte', en: 'Advance payment proof' },
  hardship_evidence: { fr: 'Justificatif de difficultés financières', en: 'Financial hardship evidence' },
  cps_opinion: { fr: 'Avis motivé du CPS', en: 'CPS reasoned opinion' },
  other: { fr: 'Autre pièce justificative', en: 'Other supporting document' },
};

const ROUTE_LABELS: Record<string, { fr: string; en: string }> = {
  Centre: { fr: 'Centre (CPS)', en: 'Centre (CPS)' },
  Regional: { fr: 'Direction Régionale (DR)', en: 'Regional Directorate (DR)' },
  Technical: { fr: 'Direction Technique (DT)', en: 'Technical Directorate (DT)' },
  General: { fr: 'Direction Générale (DG)', en: 'General Directorate (DG)' },
  'Non assigné': { fr: 'Non assigné', en: 'Unassigned' },
};

const ROLE_KEY_MAP: Record<string, MessageKey> = {
  employer: 'role.employer',
  agent_dt: 'role.agent_dt',
  ce_cea: 'role.ce_cea',
  s_dct: 'role.s_dct',
  dt: 'role.dt',
  dg: 'role.dg',
  cps: 'role.cps',
  administrator: 'role.administrator',
};

interface I18nValue {
  language: Language;
  locale: string;
  /** Translates a dictionary key, replacing {name} markers with supplied values. */
  t: (key: MessageKey, values?: Record<string, string | number>) => string;
  /** Bilingual helper enforcing both French and English strings at compile time. */
  tr: (fr: string, en: string) => string;
  /** Formats a whole XAF amount using the active locale. */
  formatMoney: (value: string | number | null | undefined) => string;
  /** Formats an ISO date or timestamp using the active locale. */
  formatDate: (value: string | null | undefined) => string;
  /** Formats an ISO timestamp with date and time using the active locale. */
  formatDateTime: (value: string | null | undefined) => string;
  /** Translates canonical API status values for display without altering API codes. */
  statusLabel: (status: string | null | undefined) => string;
  /** Translates priority codes (high/medium/low). */
  priorityLabel: (priority: string | null | undefined) => string;
  /** Translates document kind codes. */
  docKindLabel: (kind: string | null | undefined) => string;
  /** Translates workflow route codes. */
  routeLabel: (route: string | null | undefined) => string;
  /** Translates role codes. */
  roleLabel: (role: string | null | undefined) => string;
  /** Applies immediately across the entire site and remembers the choice. */
  setLanguage: (language: Language) => Promise<void>;
}

const I18nContext = createContext<I18nValue | null>(null);

// The browser copy lets a visitor pick a language before signing in.
const STORAGE_KEY = 'morapay.language';

function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && languages.some(item => item.value === value);
}

function storedLanguage(): Language | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return isLanguage(value) ? value : null;
  } catch {
    return null;
  }
}

/**
 * The interface language is fully reactive: changing language takes effect
 * instantly across all pages and components, synchronizes with localStorage,
 * and persists to user preferences when available.
 */
export function I18nProvider({ children }: { children: ReactNode }) {
  const { data, save } = usePreferences();

  // Active language in local state: priority to localStorage, default to 'fr'
  const [activeLanguage, setActiveLanguage] = useState<Language>(() => {
    const stored = storedLanguage();
    if (stored) return stored;
    return 'fr';
  });

  // Sync if saved preferences from server arrive and no manual browser choice was made
  useEffect(() => {
    const saved = data?.preferences?.language;
    if (isLanguage(saved) && !storedLanguage()) {
      setActiveLanguage(saved);
    }
  }, [data?.preferences?.language]);

  const language = activeLanguage;
  const locale = language === 'fr' ? 'fr-FR' : 'en-GB';

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const t = useCallback(
    (key: MessageKey, values?: Record<string, string | number>) => {
      const template =
        messages[language]?.[key] ??
        messages.fr?.[key] ??
        messages.en?.[key] ??
        String(key);

      if (!values) return template;

      return Object.entries(values).reduce(
        (text, [name, value]) =>
          text.replaceAll(`{${name}}`, String(value)),
        template,
      );
    },
    [language],
  );

  const tr = useCallback(
    (fr: string, en: string) => (language === 'fr' ? fr : en),
    [language],
  );

  const formatMoney = useCallback(
    (value: string | number | null | undefined) => {
      if (value === null || value === undefined || value === '') return '—';
      try {
        const str = String(value).trim();
        if (/^-?\d+$/.test(str)) {
          return `${BigInt(str).toLocaleString(locale)} XAF`;
        }
        const num = Number(str);
        if (Number.isFinite(num)) {
          return `${num.toLocaleString(locale)} XAF`;
        }
        return `${str} XAF`;
      } catch {
        return '—';
      }
    },
    [locale],
  );

  const formatDate = useCallback(
    (value: string | null | undefined) => {
      if (!value) return '—';
      const parsed = new Date(value.length === 10 ? `${value}T00:00:00Z` : value);
      if (Number.isNaN(parsed.getTime())) return value;
      return parsed.toLocaleDateString(locale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    },
    [locale],
  );

  const formatDateTime = useCallback(
    (value: string | null | undefined) => {
      if (!value) return '—';
      const parsed = new Date(value);
      if (Number.isNaN(parsed.getTime())) return value;
      return parsed.toLocaleString(locale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    },
    [locale],
  );

  const statusLabel = useCallback(
    (status: string | null | undefined) => {
      if (!status) return '—';
      return STATUS_LABELS[status]?.[language] ?? status;
    },
    [language],
  );

  const priorityLabel = useCallback(
    (priority: string | null | undefined) => {
      if (!priority) return '—';
      return PRIORITY_LABELS[priority.toLowerCase()]?.[language] ?? priority;
    },
    [language],
  );

  const docKindLabel = useCallback(
    (kind: string | null | undefined) => {
      if (!kind) return '—';
      return DOC_KIND_LABELS[kind]?.[language] ?? kind.replaceAll('_', ' ');
    },
    [language],
  );

  const routeLabel = useCallback(
    (route: string | null | undefined) => {
      if (!route) return language === 'fr' ? 'Non assigné' : 'Unassigned';
      return ROUTE_LABELS[route]?.[language] ?? route;
    },
    [language],
  );

  const roleLabel = useCallback(
    (role: string | null | undefined) => {
      if (!role) return '—';
      const key = ROLE_KEY_MAP[role];
      return key ? t(key) : role;
    },
    [t],
  );

  const setLanguage = useCallback(
    async (next: Language) => {
      // 1. Immediate UI reactivity
      setActiveLanguage(next);

      // 2. Immediate local storage persistence
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Not fatal
      }

      document.documentElement.lang = next;

      // 3. Optional remote preference sync
      if (!data) return;

      try {
        await save({
          section: 'preferences',
          values: { ...data.preferences, language: next },
        });
      } catch {
        // Preference saving to remote profile should not break immediate UI translation
      }
    },
    [data, save],
  );

  const value = useMemo(
    () => ({
      language,
      locale,
      t,
      tr,
      formatMoney,
      formatDate,
      formatDateTime,
      statusLabel,
      priorityLabel,
      docKindLabel,
      routeLabel,
      roleLabel,
      setLanguage,
    }),
    [
      language,
      locale,
      t,
      tr,
      formatMoney,
      formatDate,
      formatDateTime,
      statusLabel,
      priorityLabel,
      docKindLabel,
      routeLabel,
      roleLabel,
      setLanguage,
    ],
  );

  return (
    <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
  );
}

export function useTranslation() {
  const value = useContext(I18nContext);

  if (!value) {
    throw new Error('I18nProvider is required');
  }

  return value;
}
