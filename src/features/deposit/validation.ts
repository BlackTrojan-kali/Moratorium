import type {
  Deposit,
  DocumentRule,
  DraftInput,
  Issue,
  Options,
} from './types';

function trMsg(fr: string, en: string): string {
  return typeof document !== 'undefined' && document.documentElement.lang === 'en' ? en : fr;
}

export interface FormValues {
  contactName: string;
  contactEmail: string;
  address: string;
  debtAmount: string;
  remissionReason: string;
  typeCode: string;
  reason: string;
  months: string;
  advanceAmount: string;
}

export function formValues(
  input?: DraftInput,
): FormValues {
  return {
    contactName: input?.contactName ?? '',
    contactEmail: input?.contactEmail ?? '',
    address: input?.address ?? '',
    debtAmount: input?.debtAmount ?? '',
    remissionReason: input?.remissionReason ?? '',
    typeCode: input?.typeCode ?? '',
    reason: input?.reason ?? '',
    months:
      input?.months == null
        ? ''
        : String(input.months),
    advanceAmount: input?.advanceAmount ?? '',
  };
}

export function checkInput(
  form: FormValues,
  options: Options,
  complete: boolean,
) {
  const issues: Issue[] = [];

  const type = options.requestTypes.find(
    item => item.code === form.typeCode,
  );

  if (!type) {
    issues.push({
      field: 'typeCode',
      message: trMsg('Sélectionnez un type de demande.', 'Select a request type.'),
    });
  }

  const months =
    form.months.trim() === ''
      ? null
      : Number(form.months);

  if (
    type?.requiresMonths &&
    (
      (complete && months === null) ||
      (
        months !== null &&
        (
          !Number.isSafeInteger(months) ||
          (
            type.minMonths !== null &&
            months < type.minMonths
          ) ||
          (
            type.maxMonths !== null &&
            months > type.maxMonths
          )
        )
      )
    )
  ) {
    issues.push({
      field: 'months',
      message: trMsg(
        'Saisissez une durée comprise dans les limites affichées.',
        'Enter a duration within the displayed limits.',
      ),
    });
  }

  const amount = form.advanceAmount.trim();

  const pattern =
    options.moneyDecimals === 0
      ? /^\d+$/
      : new RegExp(
          `^\\d+(\\.\\d{1,${options.moneyDecimals}})?$`,
        );

  if (
    type?.requiresAdvance &&
    (
      (complete && !amount) ||
      (amount && !pattern.test(amount))
    )
  ) {
    issues.push({
      field: 'advanceAmount',
      message: trMsg(
        'Saisissez un montant d\'acompte valide respectant la précision affichée.',
        'Enter a valid advance amount using the displayed currency precision.',
      ),
    });
  }

  if (complete) {
    const fieldLabels: Record<'contactName' | 'contactEmail' | 'address' | 'debtAmount', [string, string]> = {
      contactName: ['le nom du contact', 'contact name'],
      contactEmail: ['l\'adresse e-mail du contact', 'contact email'],
      address: ['l\'adresse du siège', 'registered address'],
      debtAmount: ['le montant total de la dette', 'declared total debt'],
    };
    for (const field of ['contactName', 'contactEmail', 'address', 'debtAmount'] as const) {
      if (!form[field].trim()) {
        const [frLabel, enLabel] = fieldLabels[field];
        issues.push({
          field,
          message: trMsg(`Veuillez renseigner ${frLabel}.`, `Please complete ${enLabel}.`),
        });
      }
    }
    if (form.typeCode === 'moratorium_remission' && !form.remissionReason.trim()) {
      issues.push({
        field: 'remissionReason',
        message: trMsg('Veuillez motiver la demande de remise gracieuse.', 'Explain the requested remission.'),
      });
    }
  }
  const input: DraftInput = {
    contactName: form.contactName.trim(),
    contactEmail: form.contactEmail.trim(),
    address: form.address.trim(),
    debtAmount: form.debtAmount.trim(),
    remissionReason: form.remissionReason.trim(),
    typeCode: form.typeCode,
    reason: form.reason.trim(),
    months: type?.requiresMonths ? months : null,
    advanceAmount:
      type?.requiresAdvance && amount
        ? amount
        : null,
  };

  return { issues, input };
}

export function checkDocuments(
  record: Deposit,
  options: Options,
): Issue[] {
  const type = options.requestTypes.find(
    item => item.code === record.fields.typeCode,
  );

  if (!type) {
    return [{
      field: 'typeCode',
      message: trMsg(
        'Le type de demande enregistré est indisponible.',
        'The saved request type is unavailable.',
      ),
    }];
  }

  return type.documentRules
    .filter(rule =>
      rule.required &&
      !record.documents.some(document =>
        document.category === rule.code &&
        document.scanState === 'ready',
      ),
    )
    .map(rule => ({
      field: 'documents',
      message: trMsg(
        `Document obligatoire manquant ou non prêt : ${rule.label}.`,
        `Required document not ready: ${rule.label}.`,
      ),
    }));
}

export function checkFile(
  file: File,
  rule: DocumentRule,
  existingCount: number,
): string | null {
  if (!rule.employerCanUpload) {
    return trMsg(
      'Ce document doit être fourni par le centre compétent.',
      'This document must be supplied by the responsible office.',
    );
  }

  if (existingCount >= rule.maxFiles) {
    return trMsg(
      'Le nombre maximal de fichiers pour cette catégorie a été atteint.',
      'The maximum number of files for this category has been reached.',
    );
  }

  if (file.size === 0) {
    return trMsg('Le fichier sélectionné est vide.', 'The selected file is empty.');
  }

  if (file.size > rule.maxBytes) {
    return trMsg(
      'Le fichier sélectionné dépasse la taille maximale autorisée.',
      'The selected file exceeds the displayed size limit.',
    );
  }

  const name = file.name.toLowerCase();
  const mime = file.type.toLowerCase();

  const accepted = rule.accept.some(raw => {
    const token = raw.toLowerCase();

    if (token.startsWith('.')) {
      return name.endsWith(token);
    }

    if (token.endsWith('/*')) {
      return mime.startsWith(token.slice(0, -1));
    }

    return mime === token;
  });

  return accepted
    ? null
    : trMsg(
        'Ce format de fichier n\'est pas accepté pour cette catégorie.',
        'This file format is not accepted for this category.',
      );
}