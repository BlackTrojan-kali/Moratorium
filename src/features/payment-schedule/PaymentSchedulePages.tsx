import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useData, Load } from '../actors/common';
import { useNewRequestModal } from '../deposit/NewRequestModalContext';
import { useTranslation } from '../../i18n/I18nContext';
import '../../styles/payment-schedule.css';

interface Instalment {
  id: string;
  position: number;
  due_date: string;
  amount_xaf: string;
  amountDue: string;
  amountPaid: string;
  outstanding: string;
  status: string;
}

interface Payment {
  id: string;
  reference: string;
  amount_xaf: string;
  paid_on: string;
  evidence: string;
  reversed_at: string | null;
  reversal_reason: string | null;
  recordedBy?: string;
}

interface RecoveryNote {
  id: string;
  actorName: string;
  note: string;
  deadline: string | null;
}

export interface PlanDetailData {
  id: string;
  reference: string;
  version: number;
  state: string;
  principal_xaf: string;
  balance: string;
  totalPaid: string;
  terms_reference: string;
  checked_through: string | null;
  debtAmount?: string | null;
  depositAmount?: string | null;
  depositReference?: string | null;
  employerName?: string | null;
  cnpsNumber?: string | null;
  proposedMonths?: number | null;
  instalments: Instalment[];
  payments: Payment[];
  defaults: { instalment_id: string }[];
  notes: RecoveryNote[];
  permissions: {
    edit: boolean;
    activate: boolean;
    record: boolean;
    reverse: boolean;
    followUp: boolean;
  };
}

interface PlanSummary {
  id: string;
  reference: string;
  employerName: string;
  state: string;
  principal_xaf: string;
  totalPaid: string;
  balance?: string;
  debtAmount?: string;
  depositAmount?: string;
}

function statusBadgeClass(status: string): string {
  switch (status.toLowerCase()) {
    case 'paid':
    case 'payé':
    case 'completed':
    case 'soldé':
      return 'paid';
    case 'partially paid':
    case 'partiellement payé':
      return 'partially-paid';
    case 'overdue':
    case 'en retard':
    case 'defaulted':
      return 'overdue';
    default:
      return 'scheduled';
  }
}

