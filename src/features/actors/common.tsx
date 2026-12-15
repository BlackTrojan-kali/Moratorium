import { useEffect, useRef, useState, type ReactNode } from 'react';
import { api } from '../../app/api';
import { useTranslation } from '../../i18n/I18nContext';
import '../../styles/actors.css';

export function useData<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setData(null);
    setError('');
    void api<T>(path)
      .then((v) => {
        if (live) setData(v);
      })
      .catch((e) => {
        if (live) setError(e.message);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [path, revision]);

  return { data, error, loading, reload: () => setRevision((v) => v + 1) };
}

export function useWrite(reload: () => void) {
  const { tr } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [stale, setStale] = useState(false);
  const lock = useRef(false);

  async function write(path: string, body: unknown) {
    if (lock.current || stale) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await api(path, body);
      setMessage(tr('Enregistré.', 'Saved.'));
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : tr('Impossible d’enregistrer.', 'Unable to save.'));
      setStale(true);
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }

  return {
    write,
    busy,
    disabled: busy || stale,
    feedback: (
      <>
        {message && <p role="status">{message}</p>}
        {error && <p role="alert">{error}</p>}
        {stale && (
          <button
            type="button"
            onClick={() => {
              setStale(false);
              setError('');
              reload();
            }}
          >
            {tr('Recharger les données avant de réessayer', 'Reload saved data before retrying')}
          </button>
        )}
      </>
    ),
  };
}

export function Frame({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="actor-page">
      <header className="page-header">
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </header>
      {children}
    </div>
  );
}

export function Load({
  state,
}: {
  state: { loading: boolean; error: string; reload: () => void };
}) {
  const { tr } = useTranslation();
  return state.loading ? (
    <p role="status">{tr('Chargement…', 'Loading…')}</p>
  ) : state.error ? (
    <p role="alert">
      {state.error}{' '}
      <button type="button" onClick={state.reload}>
        {tr('Réessayer', 'Retry')}
      </button>
    </p>
  ) : null;
}

export function money(v: string | null | undefined) {
  if (v == null || v === '') return '—';
  const locale =
    typeof document !== 'undefined' && document.documentElement.lang === 'en'
      ? 'en-GB'
      : 'fr-FR';
  try {
    return `${BigInt(v).toLocaleString(locale)} XAF`;
  } catch {
    return '—';
  }
}

export function Pager({
  page,
  total,
  onPage,
}: {
  page: number;
  total: number;
  onPage: (n: number) => void;
}) {
  const { tr } = useTranslation();
  return (
    <div className="actor-actions">
      <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        {tr('Précédent', 'Previous')}
      </button>
      <span>
        {tr(`Page ${page} · ${total} dossier(s)`, `Page ${page} · ${total} records`)}
      </span>
      <button type="button" disabled={page * 50 >= total} onClick={() => onPage(page + 1)}>
        {tr('Suivant', 'Next')}
      </button>
    </div>
  );
}
