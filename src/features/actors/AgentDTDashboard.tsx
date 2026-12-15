import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../app/AuthContext';
import { useTranslation } from '../../i18n/I18nContext';
import { StatusChip } from '../../components/ui/StatusChip';
import { DashboardLayout } from '../dashboard/DashboardLayout';
import { Load, useData } from './common';
import type { Metric } from '../../types/domain';
import { api } from '../../app/api';

type ProcessingMetrics = {
  assignedToMe: number;
  unassigned: number;
  awaitingEmployer: number;
  over7Days: number;
  averageProcessingTime: string;
};

type ProcessingRequest = {
  id: string;
  reference: string;
  employerName: string;
  status: string;
  submittedAt: string;
  processorId: string | null;
  assignedTo: string | null;
  documentCompleteness: number;
  priority: 'high' | 'medium' | 'low';
  daysInQueue: number;
  version: number;
};

export function AgentDTDashboard() {
  const { user } = useAuth();
  const { tr, priorityLabel } = useTranslation();
  const metrics = useData<ProcessingMetrics>('/dashboard?role=agent_dt');
  const queue = useData<{ requests: ProcessingRequest[]; total: number }>('/requests?view=work-queue');
  const [selectedRequest, setSelectedRequest] = useState<ProcessingRequest | null>(null);
  const [claimError, setClaimError] = useState('');

  const unavailableMetrics: Metric[] = [
    { label: tr('Assignés à moi', 'Assigned to me'), value: null, hint: tr('Données indisponibles', 'Data unavailable') },
    { label: tr('Non assignés', 'Unassigned'), value: null, hint: tr('Données indisponibles', 'Data unavailable') },
    { label: tr('En attente employeur', 'Awaiting employer'), value: null, hint: tr('Données indisponibles', 'Data unavailable') },
    { label: tr('Plus de 7 jours', 'Over 7 days'), value: null, hint: tr('Données indisponibles', 'Data unavailable') },
  ];

  const dashboardMetrics: Metric[] = metrics.data
    ? [
        { label: tr('Assignés à moi', 'Assigned to me'), value: metrics.data.assignedToMe.toString(), hint: tr('Dossiers à instruire', 'Requests requiring your review') },
        { label: tr('Non assignés', 'Unassigned'), value: metrics.data.unassigned.toString(), hint: tr('Dossiers disponibles dans la file', 'Requests not yet assigned') },
        { label: tr('En attente employeur', 'Awaiting employer'), value: metrics.data.awaitingEmployer.toString(), hint: tr('Compléments demandés', 'Waiting for employer response') },
        {
          label: tr('Plus de 7 jours', 'Over 7 days'),
          value: metrics.data.over7Days.toString(),
          hint: tr('Dossiers prioritaires à traiter', 'Requests needing attention'),
          tone: (metrics.data.over7Days > 5 ? 'red' : 'amber') as 'red' | 'amber',
        },
      ]
    : unavailableMetrics;

  const handleClaimRequest = async (requestId: string) => {
    try {
      const request = queue.data?.requests.find((item) => item.id === requestId);
      if (!request) return;
      await api(`/requests/${requestId}/claim`, { version: request.version });
      queue.reload();
      metrics.reload();
      setClaimError('');
    } catch {
      setClaimError(tr('Impossible de prendre en charge ce dossier. Veuillez réessayer.', 'Failed to claim request. Please try again.'));
    }
  };

  const handleReleaseRequest = async (requestId: string) => {
    try {
      const request = queue.data?.requests.find((item) => item.id === requestId);
      if (!request) return;
      await api(`/requests/${requestId}/release`, { version: request.version });
      queue.reload();
      metrics.reload();
      setClaimError('');
    } catch {
      setClaimError(tr('Impossible de libérer ce dossier. Veuillez réessayer.', 'Failed to release request. Please try again.'));
    }
  };

  return (
    <DashboardLayout
      eyebrow="AGENT (DT)"
      title={tr('File de traitement', 'Processing work queue')}
      description={tr(
        'Instruisez les dossiers assignés, vérifiez la complétude documentaire et préparez vos recommandations.',
        'Review assigned moratorium files, check completeness, and prepare recommendations.',
      )}
      action={
        <Link
          className="page-icon-button"
          to="/assignments"
          aria-label={tr('Voir tous mes dossiers', 'View all assignments')}
          title={tr('Voir tous mes dossiers', 'View all assignments')}
        >
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      }
      metrics={dashboardMetrics}
    >
      {claimError && <p role="alert" className="actor-note">{claimError}</p>}

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>{tr('File d’instruction', 'Processing queue')}</h2>
            <div className="panel-actions">
              <button type="button" onClick={queue.reload}>{tr('Actualiser', 'Refresh')}</button>
            </div>
          </div>

          <Load state={queue} />
          {queue.data && (
            <>
              <div className="queue-summary">
                <p>{tr('Total des dossiers :', 'Total requests:')} <strong>{queue.data.total}</strong></p>
              </div>

              <table className="data-table">
                <thead>
                  <tr>
                    <th>{tr('Référence', 'Reference')}</th>
                    <th>{tr('Employeur', 'Employer')}</th>
                    <th>{tr('Statut', 'Status')}</th>
                    <th>{tr('Assigné à', 'Assigned to')}</th>
                    <th>{tr('Pièces', 'Documents')}</th>
                    <th>{tr('Priorité', 'Priority')}</th>
                    <th>{tr('Délai', 'Days in queue')}</th>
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
                      <td>{request.assignedTo || tr('Non assigné', 'Unassigned')}</td>
                      <td>
                        <div className="completeness-indicator">
                          <div className="completeness-bar">
                            <div style={{ width: `${request.documentCompleteness}%` }} />
                          </div>
                          <span>{request.documentCompleteness}%</span>
                        </div>
                      </td>
                      <td>
                        <span className={`priority-badge ${request.priority}`}>
                          {priorityLabel(request.priority)}
                        </span>
                      </td>
                      <td className={request.daysInQueue > 7 ? 'overdue' : ''}>
                        {tr(`${request.daysInQueue} j`, `${request.daysInQueue} days`)}
                      </td>
                      <td>
                        {request.processorId === user?.id ? (
                          <button
                            type="button"
                            onClick={() => handleReleaseRequest(request.id)}
                            className="secondary-button"
                          >
                            {tr('Libérer', 'Release')}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleClaimRequest(request.id)}
                            className="primary-button"
                          >
                            {tr('Prendre', 'Claim')}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {!queue.data.requests.length && (
                <p className="empty-state">
                  {tr('Aucun dossier dans la file de traitement.', 'No requests in the processing queue.')}
                </p>
              )}
            </>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>{tr('Synthèse de charge', 'Workload summary')}</h2>
          </div>

          <Load state={metrics} />
          {metrics.data && (
            <div className="workload-stats">
              <div className="stat-card">
                <h3>{tr('Mes dossiers', 'My assignments')}</h3>
                <p className="stat-value">{metrics.data.assignedToMe}</p>
                <p className="stat-label">{tr('Dossiers actifs', 'Active requests')}</p>
              </div>

              <div className="stat-card">
                <h3>{tr('Temps moyen', 'Average processing time')}</h3>
                <p className="stat-value">{metrics.data.averageProcessingTime}</p>
                <p className="stat-label">{tr('Par dossier', 'Per request')}</p>
              </div>

              <div className="stat-card">
                <h3>{tr('À surveiller', 'Needs attention')}</h3>
                <p className="stat-value">{metrics.data.over7Days}</p>
                <p className="stat-label">{tr('Plus de 7 jours', 'Over 7 days')}</p>
              </div>

              <div className="stat-card">
                <h3>{tr('Non assignés', 'Unassigned')}</h3>
                <p className="stat-value">{metrics.data.unassigned}</p>
                <p className="stat-label">{tr('À prendre en charge', 'Available to claim')}</p>
              </div>
            </div>
          )}
        </section>
      </div>

      {selectedRequest && (
        <section className="panel">
          <div className="panel-header">
            <h2>{tr('Détails du dossier :', 'Request details:')} {selectedRequest.reference}</h2>
            <button type="button" onClick={() => setSelectedRequest(null)}>{tr('Fermer', 'Close')}</button>
          </div>
          <div className="request-preview">
            <p><strong>{tr('Employeur :', 'Employer:')}</strong> {selectedRequest.employerName}</p>
            <p><strong>{tr('Statut :', 'Status:')}</strong> <StatusChip status={selectedRequest.status} /></p>
            <p><strong>{tr('Complétude :', 'Document completeness:')}</strong> {selectedRequest.documentCompleteness}%</p>
            <p><strong>{tr('Jours en file :', 'Days in queue:')}</strong> {selectedRequest.daysInQueue}</p>
            <Link to={`/requests/${selectedRequest.id}`} className="primary-button">
              {tr('Ouvrir le dossier complet', 'Open full request')}
            </Link>
          </div>
        </section>
      )}
    </DashboardLayout>
  );
}
