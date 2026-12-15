import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { useTranslation } from '../../i18n/I18nContext';
import { StatusChip } from '../../components/ui/StatusChip';
import { Load, Pager, useData } from '../../features/actors/common';
import type { DGRequestRow } from './dgShared';
import '../../styles/dg.css';

type HistoryFilter = 'all' | 'approved' | 'remission' | 'rejected';

export function DGHistoryPage() {
  const { tr, formatMoney, formatDate } = useTranslation();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [search, setSearch] = useState('');

  const history = useData<{ requests: DGRequestRow[]; total: number }>(
    `/requests?view=decision-history&page=${page}`,
  );

  const rows = history.data?.requests ?? [];

  const approvedCount = rows.filter((r) => r.status !== 'Rejected').length;
  const remissionCount = rows.filter((r) => r.remissionGranted).length;
  const rejectedCount = rows.filter((r) => r.status === 'Rejected').length;

  const filtered = rows.filter((row) => {
    if (filter === 'approved' && row.status === 'Rejected') return false;
    if (filter === 'remission' && !row.remissionGranted) return false;
    if (filter === 'rejected' && row.status !== 'Rejected') return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        row.reference.toLowerCase().includes(q) ||
        row.employerName.toLowerCase().includes(q) ||
        (row.decisionNumber || '').toLowerCase().includes(q) ||
        (row.legalReference || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="dg-page">
      <section className="dg-banner">
        <div className="dg-banner-copy">
          <p className="dg-eyebrow">{tr('Direction Générale · Traçabilité & Archivage', 'General Directorate · Traceability & Archiving')}</p>
          <h2 className="dg-banner-title">{tr('Historique des décisions signées par le DG', 'History of DG-signed decisions')}</h2>
          <p className="dg-banner-lead">
            {tr(
              'Registre horodaté et opposable de toutes les décisions finales (accords de moratoire, décisions distinctes de remise gracieuse et rejets motivés) avec leur fondement réglementaire.',
              'Timestamped, auditable register of all final decisions (moratorium approvals, distinct grace remission decisions, and reasoned rejections) with their legal references.',
            )}
          </p>
        </div>
        <div className="dg-banner-actions">
          <button type="button" className="page-button" onClick={history.reload}>
            <RefreshCw size={15} aria-hidden="true" /> {tr('Actualiser', 'Refresh')}
          </button>
        </div>
      </section>

      <section className="dg-card">
        <div className="dg-toolbar">
          <div className="dg-filter-pills" role="group" aria-label={tr('Filtrer par issue', 'Filter by outcome')}>
            <button type="button" className={`dg-pill ${filter === 'all' ? 'is-active' : ''}`} onClick={() => setFilter('all')}>
              {tr(`Toutes (${rows.length})`, `All (${rows.length})`)}
            </button>
            <button type="button" className={`dg-pill ${filter === 'approved' ? 'is-active' : ''}`} onClick={() => setFilter('approved')}>
              {tr(`Approuvées (${approvedCount})`, `Approved (${approvedCount})`)}
            </button>
            <button type="button" className={`dg-pill ${filter === 'remission' ? 'is-active' : ''}`} onClick={() => setFilter('remission')}>
              {tr(`Remises gracieuses (${remissionCount})`, `Grace remissions (${remissionCount})`)}
            </button>
            <button type="button" className={`dg-pill ${filter === 'rejected' ? 'is-active' : ''}`} onClick={() => setFilter('rejected')}>
              {tr(`Rejetées (${rejectedCount})`, `Rejected (${rejectedCount})`)}
            </button>
          </div>

          <input
            type="search"
            className="dg-search"
            placeholder={tr('Référence, employeur, n° décision, texte…', 'Reference, employer, decision no., text…')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={tr('Rechercher dans l’historique', 'Search history')}
          />
        </div>

        <Load state={history} />

        {!history.loading && filtered.length === 0 ? (
          <p className="page-note">{tr('Aucune décision enregistrée pour ce filtre.', 'No recorded decisions match this filter.')}</p>
        ) : (
          <div className="dg-table-wrap">
            <table className="dg-table">
              <thead>
                <tr>
                  <th>{tr('N° Décision / Dossier', 'Decision No. / File')}</th>
                  <th>{tr('Employeur', 'Employer')}</th>
                  <th>{tr('Nature', 'Type')}</th>
                  <th>{tr('Montant', 'Amount')}</th>
                  <th>{tr('Fondement réglementaire', 'Legal basis')}</th>
                  <th>{tr('Statut & Date', 'Status & Date')}</th>
                  <th>{tr('Documents officiels', 'Official documents')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <div className="dg-cell-stack">
                        <strong>{row.decisionNumber || '—'}</strong>
                        <Link className="dg-ref-link" to={`/requests/${row.id}`}>{row.reference}</Link>
                      </div>
                    </td>
                    <td>
                      <div className="dg-cell-stack">
                        <strong>{row.employerName}</strong>
                        <span className="dg-cell-sub">{row.cnpsNumber || '—'}</span>
                      </div>
                    </td>
                    <td>
                      {row.remissionGranted ? (
                        <span className="dg-badge dg-badge-remission">
                          {tr('Remise', 'Remission')} {row.remissionRatePct != null ? `${row.remissionRatePct} %` : 'MPR'}
                        </span>
                      ) : row.isRemissionRequest ? (
                        <span className="dg-badge dg-badge-overdue">{tr('Remise demandée', 'Remission requested')}</span>
                      ) : (
                        <span className="dg-badge dg-badge-standard">{tr('Moratoire', 'Moratorium')}</span>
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
                    <td style={{ maxWidth: 260 }}>
                      <span className="dg-cell-sub">
                        {row.legalReference || tr('Cadre réglementaire CNPS', 'CNPS regulatory framework')}
                      </span>
                    </td>
                    <td>
                      <div className="dg-cell-stack">
                        <span><StatusChip status={row.status} /></span>
                        <span className="dg-cell-sub">{formatDate(row.decidedAt)}</span>
                      </div>
                    </td>
                    <td>
                      <div className="page-actions">
                        <Link className="page-button" to={`/requests/${row.id}`}>
                          {tr('Dossier', 'File')}
                        </Link>
                        {row.status === 'Rejected' ? (
                          <Link className="page-button" to={`/requests/${row.id}/correspondence/rejection`}>
                            {tr('Lettre rejet', 'Rejection letter')}
                          </Link>
                        ) : (
                          <Link className="page-button" to={`/requests/${row.id}/correspondence/approval`}>
                            {tr('Lettre accord', 'Approval letter')}
                          </Link>
                        )}
                        {row.remissionGranted && (
                          <Link className="page-button page-button-primary" to={`/requests/${row.id}/correspondence/remission_decision`}>
                            {tr('Décision MPR', 'MPR decision')}
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pager page={page} total={history.data?.total ?? 0} onPage={setPage} />
      </section>
    </div>
  );
}
