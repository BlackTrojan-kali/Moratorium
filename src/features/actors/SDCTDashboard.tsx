import { ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/I18nContext';
import { StatusChip } from '../../components/ui/StatusChip';
import { DashboardLayout } from '../dashboard/DashboardLayout';
import { Load, useData } from './common';
import type { Metric } from '../../types/domain';

type EndorsementMetrics = {
  awaitingEndorsement: number;
  returned: number;
  endorsedThisMonth: number;
  averageReviewTime: string;
  pendingLetters: number;
};

type EndorsementRequest = {
  id: string;
  reference: string;
  employerName: string;
  status: string;
  ceceaOpinion: string;
  endorsementStatus: string;
  draftLetter: string | null;
  currentPosition: number;
  totalPositions: number;
  submittedAt: string;
  priority: 'high' | 'medium' | 'low';
  version: number;
  technicalComplexity: 'low' | 'medium' | 'high';
};

export function SDCTDashboard() {
  const { tr, priorityLabel } = useTranslation();
  const navigate = useNavigate();
  const metrics = useData<EndorsementMetrics>('/dashboard?role=s_dct');
  const queue = useData<{ requests: EndorsementRequest[]; total: number }>('/requests?view=decisions&stage=s_dct');

  const unavailableMetrics: Metric[] = [
    { label: tr('En attente de visa', 'Awaiting endorsement'), value: null, hint: tr('Données indisponibles', 'Data unavailable') },
    { label: tr('Retournés', 'Returned'), value: null, hint: tr('Données indisponibles', 'Data unavailable') },
    { label: tr('Visés ce mois', 'Endorsed this month'), value: null, hint: tr('Données indisponibles', 'Data unavailable') },
    { label: tr('Délai moyen', 'Average review time'), value: null, hint: tr('Données indisponibles', 'Data unavailable') },
  ];

  const dashboardMetrics: Metric[] = metrics.data
    ? [
        { label: tr('En attente de visa', 'Awaiting endorsement'), value: metrics.data.awaitingEndorsement.toString(), hint: tr('Dossiers nécessitant votre visa', 'Requests requiring your endorsement') },
        { label: tr('Retournés', 'Returned'), value: metrics.data.returned.toString(), hint: tr('Dossiers renvoyés pour complément', 'Requests returned for review'), tone: 'amber' as const },
        { label: tr('Visés ce mois', 'Endorsed this month'), value: metrics.data.endorsedThisMonth.toString(), hint: tr('Vos visas accordés ce mois', 'Your endorsements this month'), tone: 'green' as const },
        { label: tr('Délai moyen', 'Average review time'), value: metrics.data.averageReviewTime, hint: tr('Temps moyen de traitement', 'Your average processing time') },
      ]
    : unavailableMetrics;

  return (
    <DashboardLayout
      eyebrow="S-DCT"
      title={tr('Tableau de bord — Visa S-DCT', 'Endorsement dashboard')}
      description={tr(
        'Appréciez et visez les notes techniques et projets de lettres issus de la chaîne d’instruction.',
        'Assess and endorse notes and draft letters from the approval chain.',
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
            <h2>{tr('En attente de visa', 'Awaiting endorsement')}</h2>
            <div className="panel-actions">
              <button type="button" onClick={queue.reload}>{tr('Actualiser', 'Refresh')}</button>
            </div>
          </div>

          <Load state={queue} />
          {queue.data && (
            <>
              <div className="queue-summary">
                <p>{tr('Total des dossiers :', 'Total requests:')} <strong>{queue.data.total}</strong></p>
                {metrics.data && metrics.data.pendingLetters > 0 && (
                  <p className="actor-note">
                    {tr(`Projets de lettres à viser : ${metrics.data.pendingLetters}`, `Draft letters pending review: ${metrics.data.pendingLetters}`)}
                  </p>
                )}
              </div>

              <table className="data-table">
                <thead>
                  <tr>
                    <th>{tr('Référence', 'Reference')}</th>
                    <th>{tr('Employeur', 'Employer')}</th>
                    <th>{tr('Statut', 'Status')}</th>
                    <th>{tr('Avis CE / CEA', 'CE/CEA opinion')}</th>
                    <th>{tr('Projet de lettre', 'Draft letter')}</th>
                    <th>{tr('Complexité', 'Technical complexity')}</th>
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
                      <td className="opinion-summary">{request.ceceaOpinion || '—'}</td>
                      <td>
                        {request.draftLetter ? (
                          <span className="letter-present">{tr('Prêt pour revue', 'Ready for review')}</span>
                        ) : (
                          <span className="letter-pending">{tr('En attente', 'Pending')}</span>
                        )}
                      </td>
                      <td>
                        <span className={`complexity-badge ${request.technicalComplexity || 'low'}`}>
                          {priorityLabel(request.technicalComplexity || 'low')}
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
                          {tr('Viser', 'Endorse')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {!queue.data.requests.length && (
                <p className="empty-state">
                  {tr('Aucun dossier en attente de votre visa.', 'No requests awaiting your endorsement.')}
                </p>
              )}
            </>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>{tr('Performance des visas', 'Endorsement performance')}</h2>
          </div>

          <Load state={metrics} />
          {metrics.data && (
            <div className="workload-stats">
              <div className="stat-card">
                <h3>{tr('En attente de visa', 'Awaiting endorsement')}</h3>
                <p className="stat-value">{metrics.data.awaitingEndorsement}</p>
                <p className="stat-label">{tr('Dossiers en file', 'Requests in queue')}</p>
              </div>

              <div className="stat-card">
                <h3>{tr('Visés ce mois', 'Endorsed this month')}</h3>
                <p className="stat-value">{metrics.data.endorsedThisMonth}</p>
                <p className="stat-label">{tr('Vos visas', 'Your endorsements')}</p>
              </div>

              <div className="stat-card">
                <h3>{tr('Délai moyen', 'Average review time')}</h3>
                <p className="stat-value">{metrics.data.averageReviewTime}</p>
                <p className="stat-label">{tr('Efficacité', 'Processing efficiency')}</p>
              </div>

              <div className="stat-card">
                <h3>{tr('Lettres en attente', 'Pending letters')}</h3>
                <p className="stat-value">{metrics.data.pendingLetters}</p>
                <p className="stat-label">{tr('Projets à viser', 'Drafts to review')}</p>
              </div>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
