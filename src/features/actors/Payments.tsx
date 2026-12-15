import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../app/AuthContext';
import { useTranslation } from '../../i18n/I18nContext';
import { StatusChip } from '../../components/ui/StatusChip';
import { Frame, Load, useData, useWrite, Pager } from './common';

type PlanSummary = {
  id: string;
  reference: string;
  employerName: string;
  state: string;
  principal_xaf: string;
  totalPaid: string;
};

type Eligible = {
  id: string;
  reference: string;
  debt_amount_xaf: string;
  deposit_amount_xaf: string;
  proposed_months: number;
};

export function PaymentPlans({
  overdue = false,
  reconciliation = false,
}: {
  overdue?: boolean;
  reconciliation?: boolean;
}) {
  const { tr, formatMoney } = useTranslation();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const s = useData<{ items: PlanSummary[]; total: number; eligible: Eligible[] }>(
    `/payment-plans?page=${page}&q=${encodeURIComponent(q)}&view=${overdue ? 'overdue' : ''}`,
  );

  const title = overdue
    ? tr('Comptes en retard', 'Overdue accounts')
    : reconciliation
      ? tr('Rapprochement des paiements', 'Payment reconciliation')
      : tr('Plans de paiement', 'Payment plans');

  return (
    <Frame
      title={title}
      description={tr(
        'Échéanciers validés et paiements comptables observés. Ouvrez un plan pour consulter ses mensualités et son historique.',
        'Validated schedules and observed accounting payments. Open a plan to review its instalments and history.',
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
          {tr('Référence ou employeur', 'Reference or employer')}
          <input value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
        <button type="submit">{tr('Rechercher', 'Search')}</button>
      </form>
      <Load state={s} />
      {s.data && (
        <>
          <section className="panel">
            <table>
              <thead>
                <tr>
                  <th>{tr('Demande', 'Request')}</th>
                  <th>{tr('Employeur', 'Employer')}</th>
                  <th>{tr('Statut du plan', 'Plan status')}</th>
                  <th>{tr('Planifié', 'Scheduled')}</th>
                  <th>{tr('Enregistré', 'Recorded')}</th>
                </tr>
              </thead>
              <tbody>
                {s.data.items.map((p) => (
                  <tr key={p.id}>
                    <td><Link to={`/payment-plans/${p.id}`}>{p.reference}</Link></td>
                    <td>{p.employerName}</td>
                    <td><StatusChip status={p.state} /></td>
                    <td>{formatMoney(p.principal_xaf)}</td>
                    <td>{formatMoney(p.totalPaid)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!s.data.items.length && (
              <p>{tr('Aucun plan de paiement ne correspond à cette vue.', 'No payment plans match this view.')}</p>
            )}
            <Pager page={page} total={s.data.total} onPage={setPage} />
          </section>
          {s.data.eligible.length > 0 && (
            <section className="panel">
              <h2>{tr('Demandes approuvées en attente d’échéancier', 'Approved requests awaiting a schedule')}</h2>
              <ul>
                {s.data.eligible.map((r) => (
                  <li key={r.id}>
                    <Link to={`/payment-plans/${r.id}/new`}>
                      {r.reference} · {tr('proposer un échéancier', 'propose schedule')}
                    </Link>{' '}
                    · {tr(`${r.proposed_months} mois`, `${r.proposed_months} months`)}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </Frame>
  );
}

type Instalment = {
  id: string;
  position: number;
  due_date: string;
  amountDue: string;
  amountPaid: string;
  outstanding: string;
  status: string;
};

type Payment = {
  id: string;
  reference: string;
  amount_xaf: string;
  paid_on: string;
  evidence: string;
  reversed_at: string | null;
  reversal_reason: string | null;
};

type Plan = {
  id: string;
  reference: string;
  version: number;
  state: string;
  principal_xaf: string;
  balance: string;
  totalPaid: string;
  terms_reference: string;
  checked_through: string | null;
  instalments: Instalment[];
  payments: Payment[];
  defaults: { instalment_id: string }[];
  notes: { id: string; actorName: string; note: string; deadline: string | null }[];
  archives: { id: string; state: string; sha256: string; created_at: string }[];
  permissions: {
    edit: boolean;
    activate: boolean;
    record: boolean;
    reverse: boolean;
    followUp: boolean;
  };
};

export function PaymentPlan() {
  const { tr } = useTranslation();
  const { requestId } = useParams();
  const s = useData<Plan>(`/payment-plans/${requestId}`);
  return (
    <Frame title={s.data?.reference || tr('Plan de paiement', 'Payment plan')}>
      <Link to="/payment-plans">{tr('Tous les plans de paiement', 'All payment plans')}</Link>
      <Load state={s} />
      {s.data && <PlanContent key={s.data.version} plan={s.data} reload={s.reload} />}
    </Frame>
  );
}

function PlanContent({ plan, reload }: { plan: Plan; reload: () => void }) {
  const { tr, formatMoney, formatDate, formatDateTime, statusLabel } = useTranslation();
  const w = useWrite(reload);
  const [note, setNote] = useState('');
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [paidOn, setPaidOn] = useState('');
  const [evidence, setEvidence] = useState('');
  const [through, setThrough] = useState('');
  const [statement, setStatement] = useState('');
  const [complete, setComplete] = useState(false);
  const [paymentId, setPaymentId] = useState('');
  const [correction, setCorrection] = useState('');
  const [follow, setFollow] = useState('');
  const [deadline, setDeadline] = useState('');

  const action = (name: string, body: object) =>
    w.write(`/payment-plans/${plan.id}/${name}`, { version: plan.version, ...body });

  return (
    <>
      {w.feedback}
      <section className="panel">
        <h2>{statusLabel(plan.state)}</h2>
        <p>
          {tr('Planifié :', 'Scheduled:')} {formatMoney(plan.principal_xaf)} ·{' '}
          {tr('Observé :', 'Observed:')} {formatMoney(plan.totalPaid)} ·{' '}
          {tr('Solde :', 'Balance:')} {formatMoney(plan.balance)}
        </p>
        <p>{tr('Référence de l’échéancier :', 'Schedule reference:')} {plan.terms_reference}</p>
        <p>
          {tr('Pointage comptable complet jusqu’au :', 'Complete accounting check through:')}{' '}
          {plan.checked_through ? formatDate(plan.checked_through) : tr('Non encore confirmé', 'Not yet confirmed')}.{' '}
          {tr('Échéances impayées distinctes :', 'Distinct missed instalments:')} {plan.defaults.length}.
        </p>
        <Link to={`/requests/${plan.id}`}>
          {tr('Ouvrir le dossier et l’historique des décisions', 'Open request and decision history')}
        </Link>
        {plan.state === 'Defaulted' && (
          <p className="actor-note">
            {tr(
              'Clôturé pour défauts répétés. Le service compétent doit engager le transfert au contentieux.',
              'Closed for repeated default. The responsible office must arrange legal referral; no external referral has been sent.',
            )}
          </p>
        )}
        <table>
          <thead>
            <tr>
              <th>{tr('Échéance', 'Instalment')}</th>
              <th>{tr('Date limite', 'Due date')}</th>
              <th>{tr('Montant', 'Amount')}</th>
              <th>{tr('Payé', 'Paid')}</th>
              <th>{tr('Statut', 'Status')}</th>
            </tr>
          </thead>
          <tbody>
            {plan.instalments.map((i) => (
              <tr key={i.id}>
                <td>{i.position}</td>
                <td>{formatDate(i.due_date)}</td>
                <td>{formatMoney(i.amountDue)}</td>
                <td>{formatMoney(i.amountPaid)}</td>
                <td><StatusChip status={i.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {plan.permissions.edit && <ScheduleEditor requestId={plan.id} plan={plan} reload={reload} />}

      {plan.permissions.activate && (
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            void action('activate', { note });
          }}
        >
          <h2>{tr('Valider l’échéancier', 'Validate schedule')}</h2>
          <p>
            {tr(
              'Vérifiez les dates, montants et la référence d’autorité ci-dessus. La validation active le suivi des paiements.',
              'Review the dates, amounts and authority reference above. Validation activates payment tracking.',
            )}
          </p>
          <fieldset disabled={w.disabled}>
            <label>
              {tr('Motifs de validation', 'Approval grounds')}
              <textarea required value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            <button type="submit">{tr('Approuver et activer l’échéancier', 'Approve and activate schedule')}</button>
          </fieldset>
        </form>
      )}

      <section className="panel">
        <h2>{tr('Paiements observés', 'Observed payments')}</h2>
        <p>
          {tr(
            'Il s’agit de constatations comptables vérifiées et non de nouvelles opérations bancaires.',
            'These are verified observations of accounting records, not new bank transactions.',
          )}
        </p>
        <table>
          <thead>
            <tr>
              <th>{tr('Référence', 'Reference')}</th>
              <th>{tr('Payé le', 'Paid on')}</th>
              <th>{tr('Montant', 'Amount')}</th>
              <th>{tr('Justificatif', 'Evidence')}</th>
              <th>{tr('Correction', 'Correction')}</th>
            </tr>
          </thead>
          <tbody>
            {plan.payments.map((p) => (
              <tr key={p.id}>
                <td>{p.reference}</td>
                <td>{formatDate(p.paid_on)}</td>
                <td>{formatMoney(p.amount_xaf)}</td>
                <td>{p.evidence}</td>
                <td>{p.reversed_at ? p.reversal_reason : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!plan.payments.length && (
          <p>{tr('Aucun paiement constaté pour le moment.', 'No payment observations recorded.')}</p>
        )}
      </section>

      {plan.permissions.record && (
        <div className="actor-grid">
          <form
            className="panel"
            onSubmit={(e) => {
              e.preventDefault();
              void action('observe', { amount, reference, paidOn, evidence });
            }}
          >
            <h2>{tr('Enregistrer un paiement comptable', 'Record accounting observation')}</h2>
            <fieldset disabled={w.disabled}>
              <label>
                {tr('Référence de transaction comptable', 'Accounting transaction reference')}
                <input required maxLength={200} value={reference} onChange={(e) => setReference(e.target.value)} />
              </label>
              <label>
                {tr('Montant (XAF)', 'Amount (XAF)')}
                <input required inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </label>
              <label>
                {tr('Date de paiement', 'Payment date')}
                <input type="date" required value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
              </label>
              <label>
                {tr('Source et référence justificative', 'Source and evidence reference')}
                <textarea required value={evidence} onChange={(e) => setEvidence(e.target.value)} />
              </label>
              <button type="submit">{tr('Enregistrer le paiement vérifié', 'Record verified payment')}</button>
            </fieldset>
          </form>

          <form
            className="panel"
            onSubmit={(e) => {
              e.preventDefault();
              void action('reconcile', { through, evidence: statement, complete });
            }}
          >
            <h2>{tr('Rapprocher une période échue', 'Reconcile a completed period')}</h2>
            <p>
              {tr(
                'Les impayés peuvent entraîner la clôture pour défaut après trois échéances distinctes manquées au-delà du délai de grâce.',
                'Missing payments can trigger default closure after three distinct missed instalments and the approved grace period.',
              )}
            </p>
            <fieldset disabled={w.disabled}>
              <label>
                {tr('Vérifié jusqu’au', 'Checked through')}
                <input type="date" required value={through} onChange={(e) => setThrough(e.target.value)} />
              </label>
              <label>
                {tr('Référence du relevé comptable complet', 'Complete accounting statement reference')}
                <textarea required value={statement} onChange={(e) => setStatement(e.target.value)} />
              </label>
              <label className="actor-check">
                <input type="checkbox" checked={complete} required onChange={(e) => setComplete(e.target.checked)} />
                {tr('J’ai vérifié et enregistré tous les paiements jusqu’à cette date.', 'I checked and recorded all payments through this date.')}
              </label>
              <button type="submit">{tr('Rapprocher les paiements', 'Reconcile recorded payments')}</button>
            </fieldset>
          </form>
        </div>
      )}

      {plan.permissions.reverse && plan.payments.some((p) => !p.reversed_at) && (
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            void action('reverse', { paymentId, note: correction });
          }}
        >
          <h2>{tr('Corriger une constatation', 'Correct an observation')}</h2>
          <p>
            {tr(
              'L’enregistrement d’origine est conservé. Corriger un plan soldé rouvre son solde et conserve son archive antérieure.',
              'The original record is retained. Correcting a completed plan reopens its balance and preserves its earlier archive.',
            )}
          </p>
          <fieldset disabled={w.disabled}>
            <label>
              {tr('Paiement', 'Payment')}
              <select required value={paymentId} onChange={(e) => setPaymentId(e.target.value)}>
                <option value="">{tr('Sélectionner un paiement', 'Select payment')}</option>
                {plan.payments
                  .filter((p) => !p.reversed_at)
                  .map((p) => (
                    <option key={p.id} value={p.id}>{p.reference}</option>
                  ))}
              </select>
            </label>
            <label>
              {tr('Motif de correction', 'Correction reason')}
              <textarea required value={correction} onChange={(e) => setCorrection(e.target.value)} />
            </label>
            <button type="submit">{tr('Annuler cette constatation', 'Reverse observation')}</button>
          </fieldset>
        </form>
      )}

      <section className="panel">
        <h2>{tr('Suivi de recouvrement', 'Recovery follow-up')}</h2>
        <Link to={`/requests/${plan.id}/correspondence/reminder`}>
          {tr('Consulter le modèle de relance', 'Review reminder correspondence')}
        </Link>
        {plan.notes.map((n) => (
          <p key={n.id}>
            <strong>{n.actorName}</strong>: {n.note}
            {n.deadline && ` · ${tr('Échéance', 'Deadline')} ${formatDate(n.deadline)}`}
          </p>
        ))}
        {!plan.notes.length && <p>{tr('Aucune relance enregistrée.', 'No follow-up recorded.')}</p>}
        {plan.permissions.followUp && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void action('follow-up', { note: follow, deadline });
            }}
          >
            <fieldset disabled={w.disabled}>
              <label>
                {tr('Note de suivi ou de relance', 'Follow-up or reminder record')}
                <textarea required value={follow} onChange={(e) => setFollow(e.target.value)} />
              </label>
              <label>
                {tr('Date limite de régularisation', 'Regularisation deadline')}
                <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
              </label>
              <button type="submit">
                {tr('Enregistrer le suivi et notifier', 'Record follow-up and notify in app')}
              </button>
            </fieldset>
          </form>
        )}
      </section>

      {plan.archives.length > 0 && (
        <section className="panel">
          <h2>{tr('Archives de clôture', 'Closure archives')}</h2>
          {plan.archives.map((a) => (
            <p key={a.id}>
              <Link to={`/payment-plans/${plan.id}/archive/${a.id}`}>
                {statusLabel(a.state)} · {formatDateTime(a.created_at)}
              </Link>
              <small className="actor-wrap"> SHA-256: {a.sha256}</small>
            </p>
          ))}
          <p>
            {tr(
              'L’empreinte identifie la capture archivée du plan.',
              'The checksum identifies the saved snapshot; it is not a certified legal timestamp.',
            )}
          </p>
        </section>
      )}
    </>
  );
}

type RequestData = {
  request: {
    id: string;
    version: number;
    reference: string;
    months: number;
    debtAmount: string;
    deposit: { amount: string };
    status: string;
  };
};

export function NewSchedule() {
  const { tr } = useTranslation();
  const { requestId } = useParams();
  const { user } = useAuth();
  return (
    <Frame title={tr('Proposer un échéancier de paiement', 'Propose payment schedule')}>
      {user?.role === 'cps' ? (
        <ScheduleEditor requestId={requestId!} />
      ) : (
        <p>{tr('Accès réservé au CPS.', 'CPS access required.')}</p>
      )}
    </Frame>
  );
}

function ScheduleEditor({
  requestId,
  plan,
  reload,
}: {
  requestId: string;
  plan?: Plan;
  reload?: () => void;
}) {
  const { tr, formatMoney } = useTranslation();
  const s = useData<RequestData>(`/requests/${requestId}`);
  const [first, setFirst] = useState('');
  const [terms, setTerms] = useState(plan?.terms_reference || '');
  const [rows, setRows] = useState<{ dueDate: string; amount: string }[]>(
    plan?.instalments.map((i) => ({ dueDate: i.due_date, amount: i.amountDue })) || [],
  );
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const w = useWrite(() => {
    setSaved(true);
    reload?.();
  });

  function generate() {
    try {
      if (!s.data || !/^\d{4}-\d{2}-\d{2}$/.test(first)) {
        throw Error(tr('Choisissez la première date d’échéance.', 'Choose the first due date.'));
      }
      const r = s.data.request;
      const total = BigInt(r.debtAmount) - BigInt(r.deposit?.amount || 0);
      const count = r.months;
      if (total < BigInt(count)) {
        throw Error(tr('Le solde doit couvrir au moins 1 XAF par mensualité.', 'The balance must cover at least one XAF per instalment.'));
      }
      const [year, month, day] = first.split('-').map(Number);
      setRows(
        Array.from({ length: count }, (_, index) => {
          const target = new Date(Date.UTC(year, month - 1 + index, 1));
          const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
          target.setUTCDate(Math.min(day, last));
          return {
            dueDate: target.toISOString().slice(0, 10),
            amount: (total / BigInt(count) + (index < Number(total % BigInt(count)) ? 1n : 0n)).toString(),
          };
        }),
      );
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : tr('Impossible de générer l’échéancier.', 'Unable to generate schedule.'));
    }
  }

  return (
    <section className="panel">
      <h2>{plan ? tr('Réviser l’échéancier proposé', 'Revise proposed schedule') : tr('Nouvel échéancier', 'New schedule')}</h2>
      <Load state={s} />
      {w.feedback}
      {error && <p role="alert">{error}</p>}
      {saved ? (
        <Link to={`/payment-plans/${requestId}`}>
          {tr('Ouvrir l’échéancier enregistré pour validation', 'Open saved schedule for validation')}
        </Link>
      ) : (
        s.data && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void w.write(`/payment-plans/${requestId}/schedule`, {
                version: plan?.version ?? s.data!.request.version,
                termsReference: terms,
                instalments: rows,
              });
            }}
          >
            <p>
              {s.data.request.reference} · {tr(`${s.data.request.months} mensualités`, `${s.data.request.months} instalments`)} ·{' '}
              {tr('Solde', 'Balance')}{' '}
              {formatMoney((BigInt(s.data.request.debtAmount) - BigInt(s.data.request.deposit.amount || 0)).toString())}
            </p>
            <fieldset disabled={w.disabled}>
              <label>
                {tr('Date de première échéance', 'First due date')}
                <input type="date" value={first} onChange={(e) => setFirst(e.target.value)} />
              </label>
              <button type="button" onClick={generate}>
                {tr('Générer une proposition mensuelle', 'Generate monthly proposal')}
              </button>
              <p>
                {tr(
                  'Vérifiez et ajustez chaque date et montant avant enregistrement. Le décideur final assigné devra valider l’échéancier.',
                  'Review and adjust every date and amount before saving. The final assigned decision actor must validate the schedule.',
                )}
              </p>
              <label>
                {tr('Référence de décision / autorité', 'Schedule authority/reference')}
                <input required maxLength={300} value={terms} onChange={(e) => setTerms(e.target.value)} />
              </label>
              <table>
                <thead>
                  <tr>
                    <th>{tr('Échéance', 'Instalment')}</th>
                    <th>{tr('Date limite', 'Due date')}</th>
                    <th>{tr('Montant XAF', 'Amount XAF')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, index) => (
                    <tr key={index}>
                      <td>{index + 1}</td>
                      <td>
                        <input
                          aria-label={`${tr('Date limite', 'Due date')} ${index + 1}`}
                          type="date"
                          required
                          value={r.dueDate}
                          onChange={(e) =>
                            setRows((v) => v.map((i, n) => (n === index ? { ...i, dueDate: e.target.value } : i)))
                          }
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`${tr('Montant', 'Amount')} ${index + 1}`}
                          required
                          inputMode="numeric"
                          value={r.amount}
                          onChange={(e) =>
                            setRows((v) => v.map((i, n) => (n === index ? { ...i, amount: e.target.value } : i)))
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button type="submit" disabled={!rows.length}>
                {tr('Enregistrer l’échéancier proposé', 'Save proposed schedule')}
              </button>
            </fieldset>
          </form>
        )
      )}
    </section>
  );
}

export function PaymentArchive() {
  const { tr } = useTranslation();
  const { requestId, archiveId } = useParams();
  const s = useData<{ snapshot: unknown; sha256: string }>(
    `/payment-plans/${requestId}/archive/${archiveId}`,
  );
  return (
    <Frame title={tr('Archive de clôture', 'Closure archive')}>
      <Link to={`/payment-plans/${requestId}`}>{tr('Retour au plan', 'Back to plan')}</Link>
      <Load state={s} />
      {s.data && (
        <section className="panel">
          <p className="actor-wrap">{tr('Empreinte SHA-256 :', 'Checksum:')} {s.data.sha256}</p>
          <pre>{JSON.stringify(s.data.snapshot, null, 2)}</pre>
          <button type="button" onClick={() => window.print()}>{tr('Imprimer l’archive', 'Print archive')}</button>
        </section>
      )}
    </Frame>
  );
}
