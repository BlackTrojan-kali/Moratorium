import { useEffect, useState } from 'react';
import { Check, FileText } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../app/api';
import { PageHeader } from '../../components/ui/PageHeader';
import { useTranslation } from '../../i18n/I18nContext';
import { blankForm, kinds, filePayload, downloadUrl, type RequestFile, type RequestForm } from './requestTypes';
import './requests.css';

export function RequestEditor() {
  const { tr, docKindLabel } = useTranslation();
  const { requestId } = useParams();
  const navigate = useNavigate();
  const [record, setRecord] = useState<RequestFile | null>(null);
  const [form, setForm] = useState<RequestForm>(blankForm);
  const [employer, setEmployer] = useState({ name: '', cnps_number: '' });
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [kind, setKind] = useState('request_letter');
  const [file, setFile] = useState<File | null>(null);

  const steps = [
    {
      label: tr('Employeur', 'Employer'),
      hint: tr('Organisation et contact', 'Organisation and contact'),
      description: tr(
        'Vérifiez les coordonnées de votre organisation et de la personne de contact qui suivra cette demande.',
        'Verify your organisation details and the contact person who will manage this request.',
      ),
    },
    {
      label: tr('Dette', 'Debt'),
      hint: tr('Montant dû à la CNPS', 'Amount owed to CNPS'),
      description: tr(
        'Saisissez le montant total de la dette figurant sur votre relevé de dette.',
        'Enter the total debt shown on your debt statement.',
      ),
    },
    {
      label: tr('Proposition', 'Proposal'),
      hint: tr('Plan de remboursement', 'Repayment plan'),
      description: tr(
        'Proposez une durée d\'étalement et, le cas échéant, demandez une remise gracieuse de pénalités.',
        'Propose a repayment period and, if relevant, request remission of penalties.',
      ),
    },
    {
      label: tr('Documents', 'Documents'),
      hint: tr('Pièces justificatives', 'Supporting files'),
      description: tr(
        'Joignez les justificatifs requis. PDF, PNG ou JPEG, 5 Mio chacun, jusqu\'à 20 documents.',
        'Attach the required evidence. PDF, PNG or JPEG, 5 MiB each, up to 20 documents.',
      ),
    },
    {
      label: tr('Récapitulatif', 'Review'),
      hint: tr('Confirmer et soumettre', 'Confirm and submit'),
      description: tr(
        'Vérifiez le résumé, confirmez l\'exactitude des informations puis soumettez la demande.',
        'Check the summary, confirm accuracy, then submit the request for review.',
      ),
    },
  ];

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    const load = requestId
      ? api<{ request: RequestFile }>(`/requests/${requestId}`).then(data => {
          if (live) {
            setRecord(data.request);
            setForm(data.request.form);
            setEmployer(data.request.employer);
          }
        })
      : api<{ employer: { name: string; cnps_number: string }; contactName: string; contactEmail: string }>('/employer').then(data => {
          if (live) {
            setEmployer(data.employer);
            setForm({ ...blankForm, contactName: data.contactName, contactEmail: data.contactEmail });
            setRecord(null);
          }
        });
    load.catch(e => { if (live) setError(e.message); }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [requestId]);

  async function save() {
    const result = await api<{ request: RequestFile }>(record ? `/requests/${record.id}/save` : '/requests', { ...form, version: record?.version });
    setRecord(result.request);
    setForm(result.request.form);
    return result.request;
  }

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : tr('Impossible d\'enregistrer.', 'Unable to save.'));
    } finally {
      setBusy(false);
    }
  }

  const change = (key: keyof RequestForm, value: unknown) => setForm(prev => ({ ...prev, [key]: value }));

  if (loading) return <p role="status">{tr('Chargement de la demande…', 'Loading request…')}</p>;
  if (requestId && !record) return <p role="alert">{error || tr('Demande introuvable.', 'Request not found.')}</p>;
  if (record && !['Draft', 'Action required'].includes(record.status)) {
    return (
      <section className="panel">
        <p>{tr('Cette demande est verrouillée en modification à son étape actuelle.', 'This request is locked for editing at its current stage.')}</p>
        <Link to={`/requests/${record.id}`}>{tr('Voir la demande', 'View request')}</Link>
      </section>
    );
  }

  const completed = [
    !!(form.contactName.trim() && form.contactEmail.trim()),
    !!form.debtAmount,
    form.months != null,
    (record?.documents.length || 0) > 0,
    form.declaration,
  ];

  return (
    <div className="request-workspace">
      <PageHeader
        eyebrow={tr('Portail employeur', 'Employer portal')}
        title={record ? `${tr('Modifier', 'Edit')} ${record.reference}` : tr('Nouvelle demande de moratoire', 'New moratorium request')}
        description={tr(
          'Complétez les informations employeur, dette, proposition et justificatifs avant soumission.',
          'Complete the employer, debt, proposal and supporting documents before submitting.',
        )}
        action={
          <button
            className="secondary-button"
            disabled={busy}
            onClick={() => void run(async () => {
              const r = await save();
              setMessage(tr('Brouillon enregistré.', 'Draft saved.'));
              if (!requestId) navigate(`/requests/${r.id}/edit`, { replace: true });
            })}
          >
            {tr('Enregistrer le brouillon', 'Save draft')}
          </button>
        }
      />
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <div className="request-editor">
        <nav className="request-stepper" aria-label={tr('Étapes de la demande', 'Request steps')}>
          {steps.map((s, index) => (
            <button
              type="button"
              key={s.label}
              className={`step-item${step === index ? ' active' : ''}${completed[index] && step !== index ? ' done' : ''}`}
              aria-current={step === index ? 'step' : undefined}
              onClick={() => setStep(index)}
              disabled={busy}
            >
              <span className="step-indicator">
                {completed[index] && step !== index ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : index + 1}
              </span>
              <span className="step-copy">
                <strong>{s.label}</strong>
                <small>{s.hint}</small>
              </span>
            </button>
          ))}
        </nav>
        <section className="panel request-form">
          <header className="form-heading">
            <h2>{steps[step].label}</h2>
            <p>{steps[step].description}</p>
          </header>
          <div className="form-section">
            <div className="form-grid">
              {step === 0 && (
                <>
                  <label>{tr('Raison sociale', 'Employer name')}<input readOnly value={employer.name} /></label>
                  <label>{tr('Numéro CNPS', 'CNPS number')}<input readOnly value={employer.cnps_number} /></label>
                  <label>{tr('Personne de contact', 'Contact person')}<input value={form.contactName} maxLength={120} onChange={e => change('contactName', e.target.value)} /></label>
                  <label>{tr('Adresse e-mail', 'Email')}<input type="email" value={form.contactEmail} onChange={e => change('contactEmail', e.target.value)} /></label>
                  <label className="wide">{tr('Adresse du siège', 'Registered address')}<textarea value={form.address} maxLength={500} onChange={e => change('address', e.target.value)} /></label>
                </>
              )}
              {step === 1 && (
                <>
                  <label>{tr('Dette totale en XAF', 'Total debt in XAF')}<input inputMode="numeric" value={form.debtAmount || ''} onChange={e => change('debtAmount', e.target.value)} /></label>
                  <p className="wide form-note">
                    {tr(
                      'Indiquez le montant figurant sur votre relevé de dette. Le CPS vérifie l\'acompte obligatoire avant approbation.',
                      'Use the amount shown on your debt statement. CPS verifies the mandatory deposit before approval.',
                    )}
                  </p>
                </>
              )}
              {step === 2 && (
                <>
                  <label>{tr('Durée d\'étalement demandée (mois)', 'Requested repayment months')}<input type="number" min={1} max={600} value={form.months ?? ''} onChange={e => change('months', e.target.value === '' ? null : Number(e.target.value))} /></label>
                  <label className="request-check">
                    <input type="checkbox" checked={form.remissionRequested} onChange={e => change('remissionRequested', e.target.checked)} />
                    {tr('Demander également une remise gracieuse de pénalités', 'Also request remission of penalties')}
                  </label>
                  {form.remissionRequested && (
                    <label className="wide">{tr('Motifs de la demande de remise', 'Reasons for remission')}<textarea value={form.remissionReason} maxLength={4000} onChange={e => change('remissionReason', e.target.value)} /></label>
                  )}
                </>
              )}
              {step === 3 && (
                <>
                  <p className="wide form-note">
                    {tr(
                      'Pièces requises : demande signée, relevé de dette, preuve d\'acompte et justificatif de difficultés financières. Le CPS joint son avis motivé lors de l\'instruction. PDF, PNG ou JPEG ; 5 Mio max par fichier, jusqu\'à 20 documents.',
                      'Required: signed request letter, debt statement, deposit proof and evidence of financial difficulty. CPS adds the reasoned opinion during review. PDF, PNG or JPEG; 5 MiB each, up to 20 documents.',
                    )}
                  </p>
                  <div className="upload-row wide">
                    <label>
                      {tr('Catégorie du document', 'Document category')}
                      <select value={kind} onChange={e => setKind(e.target.value)}>
                        {Object.keys(kinds).filter(key => key !== 'cps_opinion').map(key => (
                          <option key={key} value={key}>{docKindLabel(key)}</option>
                        ))}
                      </select>
                    </label>
                    <label>{tr('Fichier', 'File')}<input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={e => setFile(e.target.files?.[0] || null)} /></label>
                    <button
                      className="secondary-button"
                      disabled={busy || !file}
                      onClick={() => void run(async () => {
                        if (!file) return;
                        const data = await filePayload(file);
                        const saved = await save();
                        const result = await api<{ request: RequestFile }>(`/requests/${saved.id}/documents`, { version: saved.version, kind, fileName: file.name, data });
                        setRecord(result.request);
                        setMessage(tr('Document ajouté.', 'Document added.'));
                      })}
                    >
                      {tr('Téléverser le document', 'Upload document')}
                    </button>
                  </div>
                  {record?.documents.length ? (
                    <ul className="doc-list wide">
                      {record.documents.map(doc => (
                        <li key={doc.id}>
                          <span className="doc-icon"><FileText size={16} aria-hidden="true" /></span>
                          <span className="doc-meta">
                            <strong><a href={downloadUrl(doc.id)}>{doc.fileName}</a></strong>
                            <small>{docKindLabel(doc.kind)}</small>
                          </span>
                          <button
                            className="doc-remove"
                            disabled={busy}
                            onClick={() => void run(async () => {
                              const data = await api<{ request: RequestFile }>(`/requests/${record.id}/remove-document`, { version: record.version, documentId: doc.id });
                              setRecord(data.request);
                            })}
                          >
                            {tr('Retirer', 'Remove')}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="wide form-note">{tr('Aucun document téléversé pour le moment.', 'No documents uploaded yet.')}</p>
                  )}
                </>
              )}
              {step === 4 && (
                <>
                  <dl className="wide review-summary">
                    <div><dt>{tr('Employeur', 'Employer')}</dt><dd>{employer.name}</dd></div>
                    <div><dt>{tr('Dette', 'Debt')}</dt><dd>{form.debtAmount || tr('Non renseignée', 'Not entered')} XAF</dd></div>
                    <div><dt>{tr('Durée d\'étalement', 'Repayment period')}</dt><dd>{form.months || tr('Non renseignée', 'Not entered')} {tr('mois', 'months')}</dd></div>
                    <div><dt>{tr('Documents', 'Documents')}</dt><dd>{record?.documents.length || 0} {tr('téléversé(s)', 'uploaded')}</dd></div>
                  </dl>
                  <label className="request-check wide">
                    <input type="checkbox" checked={form.declaration} onChange={e => change('declaration', e.target.checked)} />
                    {tr(
                      'Je certifie l\'exactitude des informations saisies et des pièces justificatives fournies.',
                      'I confirm that the information and supporting documents are accurate.',
                    )}
                  </label>
                  <p className="wide form-note">
                    {tr(
                      'La soumission transmet la demande pour instruction. Elle ne vaut pas approbation.',
                      'Submitting sends the request for review. It does not constitute approval.',
                    )}
                  </p>
                </>
              )}
            </div>
          </div>
          <footer className="form-actions">
            <button className="secondary-button" disabled={busy || step === 0} onClick={() => setStep(step - 1)}>
              {tr('Précédent', 'Back')}
            </button>
            {step < 4 ? (
              <button className="primary-button" disabled={busy} onClick={() => setStep(step + 1)}>
                {tr('Continuer', 'Continue')}
              </button>
            ) : (
              <button
                className="primary-button"
                disabled={busy || !form.declaration}
                onClick={() => void run(async () => {
                  const saved = await save();
                  await api(`/requests/${saved.id}/submit`, { version: saved.version });
                  navigate(`/requests/${saved.id}`);
                })}
              >
                {busy ? tr('Soumission…', 'Submitting…') : tr('Confirmer et soumettre', 'Confirm and submit')}
              </button>
            )}
          </footer>
        </section>
      </div>
      <Link to={record ? `/requests/${record.id}` : '/requests'}>{tr('Retour aux demandes', 'Back to requests')}</Link>
    </div>
  );
}
