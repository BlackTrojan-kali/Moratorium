import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../../app/api';
import { useAuth } from '../../app/AuthContext';
import { useTranslation } from '../../i18n/I18nContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusChip } from '../../components/ui/StatusChip';
import { MoratoriumRequests } from '../../pages/employer/MoratoriumRequests';
import { RequestDetails } from '../../pages/employer/RequestDetails';
import { Documents } from '../../pages/employer/Documents';
import type { DocumentListItem } from '../../types/domain';
import { downloadUrl, filePayload, kinds, type RequestFile } from './requestTypes';
import './requests.css';

export function RequestList({ dashboard = false }: { dashboard?: boolean }) {
  const { user } = useAuth();
  const { tr, formatMoney, statusLabel, routeLabel } = useTranslation();
  const location = useLocation();
  const [rows, setRows] = useState<RequestFile[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const status = filter;
  const view = location.pathname.slice(1);

  useEffect(() => {
    setPage(1);
  }, [location.pathname, status, search]);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    api<{ requests: RequestFile[]; total: number }>(
      `/requests?page=${page}&status=${encodeURIComponent(status)}&q=${encodeURIComponent(search)}&view=${encodeURIComponent(view)}`,
    )
      .then((data) => {
        if (live) {
          setRows(data.requests);
          setTotal(data.total);
        }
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
  }, [page, status, search, location.pathname, view]);

  return (
    <div className="request-workspace">
      {user?.role === 'employer' && !dashboard ? (
        <MoratoriumRequests
          requests={loading ? undefined : rows}
          loading={loading}
          error={error}
          searchQuery={search}
          statusFilter={filter}
          onSearchChange={setSearch}
          onStatusChange={setFilter}
        />
      ) : (
        <>
          <PageHeader
            eyebrow={dashboard ? tr('Tableau de bord', 'Dashboard') : tr('Circuit des demandes', 'Request workflow')}
            title={dashboard ? tr('Votre espace demandes', 'Your request workspace') : tr('Demandes de moratoire', 'Moratorium requests')}
            description={tr(
              'Dossiers visibles selon votre rôle et vos attributions. Ouvrez un dossier pour consulter ses pièces, actions et historique.',
              'Files visible to your role and assignment. Open a file to review its documents, actions and history.',
            )}
            action={
              user?.role === 'employer' ? (
                <Link className="primary-button" to="/requests/new">
                  {tr('+ Nouvelle demande', '+ New request')}
                </Link>
              ) : undefined
            }
          />
          <div className="request-filters">
            <label>
              <span>{tr('Recherche', 'Search')}</span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tr('Référence ou employeur', 'Reference or employer')}
              />
            </label>
            <label>
              <span>{tr('Statut', 'Status')}</span>
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="">{tr('Tous les statuts', 'All statuses')}</option>
                {['Draft', 'Under review', 'Action required', 'Recommended', 'Approved', 'Rejected', 'Active', 'Overdue', 'Completed'].map((s) => (
                  <option key={s} value={s}>{statusLabel(s)}</option>
                ))}
              </select>
            </label>
          </div>
          {error && <p role="alert">{error}</p>}
          <section className="panel">
            <p role="status">
              {loading
                ? tr('Chargement des demandes…', 'Loading requests…')
                : tr(`${total} demande(s) visible(s)`, `${total} visible requests`)}
            </p>
            <div className="request-table">
              <table>
                <thead>
                  <tr>
                    <th>{tr('Référence', 'Reference')}</th>
                    <th>{tr('Employeur', 'Employer')}</th>
                    <th>{tr('Statut', 'Status')}</th>
                    <th>{tr('Dette (XAF)', 'Debt (XAF)')}</th>
                    <th>{tr('Circuit', 'Route')}</th>
                  </tr>
                </thead>
                <tbody>
                  {!loading &&
                    rows.map((r) => (
                      <tr key={r.id}>
                        <td><Link to={`/requests/${r.id}`}>{r.reference}</Link></td>
                        <td>{r.employerName}</td>
                        <td><StatusChip status={r.status} /></td>
                        <td>{formatMoney(r.debtAmount)}</td>
                        <td>{routeLabel(r.route)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            {!loading && !rows.length && !error && (
              <p>{tr('Aucune demande ne correspond à cette vue.', 'No requests match this view.')}</p>
            )}
          </section>
        </>
      )}
      <div className="request-actions">
        <button type="button" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>
          {tr('Précédent', 'Previous')}
        </button>
        <span>{tr(`Page ${page} · ${total} demande(s)`, `Page ${page} · ${total} requests`)}</span>
        <button type="button" disabled={page * 50 >= total || loading} onClick={() => setPage(page + 1)}>
          {tr('Suivant', 'Next')}
        </button>
      </div>
    </div>
  );
}

type Staff = { id: string; name: string; role: string };

export function RequestRecord() {
  const { requestId } = useParams();
  const { user } = useAuth();
  const { tr, formatMoney, formatDateTime, statusLabel, docKindLabel, routeLabel, roleLabel } = useTranslation();
  const [record, setRecord] = useState<RequestFile | null>(null);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [legalReference, setLegalReference] = useState('');
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [processor, setProcessor] = useState('');
  const [route, setRoute] = useState('');
  const [basis, setBasis] = useState('');
  const [chain, setChain] = useState([{ userId: '', label: '' }]);
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState('cps_opinion');

  async function refresh() {
    const data = await api<{ request: RequestFile }>(`/requests/${requestId}`);
    setRecord(data.request);
  }

  useEffect(() => {
    let live = true;
    setRecord(null);
    setLoading(true);
    setError('');
    api<{ request: RequestFile }>(`/requests/${requestId}`)
      .then((data) => {
        if (live) {
          setRecord(data.request);
          setProcessor(data.request.processorId || '');
          setRoute(data.request.route || '');
          setBasis(data.request.routingBasis || '');
          if (data.request.approvals.length) {
            setChain(data.request.approvals.map((a) => ({ userId: a.user_id, label: a.label })));
          }
        }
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
  }, [requestId]);

  useEffect(() => {
    if (user?.role === 'administrator') {
      api<{ staff: Staff[] }>('/workflow/staff')
        .then((data) => setStaff(data.staff))
        .catch((e) => setError(e.message));
    }
  }, [user?.role]);

  async function action(name: string, fields: Record<string, unknown> = {}) {
    if (!record) return;
    setBusy(true);
    setError('');
    try {
      const data = await api<{ request: RequestFile }>(`/requests/${record.id}/${name}`, {
        version: record.version,
        ...fields,
      });
      setRecord(data.request);
      setNote('');
    } catch (e) {
      setError(e instanceof Error ? e.message : tr('Action impossible.', 'Action failed.'));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p role="status">{tr('Chargement du dossier…', 'Loading request…')}</p>;
  if (!record) return <p role="alert">{error || tr('Dossier indisponible.', 'Request unavailable.')}</p>;

  const locked = ['Approved', 'Rejected', 'Active', 'Completed', 'Overdue'].includes(record.status);
  const activeStep = record.approvals.find((a) => !a.approved_at);
  const decisionRoles = ['ce_cea', 's_dct', 'dt', 'dg'];
  const isProcessor = user?.role === 'agent_dt' && record.processorId === user.id && record.status === 'Under review';
  const isCps = user?.role === 'cps' && ['Under review', 'Recommended'].includes(record.status);
  const isApprover =
    !!user && decisionRoles.includes(user.role) && record.status === 'Recommended' && activeStep?.user_id === user.id;

  const routeHint = record.form.remissionRequested
    ? routeLabel('General')
    : record.months === 12
      ? tr('Seuil de 12 mois : choisir Direction Régionale ou Technique', '12-month boundary requires Regional or Technical choice')
      : record.months && record.months <= 6
        ? routeLabel('Centre')
        : record.months && record.months < 12
          ? routeLabel('Regional')
          : routeLabel('Technical');

  return (
    <div className="request-workspace">
      {user?.role === 'employer' ? (
        <RequestDetails request={record} />
      ) : (
        <PageHeader
          eyebrow={tr('Circuit des demandes', 'Request workflow')}
          title={record.reference}
          description={`${record.employer.name} · ${statusLabel(record.status)}`}
        />
      )}

      <div className="request-actions">
        <Link to="/requests">{tr('Toutes les demandes', 'All requests')}</Link>
        {['Approved', 'Active', 'Completed', 'Overdue', 'Rejected'].includes(record.status) && (
          <Link to={`/requests/${record.id}/correspondence/${record.status === 'Rejected' ? 'rejection' : 'approval'}`}>
            {tr('Correspondance de décision', 'Decision correspondence')}
          </Link>
        )}
        {record.approvals.some((a) => a.remission) && (
          <Link to={`/requests/${record.id}/correspondence/remission_decision`}>
            {tr('Décision de remise gracieuse', 'Grace remission decision')}
          </Link>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setError('');
            void refresh().catch((e) => setError(e.message));
          }}
        >
          {tr('Actualiser', 'Reload')}
        </button>
        {user?.role === 'employer' && ['Draft', 'Action required'].includes(record.status) && (
          <Link className="primary-button" to={`/requests/${record.id}/edit`}>
            {tr('Modifier la demande', 'Edit request')}
          </Link>
        )}
      </div>

      {error && <p role="alert">{error}</p>}

      <section className="panel">
        <h2>{tr('Demande et proposition', 'Request and proposal')}</h2>
        <dl className="request-facts">
          <div>
            <dt>{tr('Employeur / N° CNPS', 'Employer / CNPS number')}</dt>
            <dd>{record.employer.name} / {record.employer.cnps_number || '—'}</dd>
          </div>
          <div>
            <dt>{tr('Contact', 'Contact')}</dt>
            <dd>{record.form.contactName} · {record.form.contactEmail}</dd>
          </div>
          <div>
            <dt>{tr('Adresse', 'Address')}</dt>
            <dd>{record.form.address || '—'}</dd>
          </div>
          <div>
            <dt>{tr('Dette / durée demandée', 'Debt / requested months')}</dt>
            <dd>
              {formatMoney(record.debtAmount)} /{' '}
              {record.months ? tr(`${record.months} mois`, `${record.months} months`) : '—'}
            </dd>
          </div>
          <div>
            <dt>{tr('Orientation indicative', 'Routing guidance')}</dt>
            <dd>{routeHint}</dd>
          </div>
          <div>
            <dt>{tr('Circuit attribué', 'Current route')}</dt>
            <dd>{record.route ? routeLabel(record.route) : tr('En attente d’affectation administrateur', 'Awaiting administrator assignment')}</dd>
          </div>
        </dl>
        {record.form.remissionRequested && (
          <>
            <h3>{tr('Remise gracieuse sollicitée', 'Remission requested')}</h3>
            <p>{record.form.remissionReason}</p>
          </>
        )}
        <p>
          <strong>{tr('Note d’instruction :', 'Processing note:')}</strong>{' '}
          {record.reviewNote || tr('En attente d’instruction', 'Pending review')}
        </p>
        <p>
          <strong>{tr('Base de délégation :', 'Delegation basis:')}</strong>{' '}
          {record.routingBasis || tr('Non encore renseignée', 'Not yet recorded')}
        </p>
      </section>

      <section className="panel">
        <h2>{tr('Pièces justificatives', 'Supporting documents')}</h2>
        <ul>
          {record.documents.map((d) => (
            <li key={d.id}>
              <a href={downloadUrl(d.id)}>{d.fileName}</a> · {docKindLabel(d.kind)} · {Math.ceil(d.sizeBytes / 1024)} KiB
            </li>
          ))}
        </ul>
        {!record.documents.length && <p>{tr('Aucune pièce déposée.', 'No documents uploaded.')}</p>}
        {(isProcessor || isCps) && (
          <div className="request-actions">
            <select
              aria-label={tr('Catégorie de document', 'Document category')}
              value={isCps ? 'cps_opinion' : kind}
              onChange={(e) => setKind(e.target.value)}
              disabled={isCps}
            >
              {isCps ? (
                <option value="cps_opinion">{docKindLabel('cps_opinion')}</option>
              ) : (
                Object.keys(kinds)
                  .filter((key) => key !== 'cps_opinion')
                  .map((key) => (
                    <option key={key} value={key}>{docKindLabel(key)}</option>
                  ))
              )}
            </select>
            <input
              aria-label={tr('Pièce justificative', 'Supporting document')}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <button
              type="button"
              disabled={busy || !file}
              onClick={() => {
                if (file) {
                  void filePayload(file)
                    .then((data) => action('documents', { kind: isCps ? 'cps_opinion' : kind, fileName: file.name, data }))
                    .catch((e) => setError(e.message));
                }
              }}
            >
              {tr('Téléverser', 'Upload')}
            </button>
          </div>
        )}
      </section>

      {!locked && user?.role === 'administrator' && ['Under review', 'Action required'].includes(record.status) && (
        <section className="panel">
          <h2>{tr('Affectation et chaîne de décision', 'Assignment and decision chain')}</h2>
          <p>
            {tr(
              'Sélectionnez le circuit compétent selon la délégation de signature applicable.',
              'Select the competent route under the applicable delegation. The system does not grant legal signing authority by itself.',
            )}
          </p>
          <div className="form-grid">
            <label>
              AGENT (DT)
              <select value={processor} onChange={(e) => setProcessor(e.target.value)}>
                <option value="">{tr('Sélectionner un AGENT (DT)', 'Select AGENT (DT)')}</option>
                {staff
                  .filter((s) => s.role === 'agent_dt')
                  .map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
              </select>
            </label>
            <label>
              {tr('Circuit compétent', 'Competent route')}
              <select value={route} onChange={(e) => setRoute(e.target.value)}>
                <option value="">{tr('Sélectionner le circuit', 'Select route')}</option>
                {['Centre', 'Regional', 'Technical', 'General'].map((r) => (
                  <option key={r} value={r}>{routeLabel(r)}</option>
                ))}
              </select>
            </label>
            <label className="wide">
              {tr('Référence de délégation / motif d’orientation', 'Delegation reference / routing explanation')}
              <textarea value={basis} onChange={(e) => setBasis(e.target.value)} />
            </label>
          </div>
          {chain.map((step, index) => (
            <div key={index} className="request-actions">
              <span>{tr(`Étape ${index + 1}`, `Stage ${index + 1}`)}</span>
              <input
                aria-label={`${tr('Nom de l’étape', 'Stage name')} ${index + 1}`}
                placeholder={tr('Ex. Visa DT', 'e.g. DT endorsement')}
                value={step.label}
                onChange={(e) => setChain(chain.map((s, i) => (i === index ? { ...s, label: e.target.value } : s)))}
              />
              <select
                aria-label={`${tr('Décideur étape', 'Decision actor stage')} ${index + 1}`}
                value={step.userId}
                onChange={(e) => setChain(chain.map((s, i) => (i === index ? { ...s, userId: e.target.value } : s)))}
              >
                <option value="">{tr('Sélectionner un décideur', 'Select decision actor')}</option>
                {staff
                  .filter((s) => decisionRoles.includes(s.role))
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {roleLabel(s.role)}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                disabled={chain.length === 1 || busy}
                onClick={() => setChain(chain.filter((_, i) => i !== index))}
              >
                {tr('Retirer', 'Remove')}
              </button>
            </div>
          ))}
          <div className="request-actions">
            <button
              type="button"
              disabled={busy || chain.length >= 8}
              onClick={() => setChain([...chain, { label: '', userId: '' }])}
            >
              {tr('Ajouter une étape', 'Add decision stage')}
            </button>
            <button
              type="button"
              disabled={busy}
              className="primary-button"
              onClick={() => void action('assign', { processorId: processor, route, routingBasis: basis, approvals: chain })}
            >
              {tr('Enregistrer l’affectation', 'Save assignment')}
            </button>
          </div>
        </section>
      )}

      <section className="panel">
        <h2>{tr('Vérification de l’acompte', 'Deposit verification')}</h2>
        <p>
          {tr('Acompte déclaré par l’employeur :', 'Employer-declared advance:')}{' '}
          {record.form.advanceAmount ? formatMoney(record.form.advanceAmount) : tr('Non renseigné', 'Not supplied')}
        </p>
        <p>
          {record.deposit.confirmedAt
            ? `${tr('Confirmé :', 'Confirmed:')} ${formatMoney(record.deposit.amount)} · ${record.deposit.reference}`
            : tr('Non encore confirmé par le CPS.', 'Not yet confirmed by CPS.')}
        </p>
        <p>
          {tr(
            'Au moins 30 % de la dette déclarée doit être confirmé avant toute approbation. Le CPS vérifie la preuve de paiement.',
            'At least 30% of the stated debt must be confirmed before approval. CPS checks the payment evidence before confirming the deposit.',
          )}
        </p>
        {user?.role === 'cps' && ['Under review', 'Recommended'].includes(record.status) && (
          <div className="form-grid">
            <label>
              {tr('Montant vérifié (XAF)', 'Verified amount (XAF)')}
              <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </label>
            <label>
              {tr('Référence de paiement vérifiée', 'Verified payment reference')}
              <input value={reference} onChange={(e) => setReference(e.target.value)} />
            </label>
            <button
              type="button"
              disabled={busy}
              className="primary-button"
              onClick={() => void action('confirm-deposit', { amount, reference })}
            >
              {tr('Confirmer l’acompte', 'Confirm deposit evidence')}
            </button>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>{tr('Progression des validations', 'Approval progress')}</h2>
        {record.approvals.length ? (
          <ol>
            {record.approvals.map((a) => (
              <li key={a.position}>
                {a.label} · {a.displayName} ·{' '}
                {a.approved_at
                  ? tr('Approuvé', 'Endorsed')
                  : a === activeStep
                    ? tr('Étape suivante', 'Next stage')
                    : tr('En attente', 'Waiting')}
              </li>
            ))}
          </ol>
        ) : (
          <p>{tr('Aucune chaîne de validation assignée.', 'No approval chain assigned.')}</p>
        )}
        {(isProcessor || isApprover) && (
          <>
            <label>
              {tr('Motifs de la décision', 'Decision grounds')}
              <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={4000} />
            </label>
            <label>
              {tr('Référence légale ou de délégation (obligatoire pour approuver)', 'Legal or delegation reference (required to approve)')}
              <input value={legalReference} onChange={(e) => setLegalReference(e.target.value)} maxLength={400} />
            </label>
            <div className="request-actions">
              <button type="button" disabled={busy || !note.trim()} onClick={() => void action('return', { note })}>
                {isProcessor ? tr('Retourner à l’employeur', 'Return to employer') : tr('Retourner à l’instructeur', 'Return to processor')}
              </button>
              {isProcessor ? (
                <button
                  type="button"
                  className="primary-button"
                  disabled={busy || !note.trim()}
                  onClick={() => void action('recommend', { note })}
                >
                  {tr('Recommander et transmettre', 'Recommend and forward')}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={busy || !note.trim()}
                    onClick={() => void action('reject', { note, legalReference })}
                  >
                    {tr('Rejeter la demande', 'Reject request')}
                  </button>
                  <button
                    type="button"
                    className="primary-button"
                    disabled={busy || !note.trim() || !legalReference.trim()}
                    onClick={() => void action('approve', { note, legalReference })}
                  >
                    {record.approvals.filter((a) => !a.approved_at).length === 1
                      ? tr('Approuver la demande', 'Approve request')
                      : tr('Viser et transmettre', 'Endorse and forward')}
                  </button>
                </>
              )}
            </div>
          </>
        )}
        {locked && (
          <p>
            {tr(
              'La décision est définitive dans ce circuit. Les données et pièces du dossier sont verrouillées.',
              'The decision is final in this workflow. Request details and documents are locked.',
            )}
          </p>
        )}
      </section>

      <section className="panel">
        <h2>{tr('Historique du dossier', 'Request history')}</h2>
        <ol className="request-history">
          {record.history.map((h) => (
            <li key={h.id}>
              <strong>{h.action.replaceAll('-', ' ').replaceAll('_', ' ')}</strong> · {h.actorName} · {formatDateTime(h.created_at)}
              <p>{statusLabel(h.from_status)} → {statusLabel(h.to_status)}</p>
              {h.note && <p className="preserve-text">{h.note}</p>}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export function ConnectedDocuments() {
  const [documents, setDocuments] = useState<DocumentListItem[]>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    api<{ documents: DocumentListItem[] }>('/documents')
      .then((d) => {
        if (live) setDocuments(d.documents);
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
  }, []);

  return <Documents documents={documents} error={error} loading={loading} />;
}
