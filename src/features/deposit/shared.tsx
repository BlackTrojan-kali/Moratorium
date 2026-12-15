import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { useTranslation } from '../../i18n/I18nContext';
import { DepositError } from './api';
import type { DepositDocument, Page } from './types';

function activeLang(): 'fr' | 'en' {
  return typeof document !== 'undefined' && document.documentElement.lang === 'en' ? 'en' : 'fr';
}

export const errorText = (error: unknown) =>
  error instanceof Error
    ? error.message
    : activeLang() === 'fr'
      ? 'L\'opération n\'a pas pu être effectuée.'
      : 'The operation could not be completed.';

export function useLoad<T>(
  key: string,
  load: (signal: AbortSignal) => Promise<T>,
) {
  const loader = useRef(load);
  loader.current = load;

  const [revision, setRevision] = useState(0);

  const [state, setState] = useState<{
    key: string;
    data?: T;
    loading: boolean;
    error: unknown;
  }>({
    key,
    loading: true,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();

    setState({
      key,
      loading: true,
      error: null,
    });

    loader.current(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) {
          setState({
            key,
            data,
            loading: false,
            error: null,
          });
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setState({
            key,
            loading: false,
            error,
          });
        }
      });

    return () => controller.abort();
  }, [key, revision]);

  const current =
    state.key === key
      ? state
      : {
          key,
          loading: true,
          error: null,
          data: undefined,
        };

  return {
    ...current,
    reload: () =>
      setRevision(value => value + 1),
  };
}

export function LoadState({
  loading,
  error,
  retry,
}: {
  loading: boolean;
  error: unknown;
  retry: () => void;
}) {
  const { tr } = useTranslation();

  if (loading) {
    return (
      <p className="deposit-state" role="status">
        {tr('Chargement…', 'Loading…')}
      </p>
    );
  }

  if (!error) return null;

  const message =
    error instanceof DepositError &&
    error.status === 404
      ? tr('Les informations demandées sont introuvables.', 'The requested information was not found.')
      : errorText(error);

  return (
    <div className="deposit-state" role="alert">
      <p>{message}</p>

      <button type="button" onClick={retry}>
        {tr('Réessayer', 'Try again')}
      </button>
    </div>
  );
}

export function Panel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="deposit-panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export function dateTime(value: string | null) {
  const unavailable = activeLang() === 'fr' ? 'Indisponible' : 'Unavailable';
  if (!value) return unavailable;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return unavailable;
  }

  return new Intl.DateTimeFormat(activeLang() === 'fr' ? 'fr-FR' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function money(
  value: string | null,
  currency: string,
) {
  if (
    value === null ||
    !/^\d+(\.\d+)?$/.test(value)
  ) {
    return activeLang() === 'fr' ? 'Indisponible' : 'Unavailable';
  }

  const [integer, fraction] = value.split('.');
  const sep = activeLang() === 'fr' ? '\u202f' : ',';
  const dec = activeLang() === 'fr' ? ',' : '.';

  const grouped = integer.replace(
    /\B(?=(\d{3})+(?!\d))/g,
    sep,
  );

  return `${grouped}${fraction ? `${dec}${fraction}` : ''} ${currency}`;
}

export function bytes(value: number) {
  const isFr = activeLang() === 'fr';
  return (
    new Intl.NumberFormat(isFr ? 'fr-FR' : 'en-GB').format(value) +
    (isFr ? ' octets' : ' bytes')
  );
}

export function Pager<T>({
  result,
  onPage,
}: {
  result: Page<T>;
  onPage: (page: number) => void;
}) {
  const { tr } = useTranslation();

  return (
    <nav
      className="deposit-pager"
      aria-label={tr('Pages de résultats', 'Results pages')}
    >
      <button
        type="button"
        disabled={result.page <= 1}
        onClick={() => onPage(result.page - 1)}
      >
        {tr('Précédent', 'Previous')}
      </button>

      <span>
        {result.total} {tr('enregistrements', 'records')} · {tr('Page', 'Page')} {result.page}
      </span>

      <button
        type="button"
        disabled={
          result.page * result.pageSize >=
          result.total
        }
        onClick={() => onPage(result.page + 1)}
      >
        {tr('Suivant', 'Next')}
      </button>
    </nav>
  );
}

export function DocumentsTable({
  documents,
  busy,
  onDownload,
  onRemove,
}: {
  documents: DepositDocument[];
  busy: boolean;
  onDownload: (document: DepositDocument) => void;
  onRemove?: (document: DepositDocument) => void;
}) {
  const { tr, docKindLabel } = useTranslation();

  if (!documents.length) {
    return (
      <p className="deposit-state">
        {tr('Aucun document trouvé.', 'No documents found.')}
      </p>
    );
  }

  return (
    <div className="deposit-table-scroll">
      <table>
        <caption className="deposit-sr">
          {tr('Pièces justificatives', 'Supporting documents')}
        </caption>

        <thead>
          <tr>
            <th>{tr('Fichier', 'File')}</th>
            <th>{tr('Catégorie', 'Category')}</th>
            <th>{tr('Téléversé le', 'Uploaded')}</th>
            <th>{tr('Vérification', 'Check')}</th>
            <th>{tr('Actions', 'Actions')}</th>
          </tr>
        </thead>

        <tbody>
          {documents.map(document => (
            <tr key={document.id}>
              <td>
                {document.fileName}
                <small>
                  {bytes(document.sizeBytes)}
                </small>
              </td>

              <td>{document.category ? docKindLabel(document.category) : document.categoryLabel}</td>

              <td>
                {dateTime(document.uploadedAt)}
              </td>

              <td>
                {document.scanState === 'ready'
                  ? tr('Vérifié', 'Ready')
                  : document.scanState}
                <small>
                  {document.scanMessage === 'File format checked; malware scanning is not configured.'
                    ? tr(
                        'Format vérifié ; l\'analyse antivirus n\'est pas configurée.',
                        'File format checked; malware scanning is not configured.',
                      )
                    : document.scanMessage}
                </small>
              </td>

              <td>
                <div className="deposit-actions">
                  <button
                    type="button"
                    disabled={
                      busy || !document.canDownload
                    }
                    onClick={() =>
                      onDownload(document)
                    }
                    aria-label={`${tr('Télécharger', 'Download')} ${document.fileName}`}
                  >
                    {tr('Télécharger', 'Download')}
                  </button>

                  {onRemove && (
                    <button
                      type="button"
                      disabled={
                        busy || !document.canRemove
                      }
                      title={
                        document.canRemove
                          ? undefined
                          : tr(
                              'Les documents ne peuvent être retirés que lorsque la demande est en brouillon ou retournée.',
                              'Documents can only be removed while the request is a draft or has been returned.',
                            )
                      }
                      onClick={() =>
                        onRemove(document)
                      }
                      aria-label={`${tr('Retirer', 'Remove')} ${document.fileName}`}
                    >
                      {tr('Retirer', 'Remove')}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}