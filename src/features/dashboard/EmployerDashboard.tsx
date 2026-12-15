import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from '../../i18n/I18nContext';
import { StatusChip } from '../../components/ui/StatusChip';
import { useData } from '../actors/common';
import { DashboardLayout } from './DashboardLayout';
import { useNewRequestModal } from '../deposit/NewRequestModalContext';
import type { Metric } from '../../types/domain';

interface ActivePlanSummary {
  id: string;
  state: string;
  scheduled: string;
  reference: string;
  paid: string;
}

interface NextInstalment {
  amount: string;
  dueDate: string;
  position: number;
  planId: string;
  reference: string;
}

interface NotificationItem {
  id: string;
  message: string;
  created_at: string;
  read_at: string | null;
}

interface EmployerDashboardData {
  totalRequests: number;
  underReview: number;
  actionRequired: number;
  nextAmountDue: string | null;
  nextInstalment?: NextInstalment | null;
  activePlan?: ActivePlanSummary | null;
  notifications?: NotificationItem[];
}

interface RecentRequest {
  id: string;
  reference: string;
  status: string;
  submittedAt: string;
  debtAmount: string;
}

export function EmployerDashboard() {
  const { tr, formatMoney, formatDate, statusLabel } = useTranslation();
  const { openNewRequestModal } = useNewRequestModal();
  const dashboard = useData<EmployerDashboardData>('/dashboard?role=employer');
  const requests = useData<{ items: RecentRequest[] }>('/requests?status=Action required,Under review');

  const d = dashboard.data;

  const dashboardMetrics: Metric[] = d
    ? [
        {
          label: tr('Demandes totales', 'Total requests'),
          value: (d.totalRequests ?? 0).toString(),
          hint: tr('Toutes vos demandes de moratoire', 'All your moratorium requests'),
        },
        {
          label: tr('En cours d’instruction', 'Under review'),
          value: (d.underReview ?? 0).toString(),
          hint: tr('Dossiers en cours de traitement', 'Files currently being processed'),
          tone: 'blue' as const,
        },
        {
          label: tr('Action requise', 'Action required'),
          value: (d.actionRequired ?? 0).toString(),
          hint: tr('Dossiers à corriger ou compléter', 'Files requiring correction or documents'),
          tone: ((d.actionRequired ?? 0) > 0 ? 'red' : 'green') as 'red' | 'green',
        },
        {
          label: tr('Prochaine échéance', 'Next instalment'),
          value: d.nextInstalment ? formatMoney(d.nextInstalment.amount) : '—',
          hint: d.nextInstalment
            ? tr(`Date limite : ${formatDate(d.nextInstalment.dueDate)}`, `Due date: ${formatDate(d.nextInstalment.dueDate)}`)
            : tr('Aucun impayé immédiat', 'No immediate instalment due'),
          tone: d.nextInstalment && new Date(d.nextInstalment.dueDate) < new Date() ? 'red' : undefined,
        },
      ]
    : [
        { label: tr('Demandes totales', 'Total requests'), value: '0', hint: tr('Toutes vos demandes de moratoire', 'All your moratorium requests') },
        { label: tr('En cours d’instruction', 'Under review'), value: '0', hint: tr('Dossiers en cours de traitement', 'Files currently being processed'), tone: 'blue' as const },
        { label: tr('Action requise', 'Action required'), value: '0', hint: tr('Dossiers à corriger ou compléter', 'Files requiring correction or documents'), tone: 'green' as const },
        { label: tr('Prochaine échéance', 'Next instalment'), value: '—', hint: tr('Aucun impayé immédiat', 'No immediate instalment due') },
      ];

  const plan = d?.activePlan;
  const planScheduled = BigInt(plan?.scheduled || '0');
  const planPaid = BigInt(plan?.paid || '0');
  const percent = planScheduled > 0n ? Math.min(100, Number((planPaid * 100n) / planScheduled)) : 0;

  return (
    <DashboardLayout
      eyebrow={tr('Portail Employeur', 'Employer portal')}
      title={tr('Tableau de bord', 'Dashboard')}
      description={tr(
        'Suivez l’avancement de vos demandes de moratoire, vos actions requises et vos échéances de paiement.',
        'Track your moratorium requests, required actions, and upcoming payment instalments.',
      )}
      action={
        <button className="primary-button" type="button" onClick={openNewRequestModal}>
          {tr('+ Nouvelle demande', '+ New request')}
        </button>
      }
      metrics={dashboardMetrics}
    >
      <div>
        <section className="panel">
          <div className="panel-header">
            <h2>{tr('Mes demandes récentes', 'Recent requests')}</h2>
            <Link
              className="page-icon-button"
              to="/requests"
              aria-label={tr('Voir toutes les demandes', 'View all requests')}
              title={tr('Voir toutes les demandes', 'View all requests')}
            >
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>

          {requests.data && requests.data.items.length > 0 ? (
            <table className="data-table">
              <thead>
                <tr>
                  <th>{tr('Référence', 'Reference')}</th>
                  <th>{tr('Statut', 'Status')}</th>
                  <th>{tr('Dette déclarée', 'Declared debt')}</th>
                  <th>{tr('Date soumission', 'Submitted on')}</th>
                </tr>
              </thead>
              <tbody>
                {requests.data.items.slice(0, 5).map((request) => (
                  <tr key={request.id}>
                    <td>
                      <Link to={`/requests/${request.id}`}>{request.reference}</Link>
                    </td>
                    <td><StatusChip status={request.status} /></td>
                    <td>{formatMoney(request.debtAmount)}</td>
                    <td>{formatDate(request.submittedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="empty-state">
              {tr('Aucune demande en cours d’action', 'No active requests requiring attention')}
            </p>
          )}
        </section>
      </div>

      <div className="employer-bottom-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>{tr('Avancement du moratoire', 'Moratorium progress')}</h2>
            <Link
              className="page-icon-button"
              to="/payments"
              aria-label={tr('Consulter l’échéancier', 'View payment schedule')}
              title={tr('Consulter l’échéancier', 'View payment schedule')}
            >
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>

          {plan ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--sifor-text, #355342)' }}>
                  {tr('Moratoire', 'Moratorium')} <strong>{plan.reference}</strong> ({statusLabel(plan.state)})
                </span>
                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--sifor-accent, #14583d)' }}>
                  {tr(`${percent}% réglé`, `${percent}% paid`)}
                </span>
              </div>

              <div style={{ width: '100%', height: 10, background: 'var(--sifor-soft, #e6ede9)', borderRadius: 999, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${percent}%`,
                    height: '100%',
                    background: 'var(--sifor-accent, #14583d)',
                    borderRadius: 999,
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--sifor-muted, #617769)' }}>
                <span>{tr('Payé :', 'Paid:')} <strong>{formatMoney(plan.paid)}</strong></span>
                <span>{tr('Total :', 'Total:')} <strong>{formatMoney(plan.scheduled)}</strong></span>
              </div>

              {d?.nextInstalment && (
                <div style={{ background: 'var(--sifor-selected, #f0f7f3)', border: '1px solid var(--sifor-border, #b7d7c6)', borderRadius: 8, padding: '10px 12px', fontSize: 12, color: 'var(--sifor-text, #20372b)' }}>
                  <strong>{tr('Prochaine mensualité : ', 'Next instalment: ')}</strong>
                  {formatMoney(d.nextInstalment.amount)} {tr('avant le', 'due by')}{' '}
                  <strong>{formatDate(d.nextInstalment.dueDate)}</strong>
                </div>
              )}

              <Link
                className="secondary-button"
                to={`/payments/${plan.id}`}
                style={{ alignSelf: 'flex-start', marginTop: 4 }}
              >
                {tr('Ouvrir mon échéancier complet →', 'Open full payment schedule →')}
              </Link>
            </div>
          ) : (
            <div style={{ padding: '12px 0' }}>
              <p className="empty-state" style={{ marginBottom: 12 }}>
                {tr('Aucun plan d’apurement actif.', 'No active payment plan.')}
              </p>
              <p style={{ fontSize: 12, color: 'var(--sifor-muted, #617769)', margin: 0 }}>
                {tr(
                  'Dès qu’une demande de moratoire est approuvée par la CNPS, votre échéancier mensuel s’affichera ici.',
                  'As soon as a moratorium request is approved by CNPS, your monthly payment schedule will appear here.',
                )}
              </p>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>{tr('Activité récente', 'Recent activity')}</h2>
            <Link
              className="page-icon-button"
              to="/notifications"
              aria-label={tr('Voir toutes les notifications', 'View all notifications')}
              title={tr('Voir toutes les notifications', 'View all notifications')}
            >
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>

          {d?.notifications && d.notifications.length > 0 ? (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {d.notifications.map((n) => (
                <li
                  key={n.id}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: n.read_at ? 'var(--sifor-bg, #f9fcf9)' : 'var(--sifor-selected, #eef7f2)',
                    border: '1px solid var(--sifor-border, #e1ebe5)',
                    fontSize: 12,
                  }}
                >
                  <div style={{ fontWeight: n.read_at ? 500 : 700, color: 'var(--sifor-text, #1a2e22)', marginBottom: 2 }}>
                    {n.message}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--sifor-muted, #7a8e81)' }}>
                    {formatDate(n.created_at)}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-state">
              {tr('Aucune notification récente', 'No recent notifications')}
            </p>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
