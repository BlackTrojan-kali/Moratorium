import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Link,
  useParams,
  useSearchParams,
} from 'react-router-dom';

import {
  depositApi,
  downloadDocument,
} from './api';

import {
  dateTime,
  DocumentsTable,
  errorText,
  LoadState,
  money,
  Pager,
  Panel,
  useLoad,
} from './shared';

import type {
  Deposit,
  DepositDocument,
  DepositSummary,
} from './types';

import { useNewRequestModal } from './NewRequestModalContext';
import { useTranslation } from '../../i18n/I18nContext';

import '../../styles/deposit.css';

/**
 * Work the employer can pick up again: an untouched draft or one that was
 * returned for correction. Everything else is read-only from here.
 */
function translateTypeLabel(raw: string, tr: (fr: string, en: string) => string): string {
  const key = raw.trim().toLowerCase();
  if (key === 'moratorium' || key === 'moratorium_only') return tr('Moratoire', 'Moratorium');
  if (key === 'moratorium with remission' || key === 'moratorium_remission') {
    return tr('Moratoire avec remise gracieuse', 'Moratorium with remission');
  }
  return raw;
}

function translateEventLabel(raw: string, tr: (fr: string, en: string) => string): string {
  const key = raw.trim().toLowerCase().replaceAll('_', ' ').replaceAll('-', ' ');
  const map: Record<string, [string, string]> = {
    create: ['Création du dossier', 'Request created'],
    save: ['Enregistrement du brouillon', 'Draft saved'],
    submit: ['Soumission de la demande', 'Request submitted'],
    'upload document': ['Ajout de pièce justificative', 'Document uploaded'],
    'remove document': ['Retrait de pièce justificative', 'Document removed'],
    assign: ['Affectation du dossier', 'Request assigned'],
    claim: ['Prise en charge du dossier', 'Request claimed'],
    release: ['Libération du dossier', 'Request released'],
    recommend: ['Recommandation transmise', 'Recommendation submitted'],
    return: ['Retour pour complément', 'Returned for correction'],
    approve: ['Avis favorable / Approbation', 'Approved / Endorsed'],
    reject: ['Décision de rejet', 'Rejected'],
    'confirm deposit': ['Confirmation de l\'acompte CPS', 'CPS advance deposit confirmed'],
    'activate plan': ['Validation de l\'échéancier', 'Payment plan activated'],
    'record payment': ['Enregistrement d\'un paiement', 'Payment recorded'],
  };
  const found = map[key];
  return found ? tr(found[0], found[1]) : raw;
}

function rowAction(item: DepositSummary, tr: (fr: string, en: string) => string) {
  const path = `/requests/${encodeURIComponent(item.id)}`;

  if (item.status.code === 'Draft') {
    return {
      label: tr('Continuer le brouillon', 'Continue draft'),
      to: `${path}/edit`,
      primary: true,
    };
  }

  if (item.status.code === 'Action required') {
    return {
      label: tr('Modifier la demande', 'Edit request'),
      to: `${path}/edit`,
      primary: true,
    };
  }

  return { label: tr('Ouvrir', 'Open'), to: path, primary: false };
}

function useFilters() {
  const [params, setParams] = useSearchParams();

  const q = params.get('q') ?? '';
  const status = params.get('status') ?? '';
  const rawPage = Number(params.get('page') ?? 1);

  const page =
    Number.isSafeInteger(rawPage) && rawPage > 0
      ? rawPage
      : 1;

  const query = new URLSearchParams({
    q,
    status,
    page: String(page),
  }).toString();

  return {
    q,
    status,
    query,

    apply: (search: string, filter: string) =>
      setParams({
        q: search.trim(),
        status: filter,
        page: '1',
      }),

    onPage: (next: number) =>
      setParams({
        q,
        status,
        page: String(next),
      }),
  };
}

