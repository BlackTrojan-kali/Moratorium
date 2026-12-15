import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { useTranslation } from '../../i18n/I18nContext';
import { StatusChip } from '../../components/ui/StatusChip';
import { Load, Pager, useData } from '../../features/actors/common';
import { isDateOverdue, percentOf, type DGRequestRow } from './dgShared';
import '../../styles/dg.css';

type RemissionFilter = 'all' | 'pending' | 'granted' | 'overdue' | 'rejected';

export function DGRemissionsPage() {
  const { tr, formatMoney, formatDate } = useTranslation();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<RemissionFilter>('all');
  const [search, setSearch] = useState('');

  const list = useData<{ requests: DGRequestRow[]; total: number }>(
    `/requests?view=remissions&page=${page}`,
  );

  const rows = list.data?.requests ?? [];

  const isReliquatOverdue = (r: DGRequestRow) =>
    r.remissionGranted &&
    r.status !== 'Completed' &&
    (r.status === 'Overdue' || isDateOverdue(r.reliquatDeadline));

  const pendingRows = rows.filter((r) => r.status === 'Recommended' && !r.remissionGranted);
  const grantedRows = rows.filter((r) => r.remissionGranted);
  const overdueRows = rows.filter(isReliquatOverdue);
  const rejectedRows = rows.filter((r) => r.status === 'Rejected');

  const totalRemitted = grantedRows.reduce((sum, r) => sum + BigInt(r.remissionAmountXaf || '0'), 0n);
  const totalReliquat = grantedRows.reduce((sum, r) => sum + BigInt(r.reliquatAmountXaf || '0'), 0n);
  const totalRecovered = grantedRows.reduce((sum, r) => sum + BigInt(r.totalPaid || '0'), 0n);
  const reliquatPct = totalReliquat > 0n ? Math.min(100, Number((totalRecovered * 100n) / totalReliquat)) : 0;

  const filtered = rows.filter((r) => {
    if (filter === 'pending' && !(r.status === 'Recommended' && !r.remissionGranted)) return false;
    if (filter === 'granted' && !r.remissionGranted) return false;
    if (filter === 'overdue' && !isReliquatOverdue(r)) return false;
    if (filter === 'rejected' && r.status !== 'Rejected') return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        r.reference.toLowerCase().includes(q) ||
        r.employerName.toLowerCase().includes(q) ||
        (r.decisionNumber || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="dg-page">
      <section className="dg-banner">
        <div className="dg-banner-copy">
          <p className="dg-eyebrow">{tr('Direction Générale · Remises gracieuses (MPR)', 'General Directorate · Grace remissions (MPR)')}</p>
          <h2 className="dg-banner-title">{tr('Décisions de remise gracieuse & suivi des reliquats', 'Grace remission decisions & balance tracking')}</h2>
          <p className="dg-banner-lead">
            {tr(
              'Suivi dédié des demandes de remise gracieuse des majorations et pénalités de retard, édition des décisions distinctes signées du DG et contrôle du paiement des reliquats dans les délais impartis.',
              'Dedicated tracking of late-penalty grace remission requests, issuance of distinct DG-signed decisions, and monitoring of remaining balance payments within deadlines.',
            )}
          </p>
        </div>
        <div className="dg-banner-actions">
          <button type="button" className="page-button" onClick={list.reload}>
            <RefreshCw size={15} aria-hidden="true" /> {tr('Actualiser', 'Refresh')}
          </button>
        </div>
      </section>

      <section className="dg-kpi-grid" aria-label={tr('Indicateurs remises gracieuses', 'Grace remission KPIs')}>
        <article className="dg-kpi-card tone-amber">
          <span className="dg-kpi-label">{tr('Remises en attente DG', 'Pending DG decision')}</span>
          <strong className="dg-kpi-value">{pendingRows.length}</strong>
          <span className="dg-kpi-hint">{tr('Projets visés DT en attente de signature', 'DT-endorsed drafts awaiting signature')}</span>
        </article>

        <article className="dg-kpi-card tone-featured">
          <span className="dg-kpi-label">{tr('Décisions de remise signées', 'Signed remission decisions')}</span>
          <strong className="dg-kpi-value">{grantedRows.length}</strong>
          <span className="dg-kpi-hint">{tr('MPR remises :', 'MPR remitted:')} {formatMoney(totalRemitted.toString())}</span>
        </article>

        <article className="dg-kpi-card">
          <span className="dg-kpi-label">{tr('Recouvrement des reliquats', 'Balance recovery rate')}</span>
          <strong className="dg-kpi-value">{reliquatPct} %</strong>
          <span className="dg-kpi-hint">{formatMoney(totalRecovered.toString())} / {formatMoney(totalReliquat.toString())}</span>
        </article>

        <article className={`dg-kpi-card ${overdueRows.length > 0 ? 'tone-red' : ''}`}>
          <span className="dg-kpi-label">{tr('Reliquats en retard', 'Overdue balances')}</span>
          <strong className="dg-kpi-value">{overdueRows.length}</strong>
          <span className="dg-kpi-hint">
            {overdueRows.length > 0
              ? tr('Relance formalisée / risque de caducité', 'Formal reminder / forfeiture risk')
              : tr('Aucun reliquat en souffrance', 'No overdue balances')}
          </span>
        </article>
      </section>

      <section className="dg-card">
        <div className="dg-card-header">
          <div>
            <h2>{tr(`Registre des remises gracieuses & reliquats (${rows.length})`, `Grace remission & balance register (${rows.length})`)}</h2>
            <p className="dg-card-subtitle">
              {tr(
                'Chaque remise gracieuse accordée est liée à une décision distincte signée du Directeur Général.',
                'Each granted remission is backed by a distinct decision signed by the General Manager.',
              )}
            </p>
          </div>
        </div>

        <div className="dg-toolbar">
          <div className="dg-filter-pills" role="group" aria-label={tr('Filtrer les remises', 'Filter remissions')}>
            <button type="button" className={`dg-pill ${filter === 'all' ? 'is-active' : ''}`} onClick={() => setFilter('all')}>
              {tr(`Toutes (${rows.length})`, `All (${rows.length})`)}
            </button>
            <button type="button" className={`dg-pill ${filter === 'pending' ? 'is-active' : ''}`} onClick={() => setFilter('pending')}>
              {tr(`En attente DG (${pendingRows.length})`, `Pending DG (${pendingRows.length})`)}
            </button>
            <button type="button" className={`dg-pill ${filter === 'granted' ? 'is-active' : ''}`} onClick={() => setFilter('granted')}>
              {tr(`Accordées (${grantedRows.length})`, `Granted (${grantedRows.length})`)}
            </button>
            <button type="button" className={`dg-pill ${filter === 'overdue' ? 'is-active' : ''}`} onClick={() => setFilter('overdue')}>
              {tr(`Reliquats en retard (${overdueRows.length})`, `Overdue balances (${overdueRows.length})`)}
            </button>
            <button type="button" className={`dg-pill ${filter === 'rejected' ? 'is-active' : ''}`} onClick={() => setFilter('rejected')}>
              {tr(`Rejetées (${rejectedRows.length})`, `Rejected (${rejectedRows.length})`)}
            </button>
          </div>

          <input
            type="search"
            className="dg-search"
            placeholder={tr('Référence, employeur ou n° décision…', 'Reference, employer, or decision no.…')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={tr('Rechercher une remise gracieuse', 'Search grace remissions')}
          />
        </div>

        <Load state={list} />

        {!list.loading && filtered.length === 0 ? (
          <p className="page-note">{tr('Aucune remise gracieuse trouvée pour ce filtre.', 'No grace remissions match this filter.')}</p>
        ) : (
          <div className="dg-table-wrap">
            <table className="dg-table">
              <thead>
                <tr>
                  <th>{tr('Dossier / Décision', 'File / Decision')}</th>
                  <th>{tr('Employeur', 'Employer')}</th>
                  <th>{tr('Statut', 'Status')}</th>
                  <th>{tr('Remise MPR', 'MPR remission')}</th>
                  <th>{tr('Suivi du reliquat', 'Balance tracking')}</th>
                  <th>{tr('Échéance reliquat', 'Balance deadline')}</th>
                  <th>{tr('Actions', 'Actions')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const late = isReliquatOverdue(row);
                  const pct = percentOf(row.totalPaid, row.reliquatAmountXaf || row.planPrincipal);
                  return (
                    <tr key={row.id}>
                      <td>
                        <div className="dg-cell-stack">
                          <Link className="dg-ref-link" to={`/requests/${row.id}`}>{row.reference}</Link>
                          <span className="dg-cell-sub">{row.decisionNumber || tr('En attente de numéro', 'Pending number')}</span>
                        </div>
                      </td>
                      <td>
                        <div className="dg-cell-stack">
                          <strong>{row.employerName}</strong>
                          <span className="dg-cell-sub">{row.cnpsNumber || '—'}</span>
                        </div>
                      </td>
                      <td><StatusChip status={row.status} /></td>
                      <td>
                        {row.remissionGranted ? (
                          <div className="dg-cell-stack">
                            <strong>{row.remissionRatePct != null ? `${row.remissionRatePct} %` : tr('Accordée', 'Granted')}</strong>
                            <span className="dg-cell-sub">{row.remissionAmountXaf ? formatMoney(row.remissionAmountXaf) : '—'}</span>
                          </div>
                        ) : (
                          <span className="dg-cell-sub">
                            {row.status === 'Rejected' ? tr('Non accordée', 'Denied') : tr('Sollicitée', 'Requested')}
                          </span>
                        )}
                      </td>
                      <td>
                        {row.remissionGranted && (row.reliquatAmountXaf || row.planPrincipal) ? (
                          <div className="dg-cell-stack" style={{ minWidth: 150 }}>
                            <span>
                              <strong>{formatMoney(row.totalPaid)}</strong> / {formatMoney(row.reliquatAmountXaf || row.planPrincipal)}
                            </span>
                            <div className="dg-bar-track">
                              <div className={`dg-bar-fill ${late ? 'is-danger' : ''}`} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        ) : (
                          <span className="dg-cell-sub">—</span>
                        )}
                      </td>
                      <td>
                        {row.reliquatDeadline ? (
                          <div className="dg-cell-stack">
                            <span>{formatDate(row.reliquatDeadline)}</span>
                            {late && <span className="dg-badge dg-badge-overdue">{tr('En retard', 'Overdue')}</span>}
                          </div>
                        ) : (
                          <span className="dg-cell-sub">—</span>
                        )}
                      </td>
                      <td>
                        <div className="page-actions">
                          {row.status === 'Recommended' && (
                            <button
                              type="button"
                              className="page-button page-button-primary"
                              onClick={() => navigate(`/decisions?requestId=${encodeURIComponent(row.id)}`)}
                            >
                              {tr('Statuer', 'Decide')}
                            </button>
                          )}
                          {row.remissionGranted && (
                            <Link className="page-button" to={`/requests/${row.id}/correspondence/remission_decision`}>
                              {tr('Décision MPR', 'MPR decision')}
                            </Link>
                          )}
                          {row.planState && (
                            <Link className="page-button" to={`/payment-plans/${row.id}`}>
                              {tr('Reliquat', 'Balance')}
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pager page={page} total={list.data?.total ?? 0} onPage={setPage} />
      </section>
    </div>
  );
}
