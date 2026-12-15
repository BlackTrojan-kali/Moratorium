import { ArrowRight, RefreshCw } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from '../../i18n/I18nContext';
import { StatusChip } from '../../components/ui/StatusChip';
import { Load, useData } from './common';
import {
  percentOf,
  type DGDashboardData,
  type DGRequestRow,
} from '../../pages/dg/dgShared';
import '../../styles/dg.css';

export function DGDashboard() {
  const { tr, formatMoney, routeLabel } = useTranslation();
  const navigate = useNavigate();
  const metrics = useData<DGDashboardData>('/dashboard?role=dg');
  const queue = useData<{ requests: DGRequestRow[]; total: number }>('/requests?view=decisions');

  const d = metrics.data;
  const rows = queue.data?.requests ?? [];

  const reliquatRecoveryPct = d
    ? percentOf(d.reliquatRecoveredXaf, d.reliquatTotalXaf)
    : 0;

  return (
    <div className="dg-page">
      <section className="dg-banner">
        <div className="dg-banner-copy">
          <p className="dg-eyebrow">{tr('CNPS · Direction Générale (DG)', 'CNPS · General Directorate (DG)')}</p>
          <h2 className="dg-banner-title">
            {tr('Tableau de bord consolidé & décisions finales', 'Consolidated dashboard & final decisions')}
          </h2>
          <p className="dg-banner-lead">
            {tr(
              'Pilotage global des moratoires et remises gracieuses (MPR), suivi d’exécution des échéanciers et signature des décisions finales transmises par la Direction Technique.',
              'CNPS-wide steering of moratoria and grace remissions (MPR), payment schedule monitoring, and signature of final decisions submitted by the Technical Directorate.',
            )}
          </p>
        </div>
        <div className="dg-banner-actions">
          <button
            type="button"
            className="page-button"
            onClick={() => {
              metrics.reload();
              queue.reload();
            }}
          >
            <RefreshCw size={15} aria-hidden="true" /> {tr('Actualiser', 'Refresh')}
          </button>
          <Link className="page-button page-button-primary" to="/decisions">
            {tr('Espace décisions', 'Decision workspace')} <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <Load state={metrics} />

      {d && (
        <section className="dg-kpi-grid" aria-label={tr('Indicateurs clés Direction Générale', 'General Directorate KPIs')}>
          <article className="dg-kpi-card tone-featured">
            <span className="dg-kpi-label">{tr('En attente de décision DG', 'Awaiting DG decision')}</span>
            <strong className="dg-kpi-value">{d.awaitingDecision}</strong>
            <span className="dg-kpi-hint">
              {tr('Dont', 'Including')} <strong>{d.remissionRequests}</strong>{' '}
              {tr('remise(s) gracieuse(s) à signer', 'grace remission(s) to sign')}
            </span>
          </article>

          <article className="dg-kpi-card tone-blue">
            <span className="dg-kpi-label">{tr('Volumétrie CNPS', 'CNPS total volume')}</span>
            <strong className="dg-kpi-value">{d.totalSubmitted}</strong>
            <span className="dg-kpi-hint">
              {tr(`${d.totalApproved} approuvés · ${d.totalRejected} rejetés`, `${d.totalApproved} approved · ${d.totalRejected} rejected`)}
            </span>
          </article>

          <article className="dg-kpi-card">
            <span className="dg-kpi-label">{tr('Taux d’accord global', 'Overall approval rate')}</span>
            <strong className="dg-kpi-value">
              {d.approvalRate !== null ? `${d.approvalRate} %` : '—'}
            </strong>
            <span className="dg-kpi-hint">
              {tr(`${d.approvedThisMonth} décision(s) signée(s) ce mois`, `${d.approvedThisMonth} decision(s) signed this month`)}
            </span>
          </article>

          <article className="dg-kpi-card tone-amber">
            <span className="dg-kpi-label">{tr('Délai moyen de décision', 'Average decision time')}</span>
            <strong className="dg-kpi-value">{d.averageDecisionTime}</strong>
            <span className="dg-kpi-hint">
              {tr(`Soumission → décision · ${d.returned} retour(s) ce mois`, `Submission → decision · ${d.returned} return(s) this month`)}
            </span>
          </article>

          <article className="dg-kpi-card">
            <span className="dg-kpi-label">{tr('Exécution des moratoires', 'Moratorium execution')}</span>
            <strong className="dg-kpi-value">
              {d.recoveryRate !== null ? `${d.recoveryRate} %` : '—'}
            </strong>
            <span className="dg-kpi-hint">
              {formatMoney(d.totalRecoveredXaf)} / {formatMoney(d.totalScheduledXaf)} ·{' '}
              {tr(`${d.overduePlans} en retard`, `${d.overduePlans} overdue`)}
            </span>
          </article>

          <article className={`dg-kpi-card ${d.overdueReliquats > 0 ? 'tone-red' : ''}`}>
            <span className="dg-kpi-label">{tr('Remises MPR & Reliquats', 'MPR remissions & balances')}</span>
            <strong className="dg-kpi-value">
              {tr(`${d.remissionsGranted} signée(s)`, `${d.remissionsGranted} signed`)}
            </strong>
            <span className="dg-kpi-hint">
              {tr(`Reliquats recouvrés : ${reliquatRecoveryPct} %`, `Balances recovered: ${reliquatRecoveryPct}%`)}
              {d.overdueReliquats > 0
                ? tr(` · ${d.overdueReliquats} en retard`, ` · ${d.overdueReliquats} overdue`)
                : ''}
            </span>
          </article>
        </section>
      )}

      <div className="dg-grid-2">
        <section className="dg-card">
          <div className="dg-card-header">
            <div>
              <h2>{tr('Dossiers en attente de votre décision finale', 'Files awaiting your final decision')}</h2>
              <p className="dg-card-subtitle">
                {tr(
                  'Notes validées par la Direction Technique prêtes pour accord, remise gracieuse, retour ou rejet.',
                  'Notes validated by the Technical Directorate ready for approval, grace remission, return, or rejection.',
                )}
              </p>
            </div>
            <Link className="dg-ref-link" to="/decisions">
              {tr(`Tout voir (${queue.data?.total ?? 0}) →`, `View all (${queue.data?.total ?? 0}) →`)}
            </Link>
          </div>

          <Load state={queue} />

          {queue.data && rows.length === 0 && (
            <p className="page-note">
              {tr(
                'Aucun dossier n’est actuellement en attente de signature de la Direction Générale.',
                'No files are currently awaiting General Directorate signature.',
              )}
            </p>
          )}

          {rows.length > 0 && (
            <div className="dg-table-wrap">
              <table className="dg-table">
                <thead>
                  <tr>
                    <th>{tr('Référence', 'Reference')}</th>
                    <th>{tr('Employeur', 'Employer')}</th>
                    <th>{tr('Nature', 'Type')}</th>
                    <th>{tr('Montant / Durée', 'Amount / Duration')}</th>
                    <th>{tr('Note DT & Visas', 'DT note & chain')}</th>
                    <th>{tr('Action', 'Action')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((req) => {
                    const chain = Array.isArray(req.approvalChain) ? req.approvalChain : [];
                    return (
                      <tr key={req.id}>
                        <td>
                          <div className="dg-cell-stack">
                            <Link className="dg-ref-link" to={`/requests/${req.id}`}>
                              {req.reference}
                            </Link>
                            <span className="dg-cell-sub">
                              {tr(`${req.daysInQueue} j en file`, `${req.daysInQueue}d in queue`)}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="dg-cell-stack">
                            <strong>{req.employerName}</strong>
                            <span className="dg-cell-sub">{routeLabel(req.route || 'General')}</span>
                          </div>
                        </td>
                        <td>
                          {req.isRemissionRequest ? (
                            <span className="dg-badge dg-badge-remission">{tr('Remise gracieuse', 'Grace remission')}</span>
                          ) : (
                            <span className="dg-badge dg-badge-standard">{tr('Moratoire standard', 'Standard moratorium')}</span>
                          )}
                        </td>
                        <td>
                          <div className="dg-cell-stack">
                            <strong>{formatMoney(req.debtAmount)}</strong>
                            <span className="dg-cell-sub">
                              {req.months != null ? tr(`${req.months} mois`, `${req.months} months`) : '—'}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="dg-cell-stack">
                            <span>
                              {req.dtValidation
                                ? req.dtValidation.slice(0, 72) + (req.dtValidation.length > 72 ? '…' : '')
                                : tr('Validé DT', 'DT validated')}
                            </span>
                            <div className="chain-progress-mini" aria-label={tr('Chaîne d’approbation', 'Approval chain')}>
                              {chain.map((step, idx) => (
                                <span
                                  key={idx}
                                  className={`chain-step ${step.status}`}
                                  title={`${step.label || step.role} : ${step.actorName} (${step.status})`}
                                />
                              ))}
                            </div>
                          </div>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="page-button page-button-primary"
                            onClick={() => navigate(`/decisions?requestId=${encodeURIComponent(req.id)}`)}
                          >
                            {tr('Statuer', 'Decide')}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="dg-card">
          <div className="dg-card-header">
            <div>
              <h2>{tr('Répartition consolidée CNPS', 'CNPS consolidated breakdown')}</h2>
              <p className="dg-card-subtitle">
                {tr('Portefeuille global par statut et niveau de délégation.', 'Global portfolio by status and delegation route.')}
              </p>
            </div>
          </div>

          {d && (
            <div className="dg-bars">
              {d.statusBreakdown.map((item) => {
                const pct = percentOf(item.count, d.totalSubmitted);
                const tone =
                  item.status === 'Overdue' || item.status === 'Rejected'
                    ? 'is-danger'
                    : item.status === 'Action required'
                      ? 'is-warning'
                      : '';
                return (
                  <div className="dg-bar-row" key={item.status}>
                    <div className="dg-bar-head">
                      <span><StatusChip status={item.status} /></span>
                      <span>{item.count} ({pct} %)</span>
                    </div>
                    <div className="dg-bar-track">
                      <div className={`dg-bar-fill ${tone}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}

              {d.byRoute.length > 0 && (
                <>
                  <h3 style={{ margin: '14px 0 4px', fontSize: 13 }}>
                    {tr('Par circuit de délégation', 'By delegation route')}
                  </h3>
                  {d.byRoute.map((item) => (
                    <div className="dg-bar-head" key={item.route}>
                      <span className="dg-cell-sub">{routeLabel(item.route)}</span>
                      <strong>{tr(`${item.count} dossier(s)`, `${item.count} file(s)`)}</strong>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </section>
      </div>

      <section className="dg-quick-links" aria-label={tr('Accès rapides Direction Générale', 'DG quick links')}>
        <Link className="dg-quick-link" to="/decisions">
          <span>{tr('Décisions finales & signatures', 'Final decisions & signatures')}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <Link className="dg-quick-link" to="/dg/remissions">
          <span>{tr('Remises gracieuses & reliquats', 'Grace remissions & balances')}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <Link className="dg-quick-link" to="/decision-history">
          <span>{tr('Historique & décisions imprimables', 'History & printable decisions')}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <Link className="dg-quick-link" to="/dg/pilotage">
          <span>{tr('Pilotage consolidé par CPS', 'Consolidated CPS steering')}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
