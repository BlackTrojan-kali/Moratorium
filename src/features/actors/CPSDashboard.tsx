import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../../i18n/I18nContext';
import { DashboardLayout } from '../dashboard/DashboardLayout';
import { Load, useData } from './common';
import type { Metric } from '../../types/domain';

type CPSMetrics = {
  activePlans: number;
  dueThisMonth: number;
  overdue: number;
  recoveredYTD: string;
};

type DepositConfirmation = {
  id: string;
  reference: string;
  employerName: string;
  depositAmount: string;
  submittedAt: string;
};

export function CPSDashboard() {
  const { tr, formatMoney, formatDate } = useTranslation();
  const metrics = useData<CPSMetrics>('/dashboard?role=cps');
  const deposits = useData<{ items: DepositConfirmation[] }>('/dashboard?view=deposits');

  const dashboardMetrics: Metric[] = metrics.data
    ? [
        {
          label: tr('Plans actifs', 'Active plans'),
          value: metrics.data.activePlans.toString(),
          hint: tr('Plans de paiement en cours', 'Active payment plans'),
        },
        {
          label: tr('Échéances du mois', 'Due this month'),
          value: metrics.data.dueThisMonth.toString(),
          hint: tr('Mensualités attendues ce mois', 'Instalments due this month'),
          tone: (metrics.data.dueThisMonth > 10 ? 'amber' : 'green') as 'amber' | 'green',
        },
        {
          label: tr('En retard', 'Overdue'),
          value: metrics.data.overdue.toString(),
          hint: tr('Échéances échues impayées', 'Overdue instalments'),
          tone: (metrics.data.overdue > 0 ? 'red' : 'green') as 'red' | 'green',
        },
        {
          label: tr('Recouvré (année)', 'Recovered YTD'),
          value: formatMoney(metrics.data.recoveredYTD),
          hint: tr('Total recouvré cette année', 'Total recovered this year'),
        },
      ]
    : [
        { label: tr('Plans actifs', 'Active plans'), value: '0', hint: tr('Plans de paiement en cours', 'Active payment plans') },
        { label: tr('Échéances du mois', 'Due this month'), value: '0', hint: tr('Mensualités attendues ce mois', 'Instalments due this month'), tone: 'green' as const },
        { label: tr('En retard', 'Overdue'), value: '0', hint: tr('Échéances échues impayées', 'Overdue instalments'), tone: 'green' as const },
        { label: tr('Recouvré (année)', 'Recovered YTD'), value: formatMoney('0'), hint: tr('Total recouvré cette année', 'Total recovered this year') },
      ];

  return (
    <DashboardLayout
      eyebrow={tr('Espace CPS', 'CPS workspace')}
      title={tr('Tableau de bord', 'Dashboard')}
      description={tr(
        'Émettez les avis motivés, vérifiez les acomptes et suivez l’exécution des moratoires.',
        'Issue reasoned opinions and monitor moratorium execution.',
      )}
      action={
        <Link
          className="page-icon-button"
          to="/deposits"
          aria-label={tr('Ouvrir la file des acomptes', 'Open the deposit queue')}
          title={tr('Ouvrir la file des acomptes', 'Open the deposit queue')}
        >
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      }
      metrics={dashboardMetrics}
    >
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>{tr('Confirmations d’acompte', 'Deposit confirmations')}</h2>
            <Link
              className="page-icon-button"
              to="/deposits"
              aria-label={tr('Voir toutes les confirmations d’acompte', 'View all deposit confirmations')}
              title={tr('Voir toutes les confirmations d’acompte', 'View all deposit confirmations')}
            >
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>

          <Load state={deposits} />
          {deposits.data && deposits.data.items.length > 0 ? (
            <table className="data-table">
              <thead>
                <tr>
                  <th>{tr('Référence', 'Reference')}</th>
                  <th>{tr('Employeur', 'Employer')}</th>
                  <th>{tr('Montant acompte', 'Deposit amount')}</th>
                  <th>{tr('Soumis le', 'Submitted')}</th>
                  <th>{tr('Action', 'Action')}</th>
                </tr>
              </thead>
              <tbody>
                {deposits.data.items.slice(0, 5).map((deposit) => (
                  <tr key={deposit.id}>
                    <td>
                      <Link to={`/requests/${deposit.id}`}>{deposit.reference}</Link>
                    </td>
                    <td>{deposit.employerName}</td>
                    <td>{formatMoney(deposit.depositAmount)}</td>
                    <td>{formatDate(deposit.submittedAt)}</td>
                    <td>
                      <Link to="/deposits">{tr('Vérifier', 'Confirm')}</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="empty-state">
              {tr('Aucun acompte en attente de confirmation', 'No deposits pending confirmation')}
            </p>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>{tr('Suivi des paiements', 'Payment monitoring')}</h2>
            <Link
              className="page-icon-button"
              to="/payment-plans"
              aria-label={tr('Voir les plans de paiement', 'View payment plans')}
              title={tr('Voir les plans de paiement', 'View payment plans')}
            >
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>

          <div className="workload-stats">
            <div className="stat-card">
              <h3>{tr('Plans actifs', 'Active plans')}</h3>
              <p className="stat-value">{metrics.data?.activePlans || 0}</p>
              <p className="stat-label">{tr('Plans de paiement', 'Payment plans')}</p>
            </div>

            <div className="stat-card">
              <h3>{tr('Échéances du mois', 'Due this month')}</h3>
              <p className="stat-value">{metrics.data?.dueThisMonth || 0}</p>
              <p className="stat-label">{tr('Mensualités', 'Instalments')}</p>
            </div>

            <div className="stat-card">
              <h3>{tr('En retard', 'Overdue')}</h3>
              <p className="stat-value">{metrics.data?.overdue || 0}</p>
              <p className="stat-label">{tr('À relancer', 'Require attention')}</p>
            </div>

            <div className="stat-card">
              <h3>{tr('Recouvré (année)', 'Recovered YTD')}</h3>
              <p className="stat-value">{formatMoney(metrics.data?.recoveredYTD || '0')}</p>
              <p className="stat-label">{tr('Total recouvré', 'Total recovered')}</p>
            </div>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
