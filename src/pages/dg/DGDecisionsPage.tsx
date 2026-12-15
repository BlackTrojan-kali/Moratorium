import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useTranslation } from '../../i18n/I18nContext';
import { StatusChip } from '../../components/ui/StatusChip';
import { Pager, useData } from '../../features/actors/common';
import type { RequestFile } from '../../features/requests/requestTypes';
import { DecisionDetail } from '../decision/DecisionDetail';
import { useDecision } from '../decision/useDecision';
import {
  CNPS_LEGAL_TEXTS,
  percentOf,
  type DGRequestRow,
} from './dgShared';
import '../../styles/decision.css';
import '../../styles/dg.css';

type QueueFilter = 'all' | 'remission' | 'standard';

export function DGDecisionsPage() {
  const { tr, formatMoney, priorityLabel } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<QueueFilter>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(
    () => searchParams.get('requestId'),
  );

  const queue = useData<{ requests: DGRequestRow[]; total: number }>(
    `/requests?view=decisions&page=${page}`,
  );

  useEffect(() => {
    const fromUrl = searchParams.get('requestId');
    if (fromUrl && fromUrl !== selectedId) {
      setSelectedId(fromUrl);
    }
  }, [searchParams, selectedId]);

  function openRequest(id: string) {
    setSelectedId(id);
    setSearchParams({ requestId: id }, { replace: true });
  }

  function closeRequest() {
    setSelectedId(null);
    setSearchParams({}, { replace: true });
  }

  const allRows = queue.data?.requests ?? [];
  const filtered = allRows.filter((row) => {
    if (filter === 'remission' && !row.isRemissionRequest) return false;
    if (filter === 'standard' && row.isRemissionRequest) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        row.reference.toLowerCase().includes(q) ||
        row.employerName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const remissionCount = allRows.filter((r) => r.isRemissionRequest).length;
  const standardCount = allRows.length - remissionCount;

  return (
    <div className="dg-page">
      <section className="dg-banner">
        <div className="dg-banner-copy">
          <p className="dg-eyebrow">
            {tr('Direction Générale · Décisions finales', 'General Directorate · Final decisions')}
          </p>
          <h2 className="dg-banner-title">
            {tr('Signature des moratoires & remises gracieuses (MPR)', 'Signing moratoria & grace remissions (MPR)')}
          </h2>
          <p className="dg-banner-lead">
            {tr(
              'Examinez les notes validées par la Direction Technique, sélectionnez le fondement réglementaire CNPS, et signez l’accord final, la décision distincte de remise gracieuse ou le rejet motivé.',
              'Review notes validated by the Technical Directorate, cite the applicable CNPS legal framework, and sign the final approval, distinct grace remission decision, or reasoned rejection.',
            )}
          </p>
        </div>
        <div className="dg-banner-actions">
          <button type="button" className="page-button" onClick={queue.reload}>
            <RefreshCw size={15} aria-hidden="true" /> {tr('Actualiser', 'Refresh')}
          </button>
        </div>
      </section>

      {queue.error && <p role="alert" className="page-alert">{queue.error}</p>}

      {selectedId && (
        <DGDecisionWorkbench
          key={selectedId}
          requestId={selectedId}
          onChanged={queue.reload}
          onClose={closeRequest}
        />
      )}

      <section className="dg-card">
        <div className="dg-card-header">
          <div>
            <h2>{tr(`File de décision finale (${queue.data?.total ?? 0})`, `Final decision queue (${queue.data?.total ?? 0})`)}</h2>
            <p className="dg-card-subtitle">
              {tr(
                'Seuls les dossiers recommandés et parvenus à l’étape DG apparaissent dans cette file.',
                'Only recommended files that have reached the DG stage appear in this queue.',
              )}
            </p>
          </div>
        </div>

        <div className="dg-toolbar">
          <div className="dg-filter-pills" role="group" aria-label={tr('Filtrer par type', 'Filter by type')}>
            <button
              type="button"
              className={`dg-pill ${filter === 'all' ? 'is-active' : ''}`}
              onClick={() => setFilter('all')}
            >
              {tr(`Tous (${allRows.length})`, `All (${allRows.length})`)}
            </button>
            <button
              type="button"
              className={`dg-pill ${filter === 'remission' ? 'is-active' : ''}`}
              onClick={() => setFilter('remission')}
            >
              {tr(`Remises gracieuses (${remissionCount})`, `Grace remissions (${remissionCount})`)}
            </button>
            <button
              type="button"
              className={`dg-pill ${filter === 'standard' ? 'is-active' : ''}`}
              onClick={() => setFilter('standard')}
            >
              {tr(`Moratoires standards (${standardCount})`, `Standard moratoria (${standardCount})`)}
            </button>
          </div>

          <input
            type="search"
            className="dg-search"
            placeholder={tr('Rechercher référence ou employeur…', 'Search reference or employer…')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={tr('Rechercher un dossier', 'Search files')}
          />
        </div>

        {queue.loading && <p role="status" className="page-form-hint">{tr('Chargement des dossiers…', 'Loading files…')}</p>}

        {!queue.loading && filtered.length === 0 ? (
          <p className="page-note">
            {tr('Aucun dossier en attente ne correspond à vos filtres actuels.', 'No pending files match your current filters.')}
          </p>
        ) : (
          <div className="dg-table-wrap">
            <table className="dg-table">
              <thead>
                <tr>
                  <th>{tr('Référence', 'Reference')}</th>
                  <th>{tr('Employeur', 'Employer')}</th>
                  <th>{tr('Nature', 'Type')}</th>
                  <th>{tr('Dette / Durée', 'Debt / Duration')}</th>
                  <th>{tr('Note validée DT', 'DT validated note')}</th>
                  <th>{tr('Priorité', 'Priority')}</th>
                  <th>{tr('Action', 'Action')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id} className={row.id === selectedId ? 'is-selected' : undefined}>
                    <td>
                      <div className="dg-cell-stack">
                        <strong>{row.reference}</strong>
                        <span className="dg-cell-sub">
                          {tr(`Étape ${row.currentPosition}/${row.totalPositions} · ${row.daysInQueue} j`, `Step ${row.currentPosition}/${row.totalPositions} · ${row.daysInQueue}d`)}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="dg-cell-stack">
                        <strong>{row.employerName}</strong>
                        <span className="dg-cell-sub">
                          {row.cnpsNumber || tr('N° CNPS non renseigné', 'CNPS number not recorded')}
                        </span>
                      </div>
                    </td>
                    <td>
                      {row.isRemissionRequest ? (
                        <span className="dg-badge dg-badge-remission">{tr('Remise gracieuse', 'Grace remission')}</span>
                      ) : (
                        <span className="dg-badge dg-badge-standard">{tr('Moratoire standard', 'Standard moratorium')}</span>
                      )}
                    </td>
                    <td>
                      <div className="dg-cell-stack">
                        <strong>{formatMoney(row.debtAmount)}</strong>
                        <span className="dg-cell-sub">
                          {row.months != null ? tr(`${row.months} mois`, `${row.months} months`) : '—'}
                        </span>
                      </div>
                    </td>
                    <td>
                      {row.dtValidation
                        ? row.dtValidation.slice(0, 80) + (row.dtValidation.length > 80 ? '…' : '')
                        : '—'}
                    </td>
                    <td>
                      <span className={`priority-badge ${row.priority}`}>{priorityLabel(row.priority)}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="page-button page-button-primary"
                        onClick={() => openRequest(row.id)}
                      >
                        {row.id === selectedId
                          ? tr('Ouvert', 'Open')
                          : tr('Examiner & statuer', 'Review & decide')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pager page={page} total={queue.data?.total ?? 0} onPage={setPage} />
      </section>
    </div>
  );
}

function DGDecisionWorkbench({
  requestId,
  onChanged,
  onClose,
}: {
  requestId: string;
  onChanged: () => void;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { tr, formatMoney, formatDate, statusLabel } = useTranslation();
  const detail = useData<{ request: RequestFile }>(`/requests/${requestId}`);

  const [note, setNote] = useState('');
  const [legalReference, setLegalReference] = useState('');
  const [assessment, setAssessment] = useState('');
  const [decisionNumber, setDecisionNumber] = useState('');
  const [remission, setRemission] = useState(false);
  const [remissionRatePct, setRemissionRatePct] = useState('');
  const [remissionAmountXaf, setRemissionAmountXaf] = useState('');
  const [reliquatAmountXaf, setReliquatAmountXaf] = useState('');
  const [reliquatDeadline, setReliquatDeadline] = useState('');
  const [remissionRationale, setRemissionRationale] = useState('');
  const [initializedFor, setInitializedFor] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<'approve' | 'reject' | 'return' | null>(null);

  function reloadAll() {
    detail.reload();
    onChanged();
  }

  const { submit, busy, error, conflict, forbidden, reset } = useDecision(reloadAll);
  const request = detail.data?.request;

  useEffect(() => {
    if (!request || initializedFor === request.id) return;
    setInitializedFor(request.id);
    if (request.form.remissionRequested) {
      setRemission(true);
      setLegalReference(CNPS_LEGAL_TEXTS[2].fullText);
    } else {
      setRemission(false);
      setLegalReference(CNPS_LEGAL_TEXTS[1].fullText);
    }
  }, [request, initializedFor]);

  if (detail.loading) {
    return <p role="status" className="dg-card">{tr('Chargement du dossier pour décision…', 'Loading file for decision…')}</p>;
  }

  if (!request) {
    return (
      <div className="dg-card">
        <p role="alert" className="page-alert">
          {detail.error || tr('Impossible de charger ce dossier.', 'Unable to load this file.')}
        </p>
        <div className="page-actions" style={{ marginTop: 12 }}>
          <button type="button" className="page-button" onClick={reloadAll}>{tr('Réessayer', 'Retry')}</button>
          <button type="button" className="page-button" onClick={onClose}>{tr('Fermer', 'Close')}</button>
        </div>
      </div>
    );
  }

  const pending = request.approvals.filter((a) => !a.approved_at);
  const activeStep = pending[0];
  const ready =
    request.status === 'Recommended' && !!user && activeStep?.user_id === user.id;

  const dtStep = [...request.approvals]
    .reverse()
    .find((a) => a.approved_at && (a.actorRole === 'dt' || a.label.toLowerCase().includes('dt')));

  const dgCompletedStep = [...request.approvals]
    .reverse()
    .find((a) => a.decided_action !== null && (a.actorRole === 'dg' || a.label.toLowerCase().includes('dg')));

  const depositPct = percentOf(request.deposit.amount, request.debtAmount);
  const depositOk = Boolean(request.deposit.confirmedAt && depositPct >= 30);

  function applyLegalText(fullText: string) {
    setLegalReference((current) => {
      if (!current.trim()) return fullText;
      if (current.includes(fullText)) return current;
      return `${current} ; ${fullText}`;
    });
  }

  async function handleAction(action: 'approve' | 'reject' | 'return') {
    if (!request) return;
    setLastOutcome(null);
    if (action === 'return') {
      await submit(request.id, 'return', { version: request.version, note });
      setLastOutcome('return');
      return;
    }

    if (action === 'reject') {
      await submit(request.id, 'reject', {
        version: request.version,
        note,
        legalReference,
        assessment,
        decisionNumber,
      });
      setLastOutcome('reject');
      return;
    }

    await submit(request.id, 'approve', {
      version: request.version,
      note,
      legalReference,
      assessment,
      decisionNumber,
      remission,
      remissionRationale: remission ? remissionRationale : '',
      remissionRatePct: remission && remissionRatePct ? Number(remissionRatePct) : null,
      remissionAmountXaf: remission && remissionAmountXaf ? remissionAmountXaf.trim() : null,
      reliquatAmountXaf: remission && reliquatAmountXaf ? reliquatAmountXaf.trim() : null,
      reliquatDeadline: remission && reliquatDeadline ? reliquatDeadline : null,
    });
    setLastOutcome('approve');
  }

  const canReturn = !busy && !conflict && !forbidden && Boolean(note.trim());
  const canReject = !busy && !conflict && !forbidden && Boolean(note.trim());
  const canApprove =
    !busy &&
    !conflict &&
    !forbidden &&
    depositOk &&
    Boolean(note.trim()) &&
    Boolean(legalReference.trim()) &&
    (!remission || Boolean(remissionRationale.trim()));

  return (
    <section className="dg-decision-workbench" aria-label={`${tr('Instruction finale', 'Final review')} ${request.reference}`}>
      <div className="decision-toolbar">
        <div className="page-row-copy">
          <strong>{request.reference} — {request.employer.name}</strong>
          <span>
            {tr('N° CNPS :', 'CNPS No.:')} {request.employer.cnps_number || tr('Non renseigné', 'Not recorded')} ·{' '}
            {request.form.remissionRequested
              ? tr('Moratoire avec demande de remise gracieuse', 'Moratorium with grace remission request')
              : tr('Demande de moratoire', 'Moratorium request')}
          </span>
        </div>
        <div className="page-actions">
          <StatusChip status={request.status} />
          <button type="button" className="page-button" onClick={reloadAll}>{tr('Actualiser', 'Refresh')}</button>
          <button type="button" className="page-button" onClick={onClose}>{tr('Fermer', 'Close')}</button>
        </div>
      </div>

      <div className="dg-summary-strip">
        <div>
          <span>{tr('Dette déclarée', 'Declared debt')}</span>
          <strong>{formatMoney(request.debtAmount)}</strong>
        </div>
        <div>
          <span>{tr('Durée demandée', 'Requested duration')}</span>
          <strong>{request.months != null ? tr(`${request.months} mois`, `${request.months} months`) : '—'}</strong>
        </div>
        <div>
          <span>{tr('Acompte vérifié CPS', 'CPS verified advance')}</span>
          <strong>
            {request.deposit.confirmedAt
              ? `${formatMoney(request.deposit.amount)} (${depositPct} %)`
              : tr('Non encore vérifié', 'Not yet verified')}
          </strong>
        </div>
        <div>
          <span>{tr('Référence quittance', 'Receipt reference')}</span>
          <strong>{request.deposit.reference || '—'}</strong>
        </div>
        <div>
          <span>{tr('Soumis le', 'Submitted on')}</span>
          <strong>{formatDate(request.submittedAt)}</strong>
        </div>
      </div>

      {dtStep && (
        <div className="dg-dt-callout">
          <div className="dg-dt-callout-title">
            <span>{tr(`Note validée par la Direction Technique (${dtStep.displayName})`, `Note validated by Technical Directorate (${dtStep.displayName})`)}</span>
            <span>{tr(`Visée le ${formatDate(dtStep.approved_at)}`, `Validated on ${formatDate(dtStep.approved_at)}`)}</span>
          </div>
          {dtStep.note && <p><strong>{tr('Motifs DT :', 'DT grounds:')}</strong> {dtStep.note}</p>}
          {dtStep.assessment && <p><strong>{tr('Appréciation :', 'Assessment:')}</strong> {dtStep.assessment}</p>}
          {dtStep.legal_reference && (
            <p className="dg-cell-sub"><strong>{tr('Référence citée :', 'Cited reference:')}</strong> {dtStep.legal_reference}</p>
          )}
        </div>
      )}

      {!ready && (
        <div className="dg-card">
          <p className="page-note">
            {lastOutcome === 'approve'
              ? tr('Décision finale enregistrée et signée avec succès.', 'Final decision recorded and signed successfully.')
              : lastOutcome === 'reject'
                ? tr('Décision de rejet enregistrée et notifiée.', 'Rejection decision recorded and notified.')
                : lastOutcome === 'return'
                  ? tr('Le dossier a été retourné à la Direction Technique.', 'The file has been returned to the Technical Directorate.')
                  : tr(
                      `Ce dossier est actuellement au statut « ${statusLabel(request.status)} » et n’attend plus d’action à votre étape.`,
                      `This file is currently "${statusLabel(request.status)}" and no longer awaits action at your stage.`,
                    )}
          </p>
          <div className="page-actions" style={{ marginTop: 14 }}>
            {['Approved', 'Active', 'Completed', 'Overdue'].includes(request.status) && (
              <Link className="page-button page-button-primary" to={`/requests/${request.id}/correspondence/approval`}>
                {tr('Lettre d’accord officielle', 'Official approval letter')}
              </Link>
            )}
            {dgCompletedStep?.remission && (
              <Link className="page-button page-button-primary" to={`/requests/${request.id}/correspondence/remission_decision`}>
                {tr('Décision de remise gracieuse (imprimable)', 'Grace remission decision (printable)')}
              </Link>
            )}
            {request.status === 'Rejected' && (
              <Link className="page-button" to={`/requests/${request.id}/correspondence/rejection`}>
                {tr('Lettre de rejet officielle', 'Official rejection letter')}
              </Link>
            )}
            <Link className="page-button" to={`/requests/${request.id}`}>
              {tr('Ouvrir la fiche complète', 'Open full record')}
            </Link>
          </div>
        </div>
      )}

      {ready && (
        <section className="page-card decision-form">
          <h2>{tr('Décision finale de la Direction Générale', 'General Directorate final decision')}</h2>
          <p className="page-card-text">
            {tr('Étape actuelle :', 'Current stage:')} <strong>{activeStep?.label}</strong> ({request.currentPosition}/{request.totalPositions}).{' '}
            {tr(
              'Toute décision est horodatée et tracée avec son fondement réglementaire.',
              'Every decision is timestamped and recorded with its legal reference.',
            )}
          </p>

          {!depositOk && (
            <p role="alert" className="page-alert">
              {tr(
                'L’acompte obligatoire (≥ 30 % de la dette déclarée) doit être vérifié par le CPS avant toute approbation.',
                'The mandatory advance (≥ 30% of declared debt) must be verified by CPS before approval.',
              )}
            </p>
          )}
          {error && <p role="alert" className="page-alert">{error}</p>}
          {conflict && (
            <div className="decision-conflict">
              <p role="alert">{tr('Ce dossier a été modifié entre-temps. Rechargez-le avant de signer.', 'This file changed while you were reviewing it. Reload before signing.')}</p>
              <button type="button" className="page-button" onClick={() => { reset(); reloadAll(); }}>
                {tr('Recharger le dossier', 'Reload file')}
              </button>
            </div>
          )}
          {forbidden && !conflict && (
            <p className="page-note">{tr('Cette action n’est plus autorisée à cette étape.', 'This action is no longer permitted at this stage.')}</p>
          )}

          <div className="decision-field">
            <span>{tr('Fondement réglementaire de la décision (obligatoire pour accord)', 'Legal / regulatory basis (required for approval)')}</span>
            <div className="dg-legal-chips" role="group" aria-label={tr('Textes réglementaires CNPS', 'CNPS regulatory texts')}>
              {CNPS_LEGAL_TEXTS.map((text) => (
                <button
                  key={text.code}
                  type="button"
                  className={`dg-legal-chip ${legalReference.includes(text.fullText) ? 'is-used' : ''}`}
                  onClick={() => applyLegalText(text.fullText)}
                  title={text.fullText}
                >
                  + {text.shortLabel}
                </button>
              ))}
            </div>
            <input
              value={legalReference}
              onChange={(e) => setLegalReference(e.target.value)}
              maxLength={400}
              placeholder="Ex. Note de service n° 15/24/DG/CSP/DT/CNPS du 22 avril 2024"
            />
          </div>

          <div className="dg-remission-grid">
            <label className="decision-field">
              <span>{tr('Numéro de décision (optionnel — auto-généré si vide)', 'Decision number (optional — auto-generated if empty)')}</span>
              <input
                value={decisionNumber}
                onChange={(e) => setDecisionNumber(e.target.value)}
                maxLength={120}
                placeholder="Ex. DEC-DG-2026-004"
              />
            </label>

            <label className="decision-field">
              <span>{tr('Appréciation / Instruction complémentaire (optionnel)', 'Additional assessment / instruction (optional)')}</span>
              <input
                value={assessment}
                onChange={(e) => setAssessment(e.target.value)}
                maxLength={400}
                placeholder={tr('Ex. Exécution à suivre mensuellement par le CPS', 'e.g. Monthly execution monitoring by CPS')}
              />
            </label>
          </div>

          <label className="decision-field">
            <span>{tr('Motifs de la décision finale (obligatoire)', 'Final decision grounds (required)')}</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={4000}
              rows={4}
              placeholder={tr(
                'Indiquez les motifs de l’accord, du rejet ou les précisions demandées à la DT…',
                'Enter the grounds for approval, rejection, or clarifications requested from DT…',
              )}
            />
          </label>

          <div className="dg-remission-box">
            <label className="decision-check">
              <input
                type="checkbox"
                checked={remission}
                onChange={(e) => setRemission(e.target.checked)}
              />
              <span>
                {tr(
                  'Émettre une décision distincte de remise gracieuse des majorations et pénalités de retard (MPR)',
                  'Issue a distinct grace remission decision on late penalties and surcharges (MPR)',
                )}
              </span>
            </label>
            <p className="page-form-hint" style={{ margin: 0 }}>
              {tr(
                'Compétence exclusive du Directeur Général (Note de service n° 16/DG/CSP/CNPS du 24 avril 2023). Le paiement du reliquat fera l’objet d’un suivi spécifique.',
                'Exclusive authority of the General Manager (Service Note 16/DG/CSP/CNPS of 24 April 2023). The remaining balance is tracked separately.',
              )}
            </p>

            {remission && (
              <>
                <div className="dg-remission-grid">
                  <label className="decision-field">
                    <span>{tr('Taux de remise accordé (%)', 'Remission rate granted (%)')}</span>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      step={1}
                      value={remissionRatePct}
                      onChange={(e) => setRemissionRatePct(e.target.value)}
                      placeholder="50"
                    />
                  </label>
                  <label className="decision-field">
                    <span>{tr('Montant des MPR remis (XAF)', 'Remitted MPR amount (XAF)')}</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={remissionAmountXaf}
                      onChange={(e) => setRemissionAmountXaf(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="2500000"
                    />
                  </label>
                  <label className="decision-field">
                    <span>{tr('Montant du reliquat à payer (XAF)', 'Remaining balance due (XAF)')}</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={reliquatAmountXaf}
                      onChange={(e) => setReliquatAmountXaf(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="2500000"
                    />
                  </label>
                  <label className="decision-field">
                    <span>{tr('Date limite de paiement du reliquat', 'Balance payment deadline')}</span>
                    <input
                      type="date"
                      value={reliquatDeadline}
                      onChange={(e) => setReliquatDeadline(e.target.value)}
                    />
                  </label>
                </div>

                <label className="decision-field">
                  <span>{tr('Motifs spécifiques de la remise gracieuse (obligatoire)', 'Specific grace remission rationale (required)')}</span>
                  <textarea
                    value={remissionRationale}
                    onChange={(e) => setRemissionRationale(e.target.value)}
                    maxLength={4000}
                    rows={3}
                    placeholder={tr(
                      'Ex. Principal des cotisations reconnu, difficultés de trésorerie dûment attestées…',
                      'e.g. Principal contributions acknowledged, documented financial hardship…',
                    )}
                  />
                </label>
              </>
            )}
          </div>

          <div className="page-actions">
            <button type="button" className="page-button" disabled={!canReturn} onClick={() => void handleAction('return')}>
              {tr('Retourner à la DT', 'Return to DT')}
            </button>
            <button type="button" className="page-button page-button-danger" disabled={!canReject} onClick={() => void handleAction('reject')}>
              {tr('Rejeter la demande', 'Reject request')}
            </button>
            <button type="button" className="page-button page-button-primary" disabled={!canApprove} onClick={() => void handleAction('approve')}>
              {busy
                ? tr('Enregistrement…', 'Saving…')
                : remission
                  ? tr('Signer l’accord & la décision de remise gracieuse', 'Sign approval & grace remission decision')
                  : tr('Signer l’accord final', 'Sign final approval')}
            </button>
          </div>
        </section>
      )}

      <DecisionDetail request={request} />
    </section>
  );
}
