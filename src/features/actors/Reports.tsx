import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from '../../i18n/I18nContext';
import { StatusChip } from '../../components/ui/StatusChip';
import { Frame, Load, useData, Pager } from './common';
import '../../styles/dg.css';

type Row = {
  id: string;
  reference: string;
  employer: string;
  status: string;
  debt: string;
  scheduled: string | null;
  recovered: string;
  plan_state: string | null;
};

type Report = {
  centres: { id: string; name: string }[];
  items: Row[];
  total: number;
  scheduled: string;
  recovered: string;
  executionRate: number | null;
  basis: string;
};

export function Reports({ title }: { title?: string }) {
  const { tr, formatMoney } = useTranslation();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [query, setQuery] = useState('');
  const [centre, setCentre] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const s = useData<Report>('/reports?' + query);

  async function download() {
    setBusy(true);
    setError('');
    try {
      const r = await fetch(
        `${import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1'}/exports?${query}`,
        { credentials: 'include' },
      );
      if (!r.ok) {
        throw Error((await r.json()).error?.message || tr('Échec de l’export.', 'Export failed.'));
      }
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = 'moratorium-report.csv';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : tr('Échec de l’export.', 'Export failed.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Frame title={title || tr('Rapports opérationnels', 'Operational reports')}>
      <form
        className="actor-actions"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(
            new URLSearchParams({
              ...(centre ? { centre } : {}),
              ...(from ? { from } : {}),
              ...(to ? { to } : {}),
            }).toString(),
          );
        }}
      >
        <label>
          {tr('Soumis du', 'Submitted from')}
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label>
          {tr('Soumis jusqu’au', 'Submitted through')}
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <label>
          {tr('Centre', 'Centre')}
          <select value={centre} onChange={(e) => setCentre(e.target.value)}>
            <option value="">{tr('Tous les centres', 'All centres')}</option>
            {s.data?.centres.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <button type="submit">{tr('Appliquer les filtres', 'Apply filters')}</button>
        <button
          type="button"
          onClick={() => {
            setFrom('');
            setTo('');
            setCentre('');
            setQuery('');
          }}
        >
          {tr('Effacer', 'Clear dates')}
        </button>
      </form>
      <Load state={s} />
      {error && <p role="alert">{error}</p>}
      {s.data && (
        <section className="panel">
          <p>{s.data.basis}</p>
          <p>
            {tr('Dossiers :', 'Requests:')} {s.data.total} · {tr('Planifié :', 'Scheduled:')}{' '}
            {formatMoney(s.data.scheduled)} · {tr('Recouvré :', 'Recorded recovery:')}{' '}
            {formatMoney(s.data.recovered)} · {tr('Plans soldés :', 'Fully executed plans:')}{' '}
            {s.data.executionRate === null ? tr('Non applicable', 'Not applicable') : `${s.data.executionRate}%`}
          </p>
          <button type="button" disabled={busy} onClick={() => void download()}>
            {tr('Télécharger CSV', 'Download CSV')}
          </button>
          <table>
            <thead>
              <tr>
                <th>{tr('Dossier', 'Request')}</th>
                <th>{tr('Employeur', 'Employer')}</th>
                <th>{tr('Statut', 'Status')}</th>
                <th>{tr('Plan', 'Plan')}</th>
                <th>{tr('Planifié', 'Scheduled')}</th>
                <th>{tr('Recouvré', 'Recovered')}</th>
              </tr>
            </thead>
            <tbody>
              {s.data.items.map((r) => (
                <tr key={r.id}>
                  <td><Link to={`/requests/${r.id}`}>{r.reference}</Link></td>
                  <td>{r.employer}</td>
                  <td><StatusChip status={r.status} /></td>
                  <td>{r.plan_state ? <Link to={`/payment-plans/${r.id}`}><StatusChip status={r.plan_state} /></Link> : '—'}</td>
                  <td>{formatMoney(r.scheduled)}</td>
                  <td>{formatMoney(r.recovered)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!s.data.items.length && (
            <p>{tr('Aucun dossier soumis sur cette période.', 'No submitted requests in this period.')}</p>
          )}
        </section>
      )}
    </Frame>
  );
}

export function AuditTrail() {
  const { tr, formatDateTime } = useTranslation();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const s = useData<{
    items: { id: string; actor: string; reference: string | null; request_id: string | null; created_at: string; action: string }[];
    total: number;
  }>(`/audit?page=${page}&q=${encodeURIComponent(q)}`);

  return (
    <Frame
      title={tr('Journal d’audit', 'Audit trail')}
      description={tr(
        'Historique horodaté des actions sur les comptes, la configuration, les demandes et les paiements.',
        'Recorded account, configuration, request and payment actions.',
      )}
    >
      <form
        className="actor-actions"
        onSubmit={(e) => {
          e.preventDefault();
          setQ(search);
          setPage(1);
        }}
      >
        <label>
          {tr('Acteur, action ou référence', 'Actor, action or reference')}
          <input value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <button type="submit">{tr('Rechercher', 'Search')}</button>
      </form>
      <Load state={s} />
      {s.data && (
        <section className="panel">
          <table>
            <thead>
              <tr>
                <th>{tr('Date / Heure', 'Time')}</th>
                <th>{tr('Acteur', 'Actor')}</th>
                <th>{tr('Action', 'Action')}</th>
                <th>{tr('Dossier', 'Request')}</th>
              </tr>
            </thead>
            <tbody>
              {s.data.items.map((a) => (
                <tr key={a.id}>
                  <td>{formatDateTime(a.created_at)}</td>
                  <td>{a.actor || tr('Système', 'System')}</td>
                  <td className="actor-wrap">{a.action}</td>
                  <td>{a.request_id ? <Link to={`/requests/${a.request_id}`}>{a.reference}</Link> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager page={page} total={s.data.total} onPage={setPage} />
        </section>
      )}
    </Frame>
  );
}

export function Correspondence() {
  const { tr } = useTranslation();
  const { requestId, kind } = useParams();
  const s = useData<{
    title: string;
    body: string;
    notice: string;
    templateVersion: number;
    reference: string;
    kind?: string;
    employerName?: string;
    cnpsNumber?: string | null;
    decisionNumber?: string;
    legalReference?: string;
    remissionRate?: string;
    remissionAmount?: string;
    reliquatAmount?: string;
    reliquatDeadline?: string;
    signer?: string;
  }>(`/correspondence/${requestId}/${kind}`);

  return (
    <div className="dg-page">
      <div className="page-actions dg-no-print">
        <Link className="page-button" to={`/requests/${requestId}`}>
          {tr('← Retour au dossier', '← Back to request')}
        </Link>
        {s.data && (
          <button type="button" className="page-button page-button-primary" onClick={() => window.print()}>
            {tr('Imprimer / Enregistrer en PDF', 'Print / Save as PDF')}
          </button>
        )}
      </div>
      <Load state={s} />
      {s.data && (
        <article className="dg-official-doc">
          <header className="dg-official-letterhead">
            <p>{tr('République du Cameroun · Paix – Travail – Patrie', 'Republic of Cameroon · Peace – Work – Fatherland')}</p>
            <p><strong>{tr('Caisse Nationale de Prévoyance Sociale (CNPS) — Direction Générale', 'National Social Insurance Fund (CNPS) — General Directorate')}</strong></p>
            <h2>{s.data.title}</h2>
            <p>
              {tr('Dossier :', 'File:')} <strong>{s.data.reference}</strong>
              {s.data.decisionNumber ? ` · ${tr('Décision N°', 'Decision No.')} ${s.data.decisionNumber}` : ''}
            </p>
          </header>

          {s.data.kind === 'remission_decision' && (
            <div className="dg-summary-strip">
              <div><span>{tr('Employeur', 'Employer')}</span><strong>{s.data.employerName || '—'}</strong></div>
              <div><span>{tr('N° CNPS', 'CNPS No.')}</span><strong>{s.data.cnpsNumber || '—'}</strong></div>
              <div><span>{tr('Taux / Montant MPR remis', 'Remitted MPR rate / amount')}</span><strong>{s.data.remissionRate} ({s.data.remissionAmount})</strong></div>
              <div><span>{tr('Reliquat à payer', 'Balance due')}</span><strong>{s.data.reliquatAmount}</strong></div>
              <div><span>{tr('Échéance du reliquat', 'Balance deadline')}</span><strong>{s.data.reliquatDeadline}</strong></div>
              <div><span>{tr('Signataire', 'Signatory')}</span><strong>{s.data.signer}</strong></div>
            </div>
          )}

          <div className="dg-official-body">{s.data.body}</div>

          <p className="dg-cell-sub">
            {s.data.notice} ({tr('Modèle', 'Template')} v{s.data.templateVersion})
          </p>
        </article>
      )}
    </div>
  );
}

export function HelpContact() {
  const { tr } = useTranslation();
  const s = useData<{ supportContact: string }>('/help');
  return (
    <Frame title={tr('Aide & support', 'Help & support')}>
      <Load state={s} />
      <section className="panel">
        <h2>{tr('Contact support', 'Support contact')}</h2>
        <p>{s.data?.supportContact || tr('Votre administrateur n’a pas encore configuré de contact support.', 'Your administrator has not configured a support contact.')}</p>
      </section>
    </Frame>
  );
}