function useDownload() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);

  async function start(document: DepositDocument) {
    if (lock.current) return;

    lock.current = true;
    setBusy(true);
    setError('');

    try {
      await downloadDocument(document);
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return {
    busy,
    error,
    download: (document: DepositDocument) =>
      void start(document),
  };
}

export function DepositList() {
  const filters = useFilters();
  const { openNewRequestModal } = useNewRequestModal();
  const { t, tr, statusLabel } = useTranslation();

  const [search, setSearch] = useState(filters.q);
  const [status, setStatus] = useState(filters.status);

  useEffect(() => {
    setSearch(filters.q);
    setStatus(filters.status);
  }, [filters.q, filters.status]);

  const options = useLoad(
    'deposit-options',
    signal => depositApi.options(signal),
  );

  const state = useLoad(
    `deposits:${filters.query}`,
    signal => depositApi.list(filters.query, signal),
  );

  return (
    <div className="deposit-module">
      <header className="deposit-heading">
        <div>
          <p className="deposit-eyebrow">
            {tr('Portail employeur', 'Employer portal')}
          </p>

          <h1>{tr('Mes demandes', 'My requests')}</h1>

          <p>
            {tr(
              'Brouillons enregistrés, demandes soumises et dossiers retournés pour correction.',
              'Saved drafts, submitted requests and requests returned for correction.',
            )}
          </p>
        </div>

        <button
          type="button"
          className="deposit-primary"
          onClick={openNewRequestModal}
        >
          {t('nav.newRequest')}
        </button>
      </header>

      <form
        className="deposit-filters"
        onSubmit={event => {
          event.preventDefault();
          filters.apply(search, status);
        }}
      >
        <label>
          {tr('Rechercher par référence', 'Search by reference')}

          <input
            type="search"
            value={search}
            onChange={event =>
              setSearch(event.target.value)
            }
          />
        </label>

        <label>
          {tr('Statut', 'Status')}

          <select
            value={status}
            disabled={!options.data}
            onChange={event =>
              setStatus(event.target.value)
            }
          >
            <option value="">{tr('Tous les statuts', 'All statuses')}</option>

            {options.data?.statuses.map(item => (
              <option
                key={item.code}
                value={item.code}
              >
                {statusLabel(item.code)}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          disabled={state.loading}
        >
          {tr('Rechercher', 'Search')}
        </button>

        <button
          type="button"
          onClick={() => {
            setSearch('');
            setStatus('');
            filters.apply('', '');
          }}
        >
          {tr('Effacer', 'Clear')}
        </button>
      </form>

      {options.error ? (
        <LoadState
          loading={false}
          error={options.error}
          retry={options.reload}
        />
      ) : null}

      <LoadState
        loading={state.loading}
        error={state.error}
        retry={state.reload}
      />

      {state.data && (
        <Panel title={tr('Demandes', 'Requests')}>
          {!state.data.items.length ? (
            <p className="deposit-state">
              {tr('Aucune demande ne correspond à cette vue.', 'No requests match this view.')}
            </p>
          ) : (
            <div className="deposit-table-scroll">
              <table>
                <caption className="deposit-sr">
                  {tr('Vos demandes', 'Your requests')}
                </caption>

                <thead>
                  <tr>
                    <th>{tr('Référence', 'Reference')}</th>
                    <th>{tr('Type', 'Type')}</th>
                    <th>{tr('Statut', 'Status')}</th>
                    <th>{tr('Mis à jour', 'Updated')}</th>
                    <th>{tr('Soumis le', 'Submitted')}</th>
                    <th>{tr('Action', 'Action')}</th>
                  </tr>
                </thead>

                <tbody>
                  {state.data.items.map(item => {
                    const action = rowAction(item, tr);

                    return (
                      <tr key={item.id}>
                        <td>
                          <Link
                            to={`/requests/${encodeURIComponent(item.id)}`}
                          >
                            {item.reference}
                          </Link>
                        </td>

                        <td>{translateTypeLabel(item.typeLabel, tr)}</td>

                        <td>
                          <span className="deposit-status">
                            {statusLabel(item.status.code)}
                          </span>
                        </td>

                        <td>{dateTime(item.updatedAt)}</td>

                        <td>
                          {item.submittedAt
                            ? dateTime(item.submittedAt)
                            : tr('Non soumise', 'Not submitted')}
                        </td>

                        <td>
                          <Link
                            className={
                              action.primary
                                ? 'deposit-primary'
                                : undefined
                            }
                            to={action.to}
                          >
                            {action.label}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <Pager
            result={state.data}
            onPage={filters.onPage}
          />
        </Panel>
      )}
    </div>
  );
}

function Overview({ record }: { record: Deposit }) {
  const { tr, statusLabel } = useTranslation();

  return (
    <dl className="deposit-facts">
      <div>
        <dt>{tr('Référence', 'Reference')}</dt>
        <dd>{record.reference}</dd>
      </div>

      <div>
        <dt>{tr('Employeur', 'Employer')}</dt>
        <dd>{record.employer.name}</dd>
      </div>

      <div>
        <dt>{tr('Numéro CNPS', 'CNPS number')}</dt>
        <dd>{record.employer.cnpsNumber}</dd>
      </div>

      <div>
        <dt>{tr('Type de demande', 'Request type')}</dt>
        <dd>{translateTypeLabel(record.typeLabel, tr)}</dd>
      </div>

      <div>
        <dt>{tr('Statut', 'Status')}</dt>
        <dd>{statusLabel(record.status.code)}</dd>
      </div>

      <div>
        <dt>{tr('Soumise le', 'Submitted')}</dt>
        <dd>
          {record.submittedAt
            ? dateTime(record.submittedAt)
            : tr('Non soumise', 'Not submitted')}
        </dd>
      </div>

      <div>
        <dt>{tr('Mois demandés', 'Requested months')}</dt>
        <dd>
          {record.fields.months ?? tr('Sans objet', 'Not applicable')}
        </dd>
      </div>

      <div>
        <dt>{tr('Montant d\'acompte déclaré', 'Declared advance amount')}</dt>
        <dd>
          {record.fields.advanceAmount === null
            ? tr('Non renseigné', 'Not supplied')
            : money(
                record.fields.advanceAmount,
                record.currency,
              )}
        </dd>
      </div>

    </dl>
  );
}

export function DepositDetails() {
  const { tr } = useTranslation();
  const { requestId } =
    useParams<{ requestId: string }>();

  const state = useLoad(
    `detail:${requestId}`,
    signal => {
      if (!requestId) {
        return Promise.reject(
          new Error(tr('Aucune demande sélectionnée.', 'No request selected.')),
        );
      }

      return depositApi.get(requestId, signal);
    },
  );

  const downloads = useDownload();
  const record = state.data;
  const options = useLoad('options', signal => depositApi.options(signal));
  const [documentBusy, setDocumentBusy] = useState(false);
  const [documentError, setDocumentError] = useState('');

  async function removeDocument(document: DepositDocument) {
    if (!record || !options.data) return;

    if (
      !window.confirm(
        tr(
          `Retirer ${document.fileName} de cette demande ?`,
          `Remove ${document.fileName} from this request?`,
        ),
      )
    ) return;

    setDocumentBusy(true);
    setDocumentError('');

    try {
      await depositApi.remove(record, document.id, options.data.csrfToken);
      state.reload();
    } catch (caught) {
      setDocumentError(errorText(caught));
    } finally {
      setDocumentBusy(false);
    }
  }

  return (
    <div className="deposit-module">
      <header className="deposit-heading">
        <div>
          <p className="deposit-eyebrow">
            {tr('Suivi de demande', 'Request tracking')}
          </p>

          <h1>
            {record?.reference ?? tr('Détails de la demande', 'Request details')}
          </h1>
        </div>

        <Link to="/requests">
          {tr('Retour à mes demandes', 'Back to my requests')}
        </Link>
      </header>

      <LoadState
        loading={state.loading}
        error={state.error}
        retry={state.reload}
      />

      {record && (
        <>
          <div className="deposit-actions deposit-toolbar">
            {record.permissions.edit && (
              <Link
                className="deposit-primary"
                to={`/requests/${encodeURIComponent(record.id)}/edit`}
              >
                {tr('Modifier ou compléter la demande', 'Edit or complete request')}
              </Link>
            )}

            {record.receipt && (
              <Link
                to={`/requests/${encodeURIComponent(record.id)}/receipt`}
              >
                {tr('Récépissé de dépôt', 'Submission receipt')}
              </Link>
            )}

            {['Approved', 'Active', 'Completed', 'Overdue'].includes(record.status.code) && (
              <Link
                className="deposit-primary"
                to={`/payments/${encodeURIComponent(record.id)}`}
              >
                {tr('📅 Voir l\'échéancier de paiement', '📅 View payment schedule')}
              </Link>
            )}

            <button
              type="button"
              onClick={state.reload}
            >
              {tr('Actualiser', 'Refresh')}
            </button>
          </div>

          {record.corrections.length > 0 && (
            <Panel title={tr('Corrections demandées', 'Corrections requested')}>
              <ul>
                {record.corrections.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </Panel>
          )}

          {['Approved', 'Active', 'Completed', 'Overdue', 'Rejected'].includes(record.status.code) && (
            <Link to={`/requests/${record.id}/correspondence/${record.status.code === 'Rejected' ? 'rejection' : 'approval'}`}>
              {tr('Consulter la correspondance de décision', 'Review decision correspondence')}
            </Link>
          )}
          {['Approved', 'Active', 'Completed', 'Overdue'].includes(record.status.code) && (
            <div style={{ background: 'var(--sifor-selected, #e8f3ee)', border: '1px solid var(--sifor-border, #9ec5b2)', borderRadius: 10, padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, margin: '14px 0' }}>
              <div>
                <strong style={{ color: 'var(--sifor-accent, #14583d)', fontSize: 14 }}>
                  {tr('Accord de moratoire en vigueur', 'Moratorium agreement in effect')}
                </strong>
                <p style={{ margin: '4px 0 0', color: 'var(--sifor-text, #355342)', fontSize: 13 }}>
                  {tr(
                    'Votre plan d\'apurement et vos mensualités sont disponibles dans votre échéancier officiel.',
                    'Your repayment plan and monthly instalments are available in your official schedule.',
                  )}
                </p>
              </div>
              <Link className="deposit-primary" to={`/payments/${encodeURIComponent(record.id)}`}>
                {tr('Consulter l\'échéancier', 'View schedule')}
              </Link>
            </div>
          )}
          <Panel title={tr('Aperçu de la demande', 'Request overview')}>
            <p>{tr('Dette totale déclarée :', 'Declared total debt:')} {money(record.fields.debtAmount || null, record.currency)}</p>
            <p>{tr('Contact :', 'Contact:')} {record.fields.contactName} · {record.fields.contactEmail} · {record.fields.address}</p>
            {record.fields.remissionReason && <p>{tr('Motifs de la remise :', 'Remission grounds:')} {record.fields.remissionReason}</p>}
            <Overview record={record} />
          </Panel>

          <Panel title={tr('Informations de dette', 'Debt information')}>
            {record.debt ? (
              <dl className="deposit-facts">
                <div>
                  <dt>{tr('Principal', 'Principal')}</dt>
                  <dd>
                    {money(
                      record.debt.principal,
                      record.debt.currency,
                    )}
                  </dd>
                </div>

                <div>
                  <dt>{tr('Pénalités', 'Penalties')}</dt>
                  <dd>
                    {money(
                      record.debt.penalties,
                      record.debt.currency,
                    )}
                  </dd>
                </div>

                <div>
                  <dt>{tr('Relevé le', 'Retrieved')}</dt>
                  <dd>
                    {dateTime(record.debt.observedAt)}
                  </dd>
                </div>
              </dl>
            ) : (
              <p>{tr('Informations de dette indisponibles.', 'Debt information unavailable.')}</p>
            )}
          </Panel>

          <Panel title={tr('Pièces justificatives', 'Supporting documents')}>
            {downloads.error && (
              <p role="alert">{downloads.error}</p>
            )}

            {documentError && (
              <p role="alert">{documentError}</p>
            )}

            <DocumentsTable
              documents={record.documents}
              busy={downloads.busy || documentBusy}
              onDownload={downloads.download}
              onRemove={
                record.permissions.edit ? removeDocument : undefined
              }
            />
          </Panel>

          <Panel title={tr('Historique', 'History')}>
            {record.history.length ? (
              <ol className="deposit-timeline">
                {record.history.map(event => (
                  <li key={event.id}>
                    <strong>{translateEventLabel(event.label, tr)}</strong>

                    <p>
                      {event.actorName}
                      {' · '}
                      {dateTime(event.occurredAt)}
                    </p>

                    {event.note && (
                      <p className="deposit-wrap">
                        {event.note}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p>{tr('Aucun événement enregistré.', 'No recorded events.')}</p>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}

export function DepositReceipt() {
  const { tr } = useTranslation();
  const { requestId } =
    useParams<{ requestId: string }>();

  const state = useLoad(
    `receipt:${requestId}`,
    signal => {
      if (!requestId) {
        return Promise.reject(
          new Error(tr('Aucune demande sélectionnée.', 'No request selected.')),
        );
      }

      return depositApi.get(requestId, signal);
    },
  );

  const record = state.data;
  const receipt = record?.receipt;

  return (
    <div className="deposit-module">
      <div className="deposit-actions deposit-toolbar">
        <Link to="/requests">{tr('Mes demandes', 'My requests')}</Link>

        {record && (
          <Link
            to={`/requests/${encodeURIComponent(record.id)}`}
          >
            {tr('Détails de la demande', 'Request details')}
          </Link>
        )}

        <button
          type="button"
          disabled={!receipt}
          onClick={() => window.print()}
        >
          {tr('Imprimer le récépissé', 'Print receipt')}
        </button>
      </div>

      <LoadState
        loading={state.loading}
        error={state.error}
        retry={state.reload}
      />

      {record && (
        receipt ? (
          <section className="deposit-panel deposit-receipt">
            <p className="deposit-eyebrow">
              {tr('MoraPay · Dépôt de demande', 'MoraPay · Request submission')}
            </p>

            <h1>{tr('Récépissé de dépôt', 'Submission receipt')}</h1>

            <p>
              {tr(
                'Votre demande a bien été reçue. Ce récépissé atteste uniquement le dépôt, et non l\'approbation.',
                'Your request was received. This receipt confirms submission, not approval.',
              )}
            </p>

            <dl className="deposit-facts">
              <div>
                <dt>{tr('Référence du récépissé', 'Receipt reference')}</dt>
                <dd>{receipt.reference}</dd>
              </div>

              <div>
                <dt>{tr('Reçu le', 'Received on')}</dt>
                <dd>{dateTime(receipt.submittedAt)}</dd>
              </div>
            </dl>

            <dl className="deposit-facts">
              <div>
                <dt>{tr('Employeur', 'Employer')}</dt>
                <dd>{receipt.employerName}</dd>
              </div>

              <div>
                <dt>{tr('Numéro CNPS', 'CNPS number')}</dt>
                <dd>{receipt.cnpsNumber}</dd>
              </div>

              <div>
                <dt>{tr('Type de demande', 'Request type')}</dt>
                <dd>{translateTypeLabel(receipt.typeLabel, tr)}</dd>
              </div>

              <div>
                <dt>{tr('Mois demandés', 'Requested months')}</dt>
                <dd>
                  {receipt.fields.months ?? tr('Sans objet', 'Not applicable')}
                </dd>
              </div>

              <div>
                <dt>{tr('Montant d\'acompte', 'Advance amount')}</dt>
                <dd>
                  {receipt.fields.advanceAmount === null
                    ? tr('Non renseigné', 'Not supplied')
                    : money(
                        receipt.fields.advanceAmount,
                        receipt.currency,
                      )}
                </dd>
              </div>

            </dl>

            <p>{tr('Dette totale déclarée :', 'Declared total debt:')} {money(receipt.fields.debtAmount || null, receipt.currency)}</p>
            {receipt.fields.remissionReason && <p>{tr('Motifs de la remise :', 'Remission grounds:')} {receipt.fields.remissionReason}</p>}
            <h2>{tr('Documents joints', 'Attached documents')}</h2>

            {receipt.documents.length ? (
              <ul>
                {receipt.documents.map(document => (
                  <li key={document.id}>
                    {document.categoryLabel}: {document.fileName}
                  </li>
                ))}
              </ul>
            ) : (
              <p>{tr('Aucun document joint.', 'No attached documents.')}</p>
            )}
          </section>
        ) : (
          <Panel title={tr('Récépissé indisponible', 'Receipt unavailable')}>
            <p>
              {tr(
                'Aucun récépissé de dépôt n\'a encore été émis pour cette demande.',
                'No submission receipt has been issued for this request.',
              )}
            </p>
          </Panel>
        )
      )}
    </div>
  );
}

export function DepositDocuments() {
  const { tr } = useTranslation();
  const filters = useFilters();
  const [search, setSearch] = useState(filters.q);

  useEffect(() => {
    setSearch(filters.q);
  }, [filters.q]);

  const state = useLoad(
    `documents:${filters.query}`,
    signal =>
      depositApi.documents(filters.query, signal),
  );

  const downloads = useDownload();

  return (
    <div className="deposit-module">
      <header className="deposit-heading">
        <div>
          <p className="deposit-eyebrow">
            {tr('Portail employeur', 'Employer portal')}
          </p>

          <h1>{tr('Documents', 'Documents')}</h1>

          <p>
            {tr(
              'Fichiers joints à vos demandes. Ajoutez ou remplacez des fichiers depuis une demande modifiable.',
              'Files attached to your requests. Add or replace files from an editable request.',
            )}
          </p>
        </div>

        <Link to="/requests">{tr('Mes demandes', 'My requests')}</Link>
      </header>

      <form
        className="deposit-filters"
        onSubmit={event => {
          event.preventDefault();
          filters.apply(search, '');
        }}
      >
        <label>
          {tr('Nom de fichier ou référence de demande', 'Filename or request reference')}

          <input
            type="search"
            value={search}
            onChange={event =>
              setSearch(event.target.value)
            }
          />
        </label>

        <button
          type="submit"
          disabled={state.loading}
        >
          {tr('Rechercher', 'Search')}
        </button>

        <button
          type="button"
          onClick={() => {
            setSearch('');
            filters.apply('', '');
          }}
        >
          {tr('Effacer', 'Clear')}
        </button>
      </form>

      <LoadState
        loading={state.loading}
        error={state.error}
        retry={state.reload}
      />

      {downloads.error && (
        <p role="alert">{downloads.error}</p>
      )}

      {state.data && (
        <Panel title={tr('Vos documents', 'Your documents')}>
          <DocumentsTable
            documents={state.data.items}
            busy={downloads.busy}
            onDownload={downloads.download}
          />

          {state.data.items.length > 0 && (
            <ul className="deposit-document-links">
              {state.data.items.map(document => (
                <li key={document.id}>
                  <Link
                    to={`/requests/${encodeURIComponent(document.depositId)}`}
                  >
                    {document.requestReference}
                    {' · '}
                    {document.fileName}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <Pager
            result={state.data}
            onPage={filters.onPage}
          />
        </Panel>
      )}
    </div>
  );
}