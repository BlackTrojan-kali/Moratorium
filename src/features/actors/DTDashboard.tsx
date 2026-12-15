import { ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/I18nContext';
import { StatusChip } from '../../components/ui/StatusChip';
import { DashboardLayout } from '../dashboard/DashboardLayout';
import { Load, useData } from './common';
import type { Metric } from '../../types/domain';

type ValidationMetrics = {
  awaitingValidation: number;
  lettersToSign: number;
  remissionDrafts: number;
  validatedThisMonth: number;
  averageValidationTime: string;
  totalSubmitted?: number;
  approvalRate?: number | null;
};

type ValidationRequest = {
  id: string;
  reference: string;
  employerName: string;
  status: string;
  sdctEndorsement: string;
  validationStatus: string;
  draftLetter: string | null;
  requiresSignature: boolean;
  isRemissionRequest: boolean;
  currentPosition: number;
  totalPositions: number;
  submittedAt: string;
  priority: 'high' | 'medium' | 'low';
  version: number;
  technicalValidity: 'valid' | 'questionable' | 'invalid';
};

export function DTDashboard() {
  const { tr, priorityLabel } = useTranslation();
  const navigate = useNavigate();
  const metrics = useData<ValidationMetrics>('/dashboard?role=dt');
  const queue = useData<{ requests: ValidationRequest[]; total: number }>('/requests?view=decisions&stage=dt');

  const validityLabel = (v: string | undefined) => {
    if (v === 'valid') return tr('Conforme', 'Valid');
    if (v === 'questionable') return tr('À vérifier', 'Questionable');
    if (v === 'invalid') return tr('Incomplet', 'Invalid');
    return tr('Conforme', 'Valid');
  };

  const unavailableMetrics: Metric[] = [
    { label: tr('En attente de validation', 'Awaiting validation'), value: null, hint: tr('Données indisponibles', 'Data unavailable') },
    { label: tr('Lettres à signer', 'Letters to sign'), value: null, hint: tr('Données indisponibles', 'Data unavailable') },
    { label: tr('Projets de remise', 'Remission drafts'), value: null, hint: tr('Données indisponibles', 'Data unavailable') },
    { label: tr('Validés ce mois', 'Validated this month'), value: null, hint: tr('Données indisponibles', 'Data unavailable') },
  ];

  const dashboardMetrics: Metric[] = metrics.data
    ? [
        { label: tr('En attente de validation', 'Awaiting validation'), value: metrics.data.awaitingValidation.toString(), hint: tr('Dossiers nécessitant votre validation', 'Requests requiring your validation') },
        {
          label: tr('Lettres à signer', 'Letters to sign'),
          value: metrics.data.lettersToSign.toString(),
          hint: tr('Signatures en attente', 'Pending signatures'),
          tone: (metrics.data.lettersToSign > 3 ? 'amber' : 'green') as 'amber' | 'green',
        },
        { label: tr('Projets de remise', 'Remission drafts'), value: metrics.data.remissionDrafts.toString(), hint: tr('Demandes de remise gracieuse', 'Remise gracieuse requests') },
        { label: tr('Validés ce mois', 'Validated this month'), value: metrics.data.validatedThisMonth.toString(), hint: tr('Vos validations du mois', 'Your validations this month'), tone: 'green' as const },
      ]
    : unavailableMetrics;

  return (
    <DashboardLayout
      eyebrow={tr('DT — Directeur Technique', 'DT — Technical Director')}
      title={tr('Tableau de bord — Validation technique', 'Technical validation dashboard')}
      description={tr(
        'Validez les notes techniques, signez les lettres d’accord/rejet et visez les projets de décisions de remise gracieuse.',
        'Validate notes and manage letters requiring DT action and signature.',
      )}
      action={
        <Link
          className="page-icon-button"
          to="/decisions"
          aria-label={tr('Ouvrir l’espace de décision', 'Open the decision workspace')}
          title={tr('Ouvrir l’espace de décision', 'Open the decision workspace')}
        >
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      }
      metrics={dashboardMetrics}
    >
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>{tr('En attente de validation', 'Awaiting validation')}</h2>
            <div className="panel-actions">
              <button type="button" onClick={queue.reload}>{tr('Actualiser', 'Refresh')}</button>
            </div>
          </div>

          <Load state={queue} />
          {queue.data && (
            <>
              <div className="queue-summary">
                <p>{tr('Total des dossiers :', 'Total requests:')} <strong>{queue.data.total}</strong></p>
                {metrics.data && metrics.data.lettersToSign > 0 && (
                  <p className="actor-note">
                    {tr(`Lettres à signer : ${metrics.data.lettersToSign}`, `Letters requiring signature: ${metrics.data.lettersToSign}`)}
                  </p>
                )}
                {metrics.data && metrics.data.remissionDrafts > 0 && (
                  <p className="actor-note">
                    {tr(`Projets de remise gracieuse à viser : ${metrics.data.remissionDrafts}`, `Remission drafts to review: ${metrics.data.remissionDrafts}`)}
                  </p>
                )}
              </div>

              <table className="data-table">
                <thead>
                  <tr>
                    <th>{tr('Référence', 'Reference')}</th>
                    <th>{tr('Employeur', 'Employer')}</th>
                    <th>{tr('Statut', 'Status')}</th>
                    <th>{tr('Visa S-DCT', 'S-DCT endorsement')}</th>
                    <th>{tr('Signature', 'Letter status')}</th>
                    <th>{tr('Nature', 'Request type')}</th>
                    <th>{tr('Conformité', 'Technical validity')}</th>
                    <th>{tr('Position', 'Position in chain')}</th>
                    <th>{tr('Priorité', 'Priority')}</th>
                    <th>{tr('Actions', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.data.requests.map((request) => (
                    <tr key={request.id} className={request.priority === 'high' ? 'high-priority' : ''}>
                      <td>
                        <Link to={`/requests/${request.id}`}>{request.reference}</Link>
                      </td>
                      <td>{request.employerName}</td>
                      <td><StatusChip status={request.status} /></td>
                      <td className="endorsement-summary">{request.sdctEndorsement || '—'}</td>
                      <td>
                        {request.requiresSignature ? (
                          <span className="signature-required">{tr('Signature requise', 'Signature required')}</span>
                        ) : (
                          <span className="signature-not-required">{tr('Aucune signature requise', 'No signature needed')}</span>
                        )}
                      </td>
                      <td>
                        {request.isRemissionRequest ? (
                          <span className="remission-badge">{tr('Remise', 'Remission')}</span>
                        ) : (
                          <span className="standard-badge">{tr('Standard', 'Standard')}</span>
                        )}
                      </td>
                      <td>
                        <span className={`validity-badge ${request.technicalValidity || 'valid'}`}>
                          {validityLabel(request.technicalValidity)}
                        </span>
                      </td>
                      <td>
                        <div className="chain-position">
                          <span>{tr(`Étape ${request.currentPosition} / ${request.totalPositions}`, `Step ${request.currentPosition} of ${request.totalPositions}`)}</span>
                          <div className="chain-progress">
                            <div
                              className="chain-bar"
                              style={{ width: `${(request.currentPosition / request.totalPositions) * 100}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`priority-badge ${request.priority}`}>
                          {priorityLabel(request.priority)}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => navigate(`/decisions?requestId=${encodeURIComponent(request.id)}`)}
                          className="primary-button"
                        >
                          {tr('Valider', 'Validate')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {!queue.data.requests.length && (
                <p className="empty-state">
                  {tr('Aucun dossier en attente de votre validation.', 'No requests awaiting your validation.')}
                </p>
              )}
            </>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>{tr('Indicateurs de pilotage DT', 'Validation workload')}</h2>
          </div>

          <Load state={metrics} />
          {metrics.data && (
            <div className="workload-stats">
              <div className="stat-card">
                <h3>{tr('En attente', 'Awaiting validation')}</h3>
                <p className="stat-value">{metrics.data.awaitingValidation}</p>
                <p className="stat-label">{tr('Dossiers en file', 'Requests in queue')}</p>
              </div>

              <div className="stat-card">
                <h3>{tr('Lettres à signer', 'Letters to sign')}</h3>
                <p className="stat-value">{metrics.data.lettersToSign}</p>
                <p className="stat-label">{tr('Signatures en attente', 'Pending signatures')}</p>
              </div>

              <div className="stat-card">
                <h3>{tr('Projets de remise', 'Remission drafts')}</h3>
                <p className="stat-value">{metrics.data.remissionDrafts}</p>
                <p className="stat-label">{tr('Revues spécifiques', 'Special reviews needed')}</p>
              </div>

              <div className="stat-card">
                <h3>{tr('Validés ce mois', 'Validated this month')}</h3>
                <p className="stat-value">{metrics.data.validatedThisMonth}</p>
                <p className="stat-label">{tr('Vos validations', 'Your validations')}</p>
              </div>

              <div className="stat-card">
                <h3>{tr('Délai moyen', 'Average validation time')}</h3>
                <p className="stat-value">{metrics.data.averageValidationTime}</p>
                <p className="stat-label">{tr('Durée moyenne d’instruction', 'Mean processing delay')}</p>
              </div>

              <div className="stat-card">
                <h3>{tr('Taux d’accord CNPS', 'CNPS approval rate')}</h3>
                <p className="stat-value">
                  {metrics.data.approvalRate != null ? `${metrics.data.approvalRate}%` : '—'}
                </p>
                <p className="stat-label">
                  {tr(`${metrics.data.totalSubmitted ?? 0} dossiers soumis`, `${metrics.data.totalSubmitted ?? 0} submitted dossiers`)}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
