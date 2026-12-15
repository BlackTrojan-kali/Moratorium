import { ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/I18nContext';
import { StatusChip } from '../../components/ui/StatusChip';
import { DashboardLayout } from '../dashboard/DashboardLayout';
import { Load, useData } from './common';
import type { Metric } from '../../types/domain';

type OpinionMetrics = {
  awaitingDecision: number;
  returned: number;
  approvedThisMonth: number;
  averageDecisionTime: string;
  pendingCPSInput: number;
};

type OpinionRequest = {
  id: string;
  reference: string;
  employerName: string;
  status: string;
  agentNotes: string;
  agentRecommendation: string;
  cpsOpinion: string | null;
  currentPosition: number;
  totalPositions: number;
  submittedAt: string;
  priority: 'high' | 'medium' | 'low';
  version: number;
};

export function CECEADashboard() {
  const { tr, priorityLabel } = useTranslation();
  const navigate = useNavigate();
  const metrics = useData<OpinionMetrics>('/dashboard?role=ce_cea');
  const queue = useData<{ requests: OpinionRequest[]; total: number }>('/requests?view=decisions');

  const unavailableMetrics: Metric[] = [
    { label: tr('En attente d’avis', 'Awaiting decision'), value: null, hint: tr('Données indisponibles', 'Data unavailable') },
    { label: tr('Retournés', 'Returned'), value: null, hint: tr('Données indisponibles', 'Data unavailable') },
    { label: tr('Approuvés ce mois', 'Approved this month'), value: null, hint: tr('Données indisponibles', 'Data unavailable') },
    { label: tr('Délai moyen', 'Average decision time'), value: null, hint: tr('Données indisponibles', 'Data unavailable') },
  ];

  const dashboardMetrics: Metric[] = metrics.data
    ? [
        { label: tr('En attente d’avis', 'Awaiting decision'), value: metrics.data.awaitingDecision.toString(), hint: tr('Dossiers nécessitant votre avis', 'Requests requiring your opinion') },
        { label: tr('Retournés', 'Returned'), value: metrics.data.returned.toString(), hint: tr('Dossiers renvoyés pour complément', 'Requests returned for review'), tone: 'amber' as const },
        { label: tr('Approuvés ce mois', 'Approved this month'), value: metrics.data.approvedThisMonth.toString(), hint: tr('Vos avis favorables du mois', 'Your approvals this month'), tone: 'green' as const },
        { label: tr('Délai moyen', 'Average decision time'), value: metrics.data.averageDecisionTime, hint: tr('Temps moyen d’instruction', 'Your average processing time') },
      ]
    : unavailableMetrics;

  return (
    <DashboardLayout
      eyebrow="CE / CEA"
      title={tr('Tableau de bord — Avis technique', 'Opinion review dashboard')}
      description={tr(
        'Analysez les notes de l’AGENT (DT) et émettez votre avis technique dans la chaîne de validation.',
        'Analyse AGENT (DT) notes and provide your opinion for the approval chain.',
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
            <h2>{tr('En attente d’avis technique', 'Awaiting opinion')}</h2>
            <div className="panel-actions">
              <button type="button" onClick={queue.reload}>{tr('Actualiser', 'Refresh')}</button>
            </div>
          </div>

          <Load state={queue} />
          {queue.data && (
            <>
              <div className="queue-summary">
                <p>{tr('Total des dossiers :', 'Total requests:')} <strong>{queue.data.total}</strong></p>
                {metrics.data && metrics.data.pendingCPSInput > 0 && (
                  <p className="actor-note">
                    {tr(`En attente de l’avis CPS : ${metrics.data.pendingCPSInput}`, `Waiting for CPS input: ${metrics.data.pendingCPSInput}`)}
                  </p>
                )}
              </div>

              <table className="data-table">
                <thead>
                  <tr>
                    <th>{tr('Référence', 'Reference')}</th>
                    <th>{tr('Employeur', 'Employer')}</th>
                    <th>{tr('Statut', 'Status')}</th>
                    <th>{tr('Recommandation agent', 'Agent recommendation')}</th>
                    <th>{tr('Avis CPS', 'CPS opinion')}</th>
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
                      <td className="agent-notes">{request.agentRecommendation || '—'}</td>
                      <td>
                        {request.cpsOpinion ? (
                          <span className="cps-opinion-present">{tr('Fourni', 'Provided')}</span>
                        ) : (
                          <span className="cps-opinion-pending">{tr('En attente', 'Pending')}</span>
                        )}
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
                          {tr('Examiner', 'Review')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {!queue.data.requests.length && (
                <p className="empty-state">
                  {tr('Aucun dossier en attente de votre avis.', 'No requests awaiting your opinion.')}
                </p>
              )}
            </>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>{tr('Synthèse de performance', 'Performance summary')}</h2>
          </div>

          <Load state={metrics} />
          {metrics.data && (
            <div className="workload-stats">
              <div className="stat-card">
                <h3>{tr('En attente d’avis', 'Awaiting decision')}</h3>
                <p className="stat-value">{metrics.data.awaitingDecision}</p>
                <p className="stat-label">{tr('Dossiers en file', 'Requests in queue')}</p>
              </div>

              <div className="stat-card">
                <h3>{tr('Approuvés ce mois', 'Approved this month')}</h3>
                <p className="stat-value">{metrics.data.approvedThisMonth}</p>
                <p className="stat-label">{tr('Vos avis favorables', 'Your approvals')}</p>
              </div>

              <div className="stat-card">
                <h3>{tr('Délai moyen', 'Average decision time')}</h3>
                <p className="stat-value">{metrics.data.averageDecisionTime}</p>
                <p className="stat-label">{tr('Efficacité de traitement', 'Processing efficiency')}</p>
              </div>

              <div className="stat-card">
                <h3>{tr('Retournés', 'Returned')}</h3>
                <p className="stat-value">{metrics.data.returned}</p>
                <p className="stat-label">{tr('Dossiers renvoyés', 'Requests returned')}</p>
              </div>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
