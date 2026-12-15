import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, RefreshCw } from 'lucide-react';
import { useTranslation } from '../../i18n/I18nContext';
import { StatusChip } from '../../components/ui/StatusChip';
import type { RequestStatus } from '../../types/domain';
import { Load, useData } from '../../features/actors/common';
import { percentOf, type DGDashboardData } from './dgShared';
import '../../styles/dg.css';

interface ReportRow {
  id: string;
  reference: string;
  employer: string;
  status: RequestStatus;
  debt: string;
  plan_state: string | null;
  scheduled: string | null;
  recovered: string;
}

interface ReportData {
  centres: { id: string; name: string }[];
  items: ReportRow[];
  total: number;
  scheduled: string;
  recovered: string;
  executionRate: number | null;
  basis: string;
}

export function DGPilotagePage() {
  const { tr, formatMoney } = useTranslation();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [centre, setCentre] = useState('');
  const [query, setQuery] = useState('');
  const [exportError, setExportError] = useState('');
  const [exporting, setExporting] = useState(false);

  const dashboard = useData<DGDashboardData>('/dashboard?role=dg');
  const report = useData<ReportData>(`/reports${query ? `?${query}` : ''}`);

  function applyFilters(event: React.FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (centre) params.set('centre', centre);
    setQuery(params.toString());
  }

  function clearFilters() {
    setFrom('');
    setTo('');
    setCentre('');
    setQuery('');
  }

  async function downloadCsv() {
    setExporting(true);
    setExportError('');
    try {
      const base = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';
      const res = await fetch(`${base}/exports${query ? `?${query}` : ''}`, {
        credentials: 'include',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || tr('Impossible de télécharger le rapport CSV.', 'Unable to download the CSV report.'));
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cnps-pilotage-moratoires-dg.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (caught) {
      setExportError(caught instanceof Error ? caught.message : tr('Échec de l’export CSV.', 'CSV export failed.'));
    } finally {
      setExporting(false);
    }
  }

  const d = dashboard.data;

  return (
    <div className="dg-page">
      <section className="dg-banner">
        <div className="dg-banner-copy">
          <p className="dg-eyebrow">{tr('Direction Générale · Pilotage consolidé CNPS', 'General Directorate · CNPS executive steering')}</p>
          <h2 className="dg-banner-title">{tr('Performance par CPS, exécution des moratoires & export', 'CPS performance, moratorium execution & CSV export')}</h2>
          <p className="dg-banner-lead">
            {tr(
              'Vue consolidée du portefeuille national CNPS par Centre de Prévoyance Sociale : volumétrie, montants planifiés, taux de recouvrement observés et export CSV pour la Direction Générale.',
              'Consolidated CNPS national portfolio view by Social Insurance Centre (CPS): volume, scheduled amounts, observed recovery rates, and CSV export.',
            )}
          </p>
        </div>
        <div className="dg-banner-actions">
          <button
            type="button"
            className="page-button"
            onClick={() => {
              dashboard.reload();
              report.reload();
            }}
          >
            <RefreshCw size={15} aria-hidden="true" /> {tr('Actualiser', 'Refresh')}
          </button>
          <button
            type="button"
            className="page-button page-button-primary"
            disabled={exporting}
            onClick={() => void downloadCsv()}
          >
            <Download size={15} aria-hidden="true" /> {exporting ? tr('Export…', 'Exporting…') : tr('Exporter CSV', 'Export CSV')}
          </button>
        </div>
      </section>

      {exportError && <p role="alert" className="page-alert">{exportError}</p>}

      <section className="dg-card">
        <div className="dg-card-header">
          <div>
            <h2>{tr('Performance consolidée par Centre de Prévoyance Sociale (CPS)', 'Consolidated performance by Social Insurance Centre (CPS)')}</h2>
            <p className="dg-card-subtitle">
              {tr(
                'Volumétrie des dossiers soumis et recouvrement observé sur les plans validés par centre.',
                'Submitted dossier volume and observed recovery across validated plans by centre.',
              )}
            </p>
          </div>
          <Link className="dg-ref-link" to="/payment-plans">
            {tr('Voir mes échéanciers à activer →', 'View schedules to activate →')}
          </Link>
        </div>

        <Load state={dashboard} />

        {d && (
          <div className="dg-table-wrap">
            <table className="dg-table">
              <thead>
                <tr>
                  <th>{tr('Code CPS', 'CPS code')}</th>
                  <th>{tr('Centre', 'Centre')}</th>
                  <th>{tr('Dossiers soumis', 'Submitted')}</th>
                  <th>{tr('Approuvés', 'Approved')}</th>
                  <th>{tr('Planifié (XAF)', 'Scheduled (XAF)')}</th>
                  <th>{tr('Recouvré (XAF)', 'Recovered (XAF)')}</th>
                  <th>{tr('Taux de recouvrement', 'Recovery rate')}</th>
                </tr>
              </thead>
              <tbody>
                {d.byCentre.map((c) => {
                  const pct = percentOf(c.recovered_xaf, c.scheduled_xaf);
                  return (
                    <tr key={c.id}>
                      <td><strong>{c.code}</strong></td>
                      <td>{c.name}</td>
                      <td>{c.requests}</td>
                      <td>{c.approved}</td>
                      <td>{formatMoney(c.scheduled_xaf)}</td>
                      <td>{formatMoney(c.recovered_xaf)}</td>
                      <td style={{ minWidth: 160 }}>
                        <div className="dg-bar-row">
                          <div className="dg-bar-head"><span>{pct} %</span></div>
                          <div className="dg-bar-track">
                            <div className="dg-bar-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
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
            <h2>{tr(`Portefeuille consolidé des dossiers & plans (${report.data?.total ?? 0})`, `Consolidated portfolio of dossiers & plans (${report.data?.total ?? 0})`)}</h2>
            <p className="dg-card-subtitle">
              {tr(
                'Filtrez par période de soumission ou par centre CPS, puis exportez les données en CSV.',
                'Filter by submission period or CPS centre, then export to CSV.',
              )}
            </p>
          </div>
        </div>

        <form className="request-filters" onSubmit={applyFilters}>
          <label>
            <span>{tr('Soumis du', 'Submitted from')}</span>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label>
            <span>{tr('Soumis jusqu’au', 'Submitted through')}</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
          <label>
            <span>{tr('Centre CPS', 'CPS centre')}</span>
            <select value={centre} onChange={(e) => setCentre(e.target.value)}>
              <option value="">{tr('Tous les centres', 'All centres')}</option>
              {(report.data?.centres ?? []).map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="page-button page-button-primary">{tr('Filtrer', 'Filter')}</button>
          <button type="button" className="page-button" onClick={clearFilters}>{tr('Réinitialiser', 'Reset')}</button>
        </form>

        <Load state={report} />

        {report.data && (
          <>
            <div className="dg-summary-strip" style={{ marginBottom: 16 }}>
              <div>
                <span>{tr('Dossiers filtrés', 'Filtered dossiers')}</span>
                <strong>{report.data.total}</strong>
              </div>
              <div>
                <span>{tr('Total planifié', 'Total scheduled')}</span>
                <strong>{formatMoney(report.data.scheduled)}</strong>
              </div>
              <div>
                <span>{tr('Total recouvré', 'Total recovered')}</span>
                <strong>{formatMoney(report.data.recovered)}</strong>
              </div>
              <div>
                <span>{tr('Plans soldés', 'Completed plans')}</span>
                <strong>{report.data.executionRate !== null ? `${report.data.executionRate} %` : '—'}</strong>
              </div>
            </div>

            {report.data.items.length === 0 ? (
              <p className="page-note">{tr('Aucun dossier soumis ne correspond à cette période.', 'No submitted requests match this period.')}</p>
            ) : (
              <div className="dg-table-wrap">
                <table className="dg-table">
                  <thead>
                    <tr>
                      <th>{tr('Référence', 'Reference')}</th>
                      <th>{tr('Employeur', 'Employer')}</th>
                      <th>{tr('Statut dossier', 'Request status')}</th>
                      <th>{tr('Dette déclarée', 'Declared debt')}</th>
                      <th>{tr('Plan de paiement', 'Payment plan')}</th>
                      <th>{tr('Planifié', 'Scheduled')}</th>
                      <th>{tr('Recouvré', 'Recovered')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.data.items.map((item) => (
                      <tr key={item.id}>
                        <td><strong>{item.reference}</strong></td>
                        <td>{item.employer}</td>
                        <td><StatusChip status={item.status} /></td>
                        <td>{formatMoney(item.debt)}</td>
                        <td>
                          {item.plan_state ? <StatusChip status={item.plan_state} /> : <span className="dg-cell-sub">—</span>}
                        </td>
                        <td>{formatMoney(item.scheduled)}</td>
                        <td>{formatMoney(item.recovered)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