export function PaymentSchedulePage() {
  const { tr, formatMoney, statusLabel } = useTranslation();
  const { requestId } = useParams<{ requestId?: string }>();
  const plansState = useData<{ items: PlanSummary[]; total: number }>('/payment-plans');
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const { openNewRequestModal } = useNewRequestModal();

  const activeId = requestId || selectedPlanId || (plansState.data?.items?.[0]?.id ?? null);

  return (
    <div className="schedule-module">
      <Load state={plansState} />

      {plansState.data && (
        <>
          {plansState.data.items.length === 0 ? (
            <div className="schedule-empty">
              <span style={{ fontSize: '48px' }}>📅</span>
              <h3>{tr('Aucun échéancier de paiement disponible', 'No payment schedule available')}</h3>
              <p>
                {tr(
                  'Votre échéancier de paiement sera automatiquement généré dès que votre demande de moratoire aura été validée et approuvée par la CNPS.',
                  'Your payment schedule will be automatically generated once your moratorium request has been validated and approved by CNPS.',
                )}
              </p>
              <div className="schedule-actions" style={{ justifyContent: 'center' }}>
                <Link className="primary-button" to="/requests">
                  {tr('Consulter mes demandes', 'View my requests')}
                </Link>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={openNewRequestModal}
                >
                  {tr('Nouvelle demande de moratoire', 'New moratorium request')}
                </button>
              </div>
            </div>
          ) : (
            <>
              {plansState.data.items.length > 1 && !requestId && (
                <div style={{ marginBottom: 20 }}>
                  <label style={{ fontWeight: 600, marginRight: 10, fontSize: 14 }}>
                    {tr('Sélectionner un moratoire :', 'Select a moratorium:')}
                  </label>
                  <select
                    value={activeId || ''}
                    onChange={e => setSelectedPlanId(e.target.value)}
                    style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid var(--sifor-border, #c2d5ca)', background: 'var(--sifor-surface, #ffffff)', color: 'var(--sifor-text, #20372b)', font: 'inherit' }}
                  >
                    {plansState.data.items.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.reference} ({statusLabel(p.state)}) — {tr('Reste :', 'Remaining:')} {formatMoney(p.balance || p.principal_xaf)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {activeId && <PaymentScheduleDetails planId={activeId} />}
            </>
          )}
        </>
      )}
    </div>
  );
}

export function PaymentScheduleDetails({ planId }: { planId: string }) {
  const { tr, formatMoney, formatDate, statusLabel } = useTranslation();
  const planState = useData<PlanDetailData>(`/payment-plans/${planId}`);
  const plan = planState.data;

  if (planState.loading) {
    return <p role="status">{tr('Chargement de votre échéancier…', 'Loading your payment schedule…')}</p>;
  }

  if (planState.error || !plan) {
    return (
      <div className="schedule-empty">
        <p role="alert">{tr('Impossible de charger cet échéancier de paiement.', 'Unable to load this payment schedule.')}</p>
        <Link className="secondary-button" to="/payments">
          {tr('Retour aux échéanciers', 'Back to payment schedules')}
        </Link>
      </div>
    );
  }

  const principal = BigInt(plan.principal_xaf || '0');
  const paid = BigInt(plan.totalPaid || '0');
  const balance = BigInt(plan.balance || (principal - paid).toString());
  const percent = principal > 0n ? Math.min(100, Number((paid * 100n) / principal)) : 0;

  // Next pending instalment
  const nextInstalment = plan.instalments.find(i => i.status !== 'Paid');
  const isOverdue = nextInstalment
    ? new Date(nextInstalment.due_date + 'T00:00:00Z') < new Date()
    : false;

  return (
    <div>
      {/* Official CNPS Print Header (visible only on print) */}
      <div className="schedule-print-header">
        <p style={{ fontWeight: 'bold', margin: '0 0 4px', fontSize: '13px' }}>
          {tr('RÉPUBLIQUE DU CAMEROUN · PAIX – TRAVAIL – PATRIE', 'REPUBLIC OF CAMEROON · PEACE – WORK – FATHERLAND')}
        </p>
        <p style={{ fontWeight: 'bold', margin: '0 0 10px', fontSize: '14px', color: '#14583d' }}>
          {tr('CAISSE NATIONALE DE PRÉVOYANCE SOCIALE (CNPS)', 'NATIONAL SOCIAL INSURANCE FUND (CNPS)')}
        </p>
        <h2 style={{ margin: '8px 0', fontSize: '18px' }}>
          {tr('ÉCHÉANCIER DE PAIEMENT DU MORATOIRE', 'MORATORIUM PAYMENT SCHEDULE')}
        </h2>
        <p style={{ margin: 0, fontSize: '12px' }}>
          {tr('Réf. Demande :', 'Request Ref.:')} <strong>{plan.reference}</strong> · {tr('Réf. Décision :', 'Decision Ref.:')} {plan.terms_reference || 'N/A'}
        </p>
        {plan.employerName && (
          <p style={{ margin: '4px 0 0', fontSize: '12px' }}>
            {tr('Employeur :', 'Employer:')} <strong>{plan.employerName}</strong> {plan.cnpsNumber ? `(${tr('N° CNPS', 'CNPS No.')}: ${plan.cnpsNumber})` : ''}
          </p>
        )}
      </div>

      {/* Screen Heading */}
      <header className="schedule-heading">
        <div>
          <p className="schedule-eyebrow">{tr('MoraPay · Échéancier de paiement', 'MoraPay · Payment schedule')}</p>
          <h1>{tr('Échéancier', 'Payment schedule')} — {plan.reference}</h1>
          <p>
            {tr(
              'Suivi des échéances et des versements constatés pour votre accord de moratoire.',
              'Track instalments and verified payments for your moratorium agreement.',
            )}
          </p>
        </div>

        <div className="schedule-actions">
          <button
            type="button"
            className="primary-button"
            onClick={() => window.print()}
          >
            {tr('🖨️ Imprimer l\'échéancier officiel', '🖨️ Print official schedule')}
          </button>
          <Link
            className="secondary-button"
            to={`/requests/${plan.id}`}
          >
            {tr('📄 Voir la demande', '📄 View request')}
          </Link>
        </div>
      </header>

      {/* KPI Cards */}
      <div className="schedule-kpi-grid">
        <div className="schedule-kpi-card accent-blue">
          <p className="schedule-kpi-label">{tr('Dette sous moratoire', 'Debt under moratorium')}</p>
          <p className="schedule-kpi-value">{formatMoney(plan.debtAmount || plan.principal_xaf)}</p>
          <p className="schedule-kpi-hint">
            {plan.depositAmount
              ? `${tr('Acompte réglé :', 'Deposit paid:')} ${formatMoney(plan.depositAmount)}`
              : tr('Montant total accordé', 'Total approved amount')}
          </p>
        </div>

        <div className="schedule-kpi-card accent-green">
          <p className="schedule-kpi-label">{tr('Total réglé', 'Total paid')}</p>
          <p className="schedule-kpi-value">{formatMoney(plan.totalPaid)}</p>
          <p className="schedule-kpi-hint">{percent}% {tr('amorti à ce jour', 'repaid to date')}</p>
        </div>

        <div className="schedule-kpi-card accent-amber">
          <p className="schedule-kpi-label">{tr('Solde restant à devoir', 'Remaining balance')}</p>
          <p className="schedule-kpi-value">{formatMoney(balance.toString())}</p>
          <p className="schedule-kpi-hint">
            {plan.instalments.filter(i => i.status !== 'Paid').length} {tr('mensualités restantes', 'instalments remaining')}
          </p>
        </div>

        <div className={`schedule-kpi-card ${isOverdue ? 'accent-red' : 'accent-green'}`}>
          <p className="schedule-kpi-label">{tr('Prochaine échéance', 'Next due instalment')}</p>
          <p className="schedule-kpi-value">
            {nextInstalment ? formatMoney(nextInstalment.amountDue) : tr('Soldé', 'Completed')}
          </p>
          <p className="schedule-kpi-hint">
            {nextInstalment
              ? `${tr('Date limite :', 'Due date:')} ${formatDate(nextInstalment.due_date)}`
              : tr('Toutes les échéances sont réglées', 'All instalments have been paid')}
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <section className="schedule-progress-panel">
        <div className="schedule-progress-header">
          <h3 className="schedule-progress-title">{tr('Progression de l\'amortissement du moratoire', 'Moratorium repayment progress')}</h3>
          <span className="schedule-progress-percent">{percent}% {tr('réglé', 'paid')}</span>
        </div>
        <div className="schedule-progress-track">
          <div
            className="schedule-progress-fill"
            style={{ width: `${percent}%` }}
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
        <div className="schedule-progress-footer">
          <span>{tr('Payé :', 'Paid:')} <strong>{formatMoney(plan.totalPaid)}</strong></span>
          <span>{tr('Reste à payer :', 'Remaining:')} <strong>{formatMoney(balance.toString())}</strong></span>
        </div>
      </section>

      {/* Next Due Alert */}
      {nextInstalment && (
        <div className={`schedule-next-due-callout ${isOverdue ? 'is-overdue' : ''}`}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span className="schedule-callout-icon">{isOverdue ? '⚠️' : '🗓️'}</span>
            <div className="schedule-callout-content">
              <h4>
                {tr('Mensualité N°', 'Instalment #')} {nextInstalment.position} : {formatMoney(nextInstalment.amountDue)}
              </h4>
              <p>
                {tr('Date d\'exigibilité légale :', 'Legal due date:')} <strong>{formatDate(nextInstalment.due_date)}</strong>
                {isOverdue && tr(' — Cette mensualité est en retard de paiement.', ' — This instalment is overdue.')}
              </p>
            </div>
          </div>
          <span className={`schedule-callout-badge ${isOverdue ? 'red' : 'green'}`}>
            {isOverdue ? tr('Échéance dépassée', 'Overdue') : tr('Prochaine exigibilité', 'Next due')}
          </span>
        </div>
      )}

      {/* Table: Instalments */}
      <section className="schedule-panel">
        <div className="schedule-panel-header">
          <h2>{tr('Tableau officiel des échéances', 'Official instalment schedule')}</h2>
          <p>
            {tr('Échéances mensuelles convenues avec la CNPS. Réf. décision :', 'Monthly instalments agreed with CNPS. Decision ref.:')} {plan.terms_reference || 'N/A'}.
          </p>
        </div>

        <div className="schedule-table-wrap">
          <table className="schedule-table">
            <thead>
              <tr>
                <th className="center-col">{tr('N°', '#')}</th>
                <th>{tr('Date d\'exigibilité', 'Due date')}</th>
                <th className="num-col">{tr('Montant exigible', 'Amount due')}</th>
                <th className="num-col">{tr('Montant réglé', 'Amount paid')}</th>
                <th className="num-col">{tr('Reste à payer', 'Outstanding')}</th>
                <th className="center-col">{tr('Statut', 'Status')}</th>
              </tr>
            </thead>
            <tbody>
              {plan.instalments.map(i => (
                <tr key={i.id}>
                  <td className="center-col">
                    <strong>{i.position}</strong>
                  </td>
                  <td>{formatDate(i.due_date)}</td>
                  <td className="num-col">{formatMoney(i.amountDue)}</td>
                  <td className="num-col">{formatMoney(i.amountPaid)}</td>
                  <td className="num-col">{formatMoney(i.outstanding)}</td>
                  <td className="center-col">
                    <span className={`schedule-status-chip ${statusBadgeClass(i.status)}`}>
                      {statusLabel(i.status)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Table: Observed Payments */}
      <section className="schedule-panel">
        <div className="schedule-panel-header">
          <h2>{tr('Règlements constatés & quittances CNPS', 'Recorded payments & CNPS receipts')}</h2>
          <p>
            {tr(
              'Versements vérifiés et imputés sur votre compte cotisant par le Centre de Prévoyance Sociale.',
              'Payments verified and posted to your contributor account by the Social Insurance Centre.',
            )}
          </p>
        </div>

        {plan.payments.length > 0 ? (
          <div className="schedule-table-wrap">
            <table className="schedule-table">
              <thead>
                <tr>
                  <th>{tr('Référence transaction', 'Transaction reference')}</th>
                  <th>{tr('Date de paiement', 'Payment date')}</th>
                  <th className="num-col">{tr('Montant imputé', 'Amount posted')}</th>
                  <th>{tr('Justificatif / Bordereau', 'Evidence / Slip')}</th>
                  <th>{tr('Statut', 'Status')}</th>
                </tr>
              </thead>
              <tbody>
                {plan.payments.map(p => (
                  <tr key={p.id}>
                    <td>
                      <code>{p.reference}</code>
                    </td>
                    <td>{formatDate(p.paid_on)}</td>
                    <td className="num-col">{formatMoney(p.amount_xaf)}</td>
                    <td>{p.evidence || '—'}</td>
                    <td>
                      {p.reversed_at ? (
                        <span className="schedule-status-chip overdue">
                          {tr('Annulé', 'Reversed')} ({p.reversal_reason || tr('Correction', 'Correction')})
                        </span>
                      ) : (
                        <span className="schedule-status-chip paid">{tr('Validé CNPS', 'Verified by CNPS')}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ color: 'var(--sifor-muted, #617769)', fontSize: 13, margin: '10px 0' }}>
            {tr(
              'Aucun versement d\'échéance n\'a encore été enregistré pour ce moratoire.',
              'No instalment payment has been recorded for this moratorium yet.',
            )}
          </p>
        )}
      </section>

      {/* Follow-up notes if any */}
      {plan.notes.length > 0 && (
        <section className="schedule-panel">
          <div className="schedule-panel-header">
            <h2>{tr('Notifications de recouvrement & rappels', 'Recovery notices & reminders')}</h2>
          </div>
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            {plan.notes.map(n => (
              <li key={n.id} style={{ marginBottom: 10, fontSize: 13 }}>
                <strong>{n.actorName}</strong> : {n.note}
                {n.deadline && (
                  <span style={{ color: 'var(--sifor-danger-text, #b91c1c)', fontWeight: 600 }}>
                    {' '}· {tr('Date limite de régularisation :', 'Regularisation deadline:')} {formatDate(n.deadline)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Instructions & payment info */}
      <section className="schedule-instructions">
        <h4>{tr('Modalités et consignes de paiement à la CNPS', 'CNPS payment procedures and instructions')}</h4>
        <ul>
          <li>
            <strong>{tr('Référence obligatoire :', 'Mandatory reference:')}</strong>{' '}
            {tr('Mentionnez impérativement la référence', 'Always quote reference')}{' '}
            <code>{plan.reference}</code>{' '}
            {tr(
              'sur chaque ordre de virement ou bordereau de versement bancaire.',
              'on every bank transfer order or deposit slip.',
            )}
          </li>
          <li>
            <strong>{tr('Transmission du justificatif :', 'Proof submission:')}</strong>{' '}
            {tr(
              'Transmettez copie du reçu ou bordereau de paiement à votre Centre de Prévoyance Sociale gestionnaire dès exécution.',
              'Submit a copy of the receipt or payment slip to your managing Social Insurance Centre immediately upon payment.',
            )}
          </li>
          <li>
            <strong>{tr('Défaut de paiement :', 'Default clause:')}</strong>{' '}
            {tr(
              'Tout retard de plus de 3 mensualités consécutives après le délai de grâce entraîne la caducité automatique du moratoire et le transfert du dossier au contentieux pour recouvrement forcé.',
              'Any delay exceeding 3 consecutive instalments after the grace period triggers automatic termination of the moratorium and transfer to legal enforcement.',
            )}
          </li>
        </ul>
      </section>
    </div>
  );
}

export function PaymentSchedulePrint() {
  const { tr } = useTranslation();
  const { requestId } = useParams<{ requestId: string }>();
  return (
    <div className="schedule-module">
      {requestId ? (
        <PaymentScheduleDetails planId={requestId} />
      ) : (
        <p>{tr('Veuillez spécifier une référence de moratoire.', 'Please specify a moratorium reference.')}</p>
      )}
    </div>
  );
}
