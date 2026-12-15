import { useEffect, useRef, useState } from 'react';
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';

import {
  depositApi,
  DepositError,
  downloadDocument,
} from './api';

import {
  bytes,
  dateTime,
  DocumentsTable,
  errorText,
  LoadState,
  money,
  Panel,
  useLoad,
} from './shared';

import {
  checkDocuments,
  checkFile,
  checkInput,
  formValues,
} from './validation';

import type {
  Deposit,
  DepositDocument,
  DocumentRule,
  Issue,
  Options,
} from './types';
import { useTranslation } from '../../i18n/I18nContext';

import '../../styles/deposit.css';

const STEP_KEYS = [
  'employer',
  'request',
  'documents',
  'review',
] as const;

export function DepositEditor({
  embedded = false,
  onComplete,
}: {
  embedded?: boolean;
  onComplete?: () => void;
}) {
  const { requestId } =
    useParams<{ requestId: string }>();

  const state = useLoad(
    `editor:${requestId ?? 'new'}`,
    async signal => {
      const [options, record] = await Promise.all([
        depositApi.options(signal),
        requestId
          ? depositApi.get(requestId, signal)
          : Promise.resolve(null),
      ]);

      return { options, record };
    },
  );

  return (
    <div className="deposit-module">
      <LoadState
        loading={state.loading}
        error={state.error}
        retry={state.reload}
      />

      {state.data && (
        <Editor
          key={`${requestId ?? 'new'}:${state.data.record?.version ?? 0}`}
          options={state.data.options}
          initialRecord={state.data.record}
          reload={state.reload}
          embedded={embedded}
          onComplete={onComplete}
        />
      )}
    </div>
  );
}

function Editor({
  options,
  initialRecord,
  reload,
  embedded,
  onComplete,
}: {
  options: Options;
  initialRecord: Deposit | null;
  reload: () => void;
  embedded: boolean;
  onComplete?: () => void;
}) {
  const { tr, docKindLabel } = useTranslation();
  const typeLabelOf = (code?: string, fallback?: string) =>
    code === 'moratorium'
      ? tr('Moratoire', 'Moratorium')
      : code === 'moratorium_remission'
        ? tr('Moratoire avec remise gracieuse', 'Moratorium with remission')
        : fallback ?? tr('Non sélectionné', 'Not selected');
  const navigate = useNavigate();
  const location = useLocation();

  const steps = [
    tr('Employeur', 'Employer'),
    tr('Demande', 'Request'),
    tr('Documents', 'Documents'),
    tr('Récapitulatif', 'Review'),
  ];

  const queryStep = Number(
    new URLSearchParams(location.search).get('step'),
  );

  const [step, setStep] = useState(
    Number.isInteger(queryStep) &&
    queryStep >= 0 &&
    queryStep < STEP_KEYS.length
      ? queryStep
      : 0,
  );

  const [record, setRecord] = useState(initialRecord);

  const [form, setForm] = useState(() =>
    formValues(initialRecord?.fields),
  );

  const [issues, setIssues] = useState<Issue[]>([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState(() =>
    new URLSearchParams(location.search).has('saved')
      ? tr('Brouillon enregistré.', 'Draft saved.')
      : '',
  );
  const [busy, setBusy] = useState(false);
  const [mustReload, setMustReload] = useState(false);
  const [acknowledged, setAcknowledged] =
    useState(false);

  const lock = useRef(false);
  const createKey = useRef(crypto.randomUUID());
  const submitKey = useRef(crypto.randomUUID());
  const errorBox = useRef<HTMLDivElement>(null);

  const dirty =
    JSON.stringify(form) !==
    JSON.stringify(formValues(record?.fields));

  // Everything still missing before this draft can be submitted. Shown on the
  // review step so a disabled button never comes as a surprise.
  const blockers =
    record && !dirty
      ? [
          ...checkInput(form, options, true).issues,
          ...checkDocuments(record, options),
        ]
      : [];

  const type = options.requestTypes.find(
    item => item.code === form.typeCode,
  );

  const editable =
    !record || record.permissions.edit;

  const disabled =
    busy || mustReload || !editable;

  const employer =
    record?.employer ?? options.employer;

  const debt =
    record ? record.debt : options.debt;

  useEffect(() => {
    if (issues.length || error) {
      errorBox.current?.focus();
    }
  }, [issues, error]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty || lock.current) {
        event.preventDefault();
        event.returnValue = '';
      }
    };

    const warnLink = (event: MouseEvent) => {
      if (!dirty && !lock.current) return;

      if (
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      ) return;

      const anchor =
        event.target instanceof Element
          ? event.target.closest('a')
          : null;

      if (
        !anchor ||
        anchor.target === '_blank' ||
        anchor.hasAttribute('download')
      ) return;

      if (
        lock.current ||
        !window.confirm(
          tr(
            'Vous avez des modifications non enregistrées. Quitter cette page ?',
            'You have unsaved changes. Leave this page?',
          ),
        )
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener('beforeunload', warn);
    window.document.addEventListener(
      'click',
      warnLink,
      true,
    );

    return () => {
      window.removeEventListener(
        'beforeunload',
        warn,
      );

      window.document.removeEventListener(
        'click',
        warnLink,
        true,
      );
    };
  }, [dirty]);

  async function work(
    action: () => Promise<void>,
    mutation = true,
  ) {
    if (lock.current) return;

    lock.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    setIssues([]);

    try {
      await action();
    } catch (caught) {
      setError(errorText(caught));

      if (caught instanceof DepositError) {
        setIssues(caught.issues);
      }

      if (
        mutation &&
        (
          !(caught instanceof DepositError) ||
          caught.status === 0 ||
          caught.status >= 500 ||
          [409, 412].includes(caught.status)
        )
      ) {
        setMustReload(true);
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  /**
   * Saves the draft. Returns `false` when nothing was stored, so callers can
   * keep the user on the current step. `targetStep` travels in the URL when a
   * first save creates the request and the editor reloads it.
   */
  async function persist(
    targetStep = step,
  ): Promise<boolean> {
    const result = checkInput(
      form,
      options,
      false,
    );

    if (result.issues.length) {
      setIssues(result.issues);
      return false;
    }

    let stored = false;

    await work(async () => {
      const saved = record
        ? await depositApi.save(
            record,
            result.input,
            options.csrfToken,
          )
        : await depositApi.create(
            result.input,
            options.csrfToken,
            createKey.current,
          );

      setRecord(saved);
      setForm(formValues(saved.fields));
      setAcknowledged(false);
      setMessage(tr('Brouillon enregistré.', 'Draft saved.'));
      stored = true;

      if (!record && !embedded) {
        navigate(
          `/requests/${encodeURIComponent(saved.id)}/edit?step=${targetStep}&saved=1`,
          { replace: true },
        );
      }
    });

    return stored;
  }

  function save(): void {
    void persist();
  }

  /**
   * The footer offers Delete rather than Save: drafts save themselves when you
   * continue, and a draft that is no longer wanted should be removable.
   */
  function discard(): void {
    if (!record) return;

    if (
      !window.confirm(
        tr(
          `Supprimer le brouillon ${record.reference} ? Ses documents seront retirés. Cette action est irréversible.`,
          `Delete draft ${record.reference}? Its documents will be removed. This cannot be undone.`,
        ),
      )
    ) {
      return;
    }

    void work(async () => {
      await depositApi.discard(
        record,
        options.csrfToken,
      );

      navigate('/requests', { replace: true });
      onComplete?.();
    });
  }

  /**
   * The Documents and Review steps only mean something once the request
   * exists, so moving on from the Request step saves the draft first.
   */
  async function next(): Promise<void> {
    if (step === 1 && !await persist(step + 1)) {
      return;
    }

    setStep(value =>
      Math.min(value + 1, steps.length - 1),
    );
  }

  function upload(
    rule: DocumentRule,
    file: File,
  ) {
    if (!record || dirty) {
      setError(
        tr(
          'Enregistrez le brouillon avant de téléverser des documents.',
          'Save the draft before uploading documents.',
        ),
      );
      return;
    }

    const problem = checkFile(
      file,
      rule,
      record.documents.filter(
        item => item.category === rule.code,
      ).length,
    );

    if (problem) {
      setIssues([{
        field: 'documents',
        message: problem,
      }]);
      return;
    }

    void work(async () => {
      setRecord(
        await depositApi.upload(
          record,
          rule.code,
          file,
          options.csrfToken,
          `${rule.label} - ${file.name}`,
        ),
      );

      setAcknowledged(false);
      setMessage(
        tr(
          'Fichier reçu. Son format a été vérifié ; l\'analyse antivirus n\'est pas configurée.',
          'File received. Its format was checked; malware scanning is not configured.',
        ),
      );
    });
  }

  function remove(document: DepositDocument) {
    if (
      !record ||
      !window.confirm(
        tr(
          `Retirer ${document.fileName} de ce brouillon ?`,
          `Remove ${document.fileName} from this draft?`,
        ),
      )
    ) return;

    void work(async () => {
      setRecord(
        await depositApi.remove(
          record,
          document.id,
          options.csrfToken,
        ),
      );

      setAcknowledged(false);
      setMessage(tr('Document retiré.', 'Document removed.'));
    });
  }

  async function serverCheck(): Promise<boolean> {
    if (!record) return false;

    const local = [
      ...checkInput(form, options, true).issues,
      ...checkDocuments(record, options),
    ];

    if (local.length) {
      setIssues(local);
      return false;
    }

    const result = await depositApi.validate(
      record,
      options.csrfToken,
    );

    if (!result.valid) {
      setIssues(
        result.issues.length
          ? result.issues
          : [{
              field: 'request',
              message: tr(
                'Cette demande n\'est pas encore prête pour la soumission.',
                'This request is not ready for submission.',
              ),
            }],
      );

      return false;
    }

    return true;
  }

  function submit() {
    if (!record || dirty || !acknowledged) return;

    void work(async () => {
      if (!await serverCheck()) return;

      const result = await depositApi.submit(
        record,
        options.csrfToken,
        submitKey.current,
      );

      if (
        !result.receipt?.reference ||
        !result.receipt.submittedAt ||
        result.deposit.id !== record.id
      ) {
        throw new DepositError(
          tr(
            'La soumission n\'a pas pu être confirmée. Rechargez la demande avant de réessayer.',
            'Submission could not be confirmed. Reload the request before retrying.',
          ),
        );
      }

      setRecord(result.deposit);

      navigate(
        `/requests/${encodeURIComponent(result.deposit.id)}/receipt`,
        { replace: true },
      );
      onComplete?.();
    });
  }

  function update(
    key: keyof typeof form,
    value: string,
  ) {
    setForm(current => {
      const next = { ...current, [key]: value };

      // The amount the employer deposits is 30% of the declared debt, so it is
      // filled in as soon as the debt is known. The employer can still override it.
      if (key === 'debtAmount' && type?.requiresAdvance) {
        const debt = Number(value);

        next.advanceAmount =
          Number.isSafeInteger(debt) && debt > 0
            ? String(Math.ceil(debt * 0.3))
            : '';
      }

      return next;
    });

    setAcknowledged(false);
    setIssues([]);
    setMessage('');
  }

  return (
    <>
      <header className="deposit-heading">
        <div>
          <p className="deposit-eyebrow">
            {tr('Dépôt de demande', 'Request deposit')}
          </p>

          <h1>
            {record
              ? `${tr('Modifier', 'Edit')} ${record.reference}`
              : tr('Nouvelle demande', 'New request')}
          </h1>

          <p>
            {tr(
              'Complétez votre demande et joignez les pièces justificatives requises.',
              'Complete your request and attach the required supporting documents.',
            )}
          </p>
        </div>

        {!embedded && <Link to="/requests">{tr('Mes demandes', 'My requests')}</Link>}
      </header>

      {record?.corrections.length ? (
        <Panel title={tr('Corrections demandées', 'Corrections requested')}>
          <ul>
            {record.corrections.map((note, index) => (
              <li key={index}>{note}</li>
            ))}
          </ul>
        </Panel>
      ) : null}

      {!editable && (
        <p role="status">
          {tr('Cette demande ne peut pas être modifiée.', 'This request cannot be edited.')}{' '}
          <Link
            to={`/requests/${encodeURIComponent(record!.id)}`}
          >
            {tr('Ouvrir les détails de la demande', 'Open request details')}
          </Link>.
        </p>
      )}

      <div
        ref={errorBox}
        tabIndex={-1}
        className="deposit-feedback"
      >
        {error && <p role="alert">{error}</p>}

        {issues.length > 0 && (
          <div role="alert">
            <strong>{tr('Veuillez vérifier les éléments suivants :', 'Please review the following:')}</strong>

            <ul>
              {issues.map((issue, index) => (
                <li key={index}>{issue.message}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {message && <p role="status">{message}</p>}

      {mustReload && (
        <div
          className="deposit-notice"
          role="alert"
        >
          <p>
            {tr(
              'La dernière modification n\'a pas pu être confirmée. Vérifiez le dossier enregistré avant d\'effectuer une nouvelle modification.',
              'The last change could not be confirmed. Check the saved record before making another change.',
            )}
          </p>

          {record ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (
                  !dirty ||
                  window.confirm(
                    tr(
                      'Recharger le brouillon enregistré et abandonner les modifications non sauvegardées ?',
                      'Reload the saved draft and discard unsaved field changes?',
                    ),
                  )
                ) reload();
              }}
            >
              {tr('Recharger le brouillon enregistré', 'Reload saved draft')}
            </button>
          ) : (
            <Link to="/requests">
              {tr('Vérifier mes demandes', 'Check my requests')}
            </Link>
          )}
        </div>
      )}

      <nav aria-label={tr('Étapes de la demande', 'Request steps')}>
        <ol className="deposit-steps">
          {steps.map((label, index) => {
            // Documents and Review work on a saved draft, so they stay closed
            // until the request exists.
            const locked = !record && index > 1;

            return (
              <li key={STEP_KEYS[index]}>
                <button
                  type="button"
                  disabled={busy || locked}
                  title={
                    locked
                      ? tr(
                          'Choisissez un type de demande, puis continuez depuis l\'étape Demande pour ouvrir cette étape.',
                          'Choose a request type, then continue from the Request step to open this step.',
                        )
                      : undefined
                  }
                  aria-current={
                    step === index ? 'step' : undefined
                  }
                  onClick={() => setStep(index)}
                >
                  <span>{index + 1}</span>
                  {label}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {!record && (
        <p className="deposit-hint">
          {tr(
            'Les étapes 3 et 4 s\'ouvrent dès que le brouillon est enregistré : choisissez un type de demande à l\'étape Demande et continuez.',
            'Steps 3 and 4 open once the draft is saved: choose a request type on the Request step and continue.',
          )}
        </p>
      )}

      <form
        onSubmit={event => event.preventDefault()}
        aria-busy={busy}
      >
        {step === 0 && (
          <Panel title={tr('Informations employeur', 'Employer information')}>
            <dl className="deposit-facts">
              <div>
                <dt>{tr('Employeur', 'Employer')}</dt>
                <dd>{employer.name}</dd>
              </div>

              <div>
                <dt>{tr('Numéro CNPS', 'CNPS number')}</dt>
                <dd>{employer.cnpsNumber}</dd>
              </div>

              <div>
                <dt>{tr('Adresse e-mail', 'Email')}</dt>
                <dd>{employer.email ?? tr('Indisponible', 'Unavailable')}</dd>
              </div>

              <div>
                <dt>{tr('Adresse', 'Address')}</dt>
                <dd>{employer.address ?? tr('Indisponible', 'Unavailable')}</dd>
              </div>

              <div>
                <dt>{tr('Statut employeur', 'Employer status')}</dt>
                <dd>
                  {employer.active === null
                    ? tr('Indisponible', 'Unavailable')
                    : employer.active
                      ? tr('Actif', 'Active')
                      : tr('Inactif', 'Inactive')}
                </dd>
              </div>
            </dl>

            <h3>{tr('Informations de dette de référence', 'Reference debt information')}</h3>

            {debt ? (
              <dl className="deposit-facts">
                <div>
                  <dt>{tr('Principal', 'Principal')}</dt>
                  <dd>
                    {money(debt.principal, debt.currency)}
                  </dd>
                </div>

                <div>
                  <dt>{tr('Pénalités', 'Penalties')}</dt>
                  <dd>
                    {money(debt.penalties, debt.currency)}
                  </dd>
                </div>

                <div>
                  <dt>{tr('Dernier relevé', 'Last retrieved')}</dt>
                  <dd>{dateTime(debt.observedAt)}</dd>
                </div>
              </dl>
            ) : (
              <p>{tr('Informations de dette indisponibles.', 'Debt information unavailable.')}</p>
            )}
          </Panel>
        )}

        {step === 1 && (
          <Panel title={tr('Informations de la demande', 'Request information')}>
            <fieldset disabled={disabled}>
              <div className="deposit-fields">
                {([
                  ['contactName', tr('Nom du contact', 'Contact name')],
                  ['contactEmail', tr('E-mail du contact', 'Contact email')],
                  ['address', tr('Adresse du siège', 'Registered address')],
                  ['debtAmount', tr('Dette totale déclarée (XAF)', 'Declared total debt (XAF)')],
                ] as const).map(([key, label]) => (
                  <label key={key}>
                    {label}
                    <input value={form[key]} onChange={event => update(key, event.target.value)} />
                  </label>
                ))}
                <p>
                  {tr(
                    'Le montant de la dette correspond à votre déclaration et sera vérifié sur la base du relevé justificatif. Le système de dette de référence n\'est pas encore interconnecté.',
                    'The debt amount is your declaration and will be checked against the supporting statement. Reference-system debt is not yet connected.',
                  )}
                </p>
                {form.typeCode === 'moratorium_remission' && (
                  <label>
                    {tr('Motif de la remise gracieuse', 'Reason for remission')}
                    <textarea value={form.remissionReason} onChange={event => update('remissionReason', event.target.value)} />
                  </label>
                )}
                <label>
                  {tr('Type de demande', 'Request type')}

                  <select
                    value={form.typeCode}
                    onChange={event =>
                      update('typeCode', event.target.value)
                    }
                  >
                    <option value="">
                      {tr('Sélectionner un type de demande', 'Select a request type')}
                    </option>

                    {options.requestTypes.map(item => (
                      <option
                        key={item.code}
                        value={item.code}
                      >
                        {typeLabelOf(item.code, item.label)}
                      </option>
                    ))}
                  </select>
                </label>

                {type?.requiresMonths && (
                  <label>
                    {tr('Nombre de mensualités demandé', 'Requested number of months')}

                    <input
                      inputMode="numeric"
                      type="number"
                      step="1"
                      min={type.minMonths ?? undefined}
                      max={type.maxMonths ?? undefined}
                      value={form.months}
                      onChange={event =>
                        update('months', event.target.value)
                      }
                    />

                    <small>
                      {tr('Minimum :', 'Minimum:')} {type.minMonths ?? tr('Non précisé', 'Not specified')}
                      {' · '}
                      {tr('Maximum :', 'Maximum:')} {type.maxMonths ?? tr('Non précisé', 'Not specified')}
                    </small>
                  </label>
                )}

                {type?.requiresAdvance && (
                  <label>
                    {tr('Montant de l\'acompte à verser', 'Amount to deposit')} ({options.currency})

                    <input
                      inputMode="decimal"
                      value={form.advanceAmount}
                      onChange={event =>
                        update(
                          'advanceAmount',
                          event.target.value,
                        )
                      }
                    />

                    <small>
                      {tr(
                        '30 % de la dette déclarée — prérempli automatiquement et modifiable. Montants entiers en XAF uniquement.',
                        '30% of the declared debt — filled in automatically and adjustable. Whole XAF amounts only.',
                      )}
                    </small>
                  </label>
                )}
              </div>
            </fieldset>
          </Panel>
        )}

        {step === 2 && (
          <Panel title={tr('Pièces justificatives', 'Supporting documents')}>
            {!record || dirty ? (
              <div className="deposit-issues">
                <p>
                  {record
                    ? tr(
                        'Enregistrez vos modifications avant d\'ajouter ou de retirer des documents.',
                        'Save your field changes before adding or removing documents.',
                      )
                    : tr(
                        'Les documents sont rattachés à la demande enregistrée : sauvegardez d\'abord le brouillon.',
                        'Documents are attached to the saved request, so save the draft first.',
                      )}
                </p>

                <div className="deposit-actions">
                  <button
                    type="button"
                    className="deposit-primary"
                    disabled={busy || mustReload}
                    onClick={save}
                  >
                    {tr('Enregistrer le brouillon', 'Save draft')}
                  </button>
                </div>
              </div>
            ) : null}

            {!type ? (
              <div className="deposit-issues">
                <p>
                  {tr(
                    'Choisissez un type de demande à l\'étape Demande pour afficher les pièces justificatives à joindre.',
                    'Choose a request type on the Request step to see the documents you need to attach.',
                  )}
                </p>

                <div className="deposit-actions">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                  >
                    {tr('Aller à l\'étape Demande', 'Go to the Request step')}
                  </button>
                </div>
              </div>
            ) : (
              type.documentRules.map(rule => {
                const present =
                  record?.documents.filter(
                    item => item.category === rule.code,
                  ) ?? [];

                return (
                  <div
                    className="deposit-upload"
                    key={rule.code}
                  >
                    <label htmlFor={`file-${rule.code}`}>
                      <strong>{docKindLabel(rule.code) || rule.label}</strong>
                      {' · '}
                      {rule.required ? tr('Obligatoire', 'Required') : tr('Facultatif', 'Optional')}
                    </label>

                    <p>
                      {present.some(
                        item => item.scanState === 'ready',
                      )
                        ? tr('Format de fichier accepté', 'File format accepted')
                        : tr('Aucun fichier accepté disponible', 'No accepted file available')}
                    </p>

                    {rule.employerCanUpload ? (
                      <>
                        <small>
                          {tr('Acceptés :', 'Accepted:')} {rule.accept.join(', ')}
                          {' · '}
                          {tr('Maximum', 'Maximum')} {bytes(rule.maxBytes)} {tr('par fichier', 'per file')}
                          {' · '}
                          {tr('Jusqu\'à', 'Up to')} {rule.maxFiles} {tr('fichiers', 'files')}
                        </small>

                        <input
                          id={`file-${rule.code}`}
                          type="file"
                          accept={rule.accept.join(',')}
                          disabled={
                            disabled ||
                            dirty ||
                            !record?.permissions.upload ||
                            present.length >= rule.maxFiles
                          }
                          onChange={event => {
                            const file =
                              event.target.files?.[0];

                            event.target.value = '';

                            if (file) upload(rule, file);
                          }}
                        />
                      </>
                    ) : (
                      <p>
                        {tr('Fourni par le centre compétent.', 'Provided by the responsible office.')}
                      </p>
                    )}
                  </div>
                );
              })
            )}

            {record && (
              <DocumentsTable
                documents={record.documents}
                busy={busy || mustReload || dirty}
                onDownload={document =>
                  void work(
                    () => downloadDocument(document),
                    false,
                  )
                }
                onRemove={editable ? remove : undefined}
              />
            )}

            {record && (
              <button
                type="button"
                disabled={busy || dirty}
                onClick={reload}
              >
                {tr('Actualiser les vérifications des documents', 'Refresh document checks')}
              </button>
            )}
          </Panel>
        )}

        {step === 3 && (
          <Panel title={tr('Vérification et soumission', 'Review and submit')}>
            {form.remissionReason && (
              <p>
                {tr('Motifs de la remise :', 'Remission grounds:')}{' '}
                {form.remissionReason}
              </p>
            )}

            <dl className="deposit-facts">
              <div>
                <dt>{tr('Employeur', 'Employer')}</dt>
                <dd>{employer.name}</dd>
              </div>

              <div>
                <dt>{tr('Type de demande', 'Request type')}</dt>
                <dd>{type ? typeLabelOf(type.code, type.label) : tr('Non sélectionné', 'Not selected')}</dd>
              </div>

              <div>
                <dt>{tr('Dette déclarée', 'Declared debt')}</dt>
                <dd>
                  {form.debtAmount
                    ? money(
                        form.debtAmount,
                        options.currency,
                      )
                    : tr('Non renseignée', 'Not entered')}
                </dd>
              </div>

              <div>
                <dt>{tr('Contact', 'Contact')}</dt>
                <dd>
                  {[form.contactName, form.contactEmail]
                    .filter(Boolean)
                    .join(' · ') || tr('Non renseigné', 'Not entered')}
                </dd>
              </div>

              <div>
                <dt>{tr('Adresse du siège', 'Registered address')}</dt>
                <dd>{form.address || tr('Non renseignée', 'Not entered')}</dd>
              </div>

              {type?.requiresMonths && (
                <div>
                  <dt>{tr('Mois demandés', 'Requested months')}</dt>
                  <dd>{form.months || tr('Non renseigné', 'Not entered')}</dd>
                </div>
              )}

              {type?.requiresAdvance && (
                <div>
                  <dt>{tr('Montant d\'acompte', 'Amount to deposit')}</dt>
                  <dd>
                    {money(
                      form.advanceAmount || null,
                      options.currency,
                    )}
                  </dd>
                </div>
              )}

            </dl>

            <p>
              {record
                ? `${record.documents.length} ${tr('document(s) joint(s)', 'attached documents')}`
                : tr('Brouillon pas encore enregistré.', 'Draft not yet saved.')}
            </p>

            {record?.documents.length ? (
              <ul>
                {record.documents.map(document => (
                  <li key={document.id}>
                    {document.category ? docKindLabel(document.category) : document.categoryLabel}: {document.fileName}
                    {' '}({document.scanState === 'ready' ? tr('Vérifié', 'Ready') : document.scanState})
                  </li>
                ))}
              </ul>
            ) : null}

            {(!record || dirty) && (
              <div className="deposit-issues">
                <p>
                  {record
                    ? tr(
                        'Enregistrez vos modifications avant de vérifier ou soumettre cette demande.',
                        'Save your changes before checking or submitting this request.',
                      )
                    : tr(
                        'Enregistrez le brouillon avant de le vérifier ou de le soumettre.',
                        'Save the draft before checking or submitting it.',
                      )}
                </p>

                <div className="deposit-actions">
                  <button
                    type="button"
                    className="deposit-primary"
                    disabled={busy || mustReload}
                    onClick={save}
                  >
                    {tr('Enregistrer le brouillon', 'Save draft')}
                  </button>
                </div>
              </div>
            )}

            {blockers.length > 0 && (
              <div className="deposit-issues">
                <p>{tr('Éléments restants à compléter avant soumission :', 'Still to complete before submitting:')}</p>
                <ul>
                  {blockers.map((issue, index) => (
                    <li key={index}>{issue.message}</li>
                  ))}
                </ul>
              </div>
            )}

            <label className="deposit-check">
              <input
                type="checkbox"
                checked={acknowledged}
                disabled={disabled || !record || dirty}
                onChange={event =>
                  setAcknowledged(event.target.checked)
                }
              />

              {tr(
                'J\'ai vérifié l\'exactitude des informations et des pièces justificatives.',
                'I have reviewed the information and supporting documents.',
              )}
            </label>

            <div className="deposit-actions">
              <button
                type="button"
                disabled={disabled || !record || dirty}
                onClick={() =>
                  void work(async () => {
                    if (await serverCheck()) {
                      setMessage(
                        tr(
                          'La demande enregistrée satisfait aux contrôles de soumission actuels.',
                          'The saved request passed the current submission checks.',
                        ),
                      );
                    }
                  }, false)
                }
              >
                {tr('Vérifier la complétude', 'Check completeness')}
              </button>

              <button
                type="button"
                className="deposit-primary"
                disabled={
                  disabled ||
                  dirty ||
                  !record?.permissions.submit ||
                  !acknowledged
                }
                onClick={submit}
              >
                {tr('Soumettre la demande', 'Submit request')}
              </button>
            </div>

          </Panel>
        )}

        <footer className="deposit-footer">
          <div className="deposit-actions">
            <button
              type="button"
              disabled={busy || step === 0}
              onClick={() =>
                setStep(value => value - 1)
              }
            >
              {tr('Précédent', 'Back')}
            </button>

            {step < steps.length - 1 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void next()}
              >
                {tr('Continuer', 'Continue')}
              </button>
            )}
          </div>

          {record?.permissions.discard && (
            <div className="deposit-actions">
              <button
                type="button"
                className="deposit-danger"
                disabled={busy || mustReload}
                onClick={discard}
              >
                {tr('Supprimer le brouillon', 'Delete draft')}
              </button>
            </div>
          )}
        </footer>
      </form>
    </>
  );
}