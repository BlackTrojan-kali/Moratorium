/**
 * Seeder complet et idempotent pour la base Moratorium (CNPS).
 *
 * Utilisation depuis `backend/` :
 *   npm run seed            # Insère les données de démonstration si absentes
 *   npm run seed:reset      # Vide les tables métier et réinjecte toutes les données
 *
 * Mot de passe par défaut des comptes générés : Morapay2026! (modifiable via SEED_PASSWORD)
 */
import { randomUUID } from 'node:crypto';
import { openDatabase } from './database.mjs';
import { migrate } from './migrations.mjs';
import { hashPassword, digest, transaction } from './auth.mjs';
import { canonicalJSON } from './actor-utils.mjs';

const RESET = process.argv.includes('--reset');
const PASSWORD = process.env.SEED_PASSWORD || '';
const YEAR = new Date().getUTCFullYear();

// PDF minimal valide (%PDF-1.4) pour les pièces jointes téléchargeables
function samplePdf(title) {
  const safeTitle = String(title).replace(/[()\\]/g, '');
  const content = `BT /F1 12 Tf 50 740 Td (${safeTitle}) Tj ET`;
  const pdf = [
    '%PDF-1.4',
    '1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj',
    '2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj',
    '3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>endobj',
    `4 0 obj<< /Length ${content.length} >>stream\n${content}\nendstream\nendobj`,
    '5 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>endobj',
    'xref',
    '0 6',
    '0000000000 65535 f ',
    '0000000009 00000 n ',
    '0000000058 00000 n ',
    '0000000115 00000 n ',
    '0000000245 00000 n ',
    '0000000360 00000 n ',
    'trailer<< /Size 6 /Root 1 0 R >>',
    'startxref',
    '430',
    '%%EOF\n',
  ].join('\n');
  return Buffer.from(pdf, 'utf8');
}

function isoDateOffset(daysOffset) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

function timestampOffset(daysOffset) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysOffset);
  return d.toISOString();
}

function refCode(num) {
  return `MOR-${YEAR}-${String(num).padStart(6, '0')}`;
}

const CENTRES = [
  { code: 'CPS-YDE-01', name: 'CPS Yaoundé-Indépendance', region: 'CE', address: "Avenue de l'Indépendance, BP 441 Yaoundé" },
  { code: 'CPS-DLA-01', name: 'CPS Douala-Bonanjo', region: 'LT', address: 'Boulevard de la Liberté, BP 1152 Douala' },
  { code: 'CPS-DLA-02', name: 'CPS Douala-Akwa', region: 'LT', address: 'Rue Joss, Quartier Akwa, Douala' },
  { code: 'CPS-BFM-01', name: 'CPS Bafoussam', region: 'OU', address: 'Quartier Administratif, BP 214 Bafoussam' },
  { code: 'CPS-GAR-01', name: 'CPS Garoua', region: 'NO', address: 'Avenue des Banques, BP 89 Garoua' },
];

const EMPLOYERS = [
  { key: 'socatral', cnpsNumber: '310-0148290-A', name: 'SOCATRAL SARL', centreCode: 'CPS-DLA-01', address: 'Zone Industrielle de Bassa, BP 3412 Douala' },
  { key: 'agro', cnpsNumber: '310-0274512-B', name: 'CAMEROUN AGRO-INDUSTRIE SA', centreCode: 'CPS-YDE-01', address: 'Quartier Bastos, BP 1845 Yaoundé' },
  { key: 'batisud', cnpsNumber: '310-0391845-C', name: 'BATI-SUD CONSTRUCTION SARL', centreCode: 'CPS-BFM-01', address: 'Route de Dschang, BP 612 Bafoussam' },
  { key: 'logport', cnpsNumber: '310-0482910-D', name: 'LOGISTIQUE PORTUAIRE DU LITTORAL SA', centreCode: 'CPS-DLA-02', address: 'Boulevard Maritime, Akwa, Douala' },
  { key: 'hotel', cnpsNumber: '310-0519302-E', name: 'HOTEL DES HAUTS PLATEAUX SARL', centreCode: 'CPS-GAR-01', address: 'Quartier Plateau, BP 301 Garoua' },
];

const USERS = [
  { key: 'admin', email: 'admin@cnps.cm', displayName: 'M. Paul-Éric Mballa (Admin)', role: 'administrator', centreCode: 'CPS-YDE-01', phone: '+237 699 10 00 01', active: true },
  { key: 'agent', email: 'agent@cnps.cm', displayName: 'Mme Clarisse Ngo Bikoi (AGENT DT)', role: 'agent_dt', centreCode: 'CPS-YDE-01', phone: '+237 699 10 00 02', active: true },
  { key: 'ce_cea', email: 'ce_cea@cnps.cm', displayName: 'M. Alain-Serge Fotso (CE / CEA)', role: 'ce_cea', centreCode: 'CPS-YDE-01', phone: '+237 699 10 00 03', active: true },
  { key: 's_dct', email: 's_dct@cnps.cm', displayName: 'Mme Mireille Ndongo (S-DCT)', role: 's_dct', centreCode: 'CPS-YDE-01', phone: '+237 699 10 00 04', active: true },
  { key: 'dt', email: 'dt@cnps.cm', displayName: 'M. Henri-Claude Essomba (DT)', role: 'dt', centreCode: 'CPS-YDE-01', phone: '+237 699 10 00 05', active: true },
  { key: 'dg', email: 'dg@cnps.cm', displayName: 'M. Olivier-Noël Mekoulou (DG)', role: 'dg', centreCode: 'CPS-YDE-01', phone: '+237 699 10 00 06', active: true },
  { key: 'cps', email: 'cps@cnps.cm', displayName: 'Mme Béatrice Kamga (CPS)', role: 'cps', centreCode: 'CPS-DLA-01', phone: '+237 699 10 00 07', active: true },
  { key: 'emp_socatral', email: 'employeur@cnps.cm', displayName: 'M. Jean-Baptiste Tchoumi', role: 'employer', employerKey: 'socatral', phone: '+237 677 21 34 01', active: true },
  { key: 'emp_agro', email: 'agro@cnps.cm', displayName: 'Mme Sandrine Etoa', role: 'employer', employerKey: 'agro', phone: '+237 677 21 34 02', active: true },
  { key: 'emp_batisud', email: 'batisud@cnps.cm', displayName: 'M. Rodrigue Kemajou', role: 'employer', employerKey: 'batisud', phone: '+237 677 21 34 03', active: true },
  { key: 'emp_logport', email: 'logport@cnps.cm', displayName: 'M. Thierry Nkoumou', role: 'employer', employerKey: 'logport', phone: '+237 677 21 34 04', active: true },
  { key: 'emp_pending', email: 'pending@cnps.cm', displayName: 'M. Samuel Biloa', role: 'employer', employerKey: 'hotel', phone: '+237 677 21 34 05', active: false },
];

async function seed() {
  const db = openDatabase();
  try {
    await migrate(db);

    if (RESET) {
      console.log('Réinitialisation des tables métier (--reset)...');
      await transaction(db, async (client) => {
        await client.query(`
          TRUNCATE TABLE
            payment_archives,
            recovery_notes,
            payment_defaults,
            observed_payments,
            payment_instalments,
            payment_plans,
            request_submission_receipts,
            request_idempotency,
            notifications,
            request_approvals,
            request_events,
            request_documents,
            audit_events,
            moratorium_requests,
            password_resets,
            sessions,
            auth_limits,
            users,
            employers,
            reference_centres
          RESTART IDENTITY CASCADE
        `);
        await client.query("SELECT setval('request_reference_seq', 1, false)");
        await client.query("SELECT setval('dg_decision_seq', 1, false)");
      });
    } else {
      const existingSeed = await db.query(
        'SELECT 1 FROM moratorium_requests WHERE reference = $1',
        [refCode(1)],
      );
      if (existingSeed.rowCount > 0) {
        console.log(`Les données de démonstration (${refCode(1)}..) existent déjà. Utilisez "npm run seed:reset" pour réinitialiser.`);
        return;
      }
    }

    // Pré-calcul d'un hash unique par utilisateur (scrypt conforme à auth.mjs)
    const passwordHashes = new Map();
    for (const u of USERS) {
      passwordHashes.set(u.key, await hashPassword(PASSWORD));
    }

    await transaction(db, async (client) => {
      // 1. Configuration globale du service
      await client.query(
        `UPDATE service_config
            SET grace_days = 15,
                support_contact = 'support-moratoire@cnps.cm',
                version = version + 1,
                updated_at = NOW()
          WHERE id = 1`,
      );

      // 2. Centres de référence (CPS)
      const centreIds = new Map();
      for (const c of CENTRES) {
        const existing = await client.query('SELECT id FROM reference_centres WHERE code = $1', [c.code]);
        if (existing.rowCount) {
          centreIds.set(c.code, existing.rows[0].id);
        } else {
          const id = randomUUID();
          await client.query(
            `INSERT INTO reference_centres (id, code, name, active, region_code, address)
             VALUES ($1, $2, $3, true, $4, $5)`,
            [id, c.code, c.name, c.region, c.address],
          );
          centreIds.set(c.code, id);
        }
      }

      // 3. Employeurs
      const employerIds = new Map();
      const employerByKey = new Map();
      for (const emp of EMPLOYERS) {
        const existing = await client.query('SELECT id FROM employers WHERE cnps_number = $1', [emp.cnpsNumber]);
        let id;
        if (existing.rowCount) {
          id = existing.rows[0].id;
        } else {
          id = randomUUID();
          await client.query(
            `INSERT INTO employers (id, cnps_number, name, centre_id)
             VALUES ($1, $2, $3, $4)`,
            [id, emp.cnpsNumber, emp.name, centreIds.get(emp.centreCode)],
          );
        }
        employerIds.set(emp.key, id);
        employerByKey.set(emp.key, { ...emp, id });
      }

      // 4. Utilisateurs (8 rôles + comptes employeurs + 1 compte en attente d'activation)
      const userIds = new Map();
      const userByKey = new Map();
      for (const u of USERS) {
        const existing = await client.query('SELECT id FROM users WHERE lower(email) = lower($1)', [u.email]);
        let id;
        if (existing.rowCount) {
          id = existing.rows[0].id;
        } else {
          id = randomUUID();
          await client.query(
            `INSERT INTO users (id, email, display_name, password_hash, role, employer_id, active, phone, centre_id, preferences)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [
              id,
              u.email,
              u.displayName,
              passwordHashes.get(u.key),
              u.role,
              u.employerKey ? employerIds.get(u.employerKey) : null,
              u.active,
              u.phone,
              u.centreCode ? centreIds.get(u.centreCode) : null,
              JSON.stringify({ language: 'fr', theme: 'system', dateFormat: 'dd/MM/yyyy' }),
            ],
          );
        }
        userIds.set(u.key, id);
        userByKey.set(u.key, { ...u, id });
      }

      const addAudit = (actorKey, action, requestId = null, daysAgo = 0) =>
        client.query(
          `INSERT INTO audit_events (id, actor_id, request_id, action, created_at)
           VALUES ($1, $2, $3, $4, $5)`,
          [randomUUID(), userIds.get(actorKey), requestId, action, timestampOffset(-daysAgo)],
        );

      const addNotification = (recipientKey, requestId, message, daysAgo = 0, read = false) =>
        client.query(
          `INSERT INTO notifications (id, user_id, request_id, message, created_at, read_at)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            randomUUID(),
            userIds.get(recipientKey),
            requestId,
            message,
            timestampOffset(-daysAgo),
            read ? timestampOffset(-Math.max(0, daysAgo - 1)) : null,
          ],
        );

      // Audit initial
      await addAudit('admin', 'config.updated: grace_days=15; Note de service CNPS/DG/2026-01', null, 45);

      /**
       * Helper pour insérer une demande complète avec pièces, historique, chaîne d'approbation et reçu.
       */
      async function insertRequest(spec) {
        const id = randomUUID();
        const reference = refCode(spec.seq);
        const emp = employerByKey.get(spec.employerKey);
        const creator = userByKey.get(spec.creatorKey);
        const createdAt = timestampOffset(-spec.createdDaysAgo);
        const submittedAt = spec.submittedDaysAgo != null ? timestampOffset(-spec.submittedDaysAgo) : null;
        const decidedAt = spec.decidedDaysAgo != null ? timestampOffset(-spec.decidedDaysAgo) : null;
        const updatedAt = timestampOffset(-(spec.updatedDaysAgo ?? spec.decidedDaysAgo ?? spec.submittedDaysAgo ?? spec.createdDaysAgo));

        const form = {
          contactName: creator.displayName,
          contactEmail: creator.email,
          address: emp.address,
          reason: spec.reason,
          debtAmount: String(spec.debtAmount),
          months: spec.months,
          remissionRequested: Boolean(spec.remissionRequested),
          remissionReason: spec.remissionReason || '',
          declaration: spec.status !== 'Draft',
          advanceAmount: String(spec.advanceAmount),
        };

        await client.query(
          `INSERT INTO moratorium_requests (
             id, reference, employer_id, created_by, status,
             debt_amount_xaf, proposed_months, reason, version,
             created_at, updated_at, form, submitted_at, decided_at,
             processor_id, route, routing_basis, review_note,
             deposit_amount_xaf, deposit_reference, deposit_confirmed_by, deposit_confirmed_at
           ) VALUES (
             $1, $2, $3, $4, $5,
             $6, $7, $8, $9,
             $10, $11, $12, $13, $14,
             $15, $16, $17, $18,
             $19, $20, $21, $22
           )`,
          [
            id,
            reference,
            emp.id,
            creator.id,
            spec.status,
            String(spec.debtAmount),
            spec.months,
            spec.reason,
            spec.version || 1,
            createdAt,
            updatedAt,
            JSON.stringify(form),
            submittedAt,
            decidedAt,
            spec.processorKey ? userIds.get(spec.processorKey) : null,
            spec.route || null,
            spec.routingBasis || null,
            spec.reviewNote || null,
            spec.depositConfirmed ? String(spec.depositConfirmed.amount) : null,
            spec.depositConfirmed ? spec.depositConfirmed.reference : null,
            spec.depositConfirmed ? userIds.get('cps') : null,
            spec.depositConfirmed ? timestampOffset(-spec.depositConfirmed.daysAgo) : null,
          ],
        );

        // Documents joints
        const insertedDocs = [];
        for (const doc of spec.documents || []) {
          const docId = randomUUID();
          const pdfBytes = samplePdf(`${reference} - ${doc.fileName}`);
          await client.query(
            `INSERT INTO request_documents (id, request_id, kind, file_name, mime_type, content, uploaded_by, uploaded_at)
             VALUES ($1, $2, $3, $4, 'application/pdf', $5, $6, $7)`,
            [
              docId,
              id,
              doc.kind,
              doc.fileName,
              pdfBytes,
              userIds.get(doc.uploadedBy || spec.creatorKey),
              timestampOffset(-(doc.daysAgo ?? spec.createdDaysAgo)),
            ],
          );
          insertedDocs.push({ id: docId, categoryLabel: doc.kind.replaceAll('_', ' '), fileName: doc.fileName });
        }

        // Reçu de soumission pour les dossiers soumis
        if (submittedAt) {
          const receipt = {
            reference,
            submittedAt,
            employerName: emp.name,
            cnpsNumber: emp.cnpsNumber,
            typeLabel: spec.remissionRequested ? 'Moratorium with remission' : 'Moratorium',
            currency: 'XAF',
            fields: { ...form, typeCode: spec.remissionRequested ? 'moratorium_remission' : 'moratorium' },
            documents: insertedDocs.filter((d) => d.categoryLabel !== 'cps opinion'),
          };
          await client.query('UPDATE moratorium_requests SET submission_receipt = $1 WHERE id = $2', [JSON.stringify(receipt), id]);
          await client.query(
            `INSERT INTO request_submission_receipts (request_id, request_version, receipt, created_at)
             VALUES ($1, 2, $2, $3)`,
            [id, JSON.stringify(receipt), submittedAt],
          );
        }

        // Chaîne d'approbation (avec décisions structurées migrations 009 & 010)
        for (const [idx, step] of (spec.approvals || []).entries()) {
          await client.query(
            `INSERT INTO request_approvals (
               request_id, position, user_id, label, approved_at, note,
               legal_reference, assessment, remission, remission_rationale, decided_action,
               decision_number, remission_rate_pct, remission_amount_xaf, reliquat_amount_xaf, reliquat_deadline
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
            [
              id,
              idx + 1,
              userIds.get(step.userKey),
              step.label,
              step.approvedDaysAgo != null ? timestampOffset(-step.approvedDaysAgo) : null,
              step.note || null,
              step.legalReference || '',
              step.assessment || '',
              Boolean(step.remission),
              step.remissionRationale || '',
              step.decidedAction || null,
              step.decisionNumber || '',
              step.remissionRatePct ?? null,
              step.remissionAmountXaf != null ? String(step.remissionAmountXaf) : null,
              step.reliquatAmountXaf != null ? String(step.reliquatAmountXaf) : null,
              step.reliquatDeadlineOffset != null ? isoDateOffset(step.reliquatDeadlineOffset) : null,
            ],
          );
        }

        // Événements workflow + audit
        for (const ev of spec.events || []) {
          await client.query(
            `INSERT INTO request_events (id, request_id, actor_id, action, from_status, to_status, note, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              randomUUID(),
              id,
              userIds.get(ev.actorKey),
              ev.action,
              ev.from,
              ev.to,
              ev.note || '',
              timestampOffset(-ev.daysAgo),
            ],
          );
          await addAudit(ev.actorKey, ev.action, id, ev.daysAgo);
        }

        // Notifications ciblées
        for (const notif of spec.notifications || []) {
          await addNotification(notif.to, id, notif.message.replace('{ref}', reference), notif.daysAgo ?? 1, Boolean(notif.read));
        }

        return { id, reference };
      }

      const stdDocs = (prefix, daysAgo) => [
        { kind: 'request_letter', fileName: `${prefix}_demande_moratoire.pdf`, daysAgo },
        { kind: 'debt_statement', fileName: `${prefix}_releve_dette_cnps.pdf`, daysAgo },
        { kind: 'deposit_proof', fileName: `${prefix}_quittance_acompte.pdf`, daysAgo },
        { kind: 'hardship_evidence', fileName: `${prefix}_justificatif_tresorerie.pdf`, daysAgo },
      ];

      // =========================================================================
      // 1. BROUILLON (Draft) — SOCATRAL SARL
      // =========================================================================
      await insertRequest({
        seq: 1,
        employerKey: 'socatral',
        creatorKey: 'emp_socatral',
        status: 'Draft',
        debtAmount: 6500000,
        months: 6,
        advanceAmount: 2000000,
        reason: 'Tension temporaire de trésorerie suite au retard de règlement de deux marchés publics au 1er trimestre.',
        createdDaysAgo: 2,
        updatedDaysAgo: 1,
        version: 1,
        documents: [
          { kind: 'debt_statement', fileName: 'socatral_releve_dette_t1.pdf', daysAgo: 2 },
          { kind: 'hardship_evidence', fileName: 'socatral_attestation_banque.pdf', daysAgo: 1 },
        ],
        events: [
          { actorKey: 'emp_socatral', action: 'draft_created', from: 'Draft', to: 'Draft', note: 'Création du brouillon de demande', daysAgo: 2 },
        ],
      });

      // =========================================================================
      // 2. ACTION REQUISE (Action required) — SOCATRAL SARL
      // =========================================================================
      await insertRequest({
        seq: 2,
        employerKey: 'socatral',
        creatorKey: 'emp_socatral',
        status: 'Action required',
        debtAmount: 9000000,
        months: 10,
        advanceAmount: 3000000,
        reason: 'Rééchelonnement des arriérés de cotisations sociales de la période 2025 suite à la réorganisation logistique.',
        processorKey: 'agent',
        route: 'Regional',
        routingBasis: 'Durée de 10 mois (tranche 7–11 mois) : compétence Direction Régionale.',
        reviewNote: "Veuillez joindre le relevé de compte CNPS actualisé au dernier trimestre ainsi que la quittance certifiée de l'acompte de 30 %.",
        createdDaysAgo: 10,
        submittedDaysAgo: 9,
        updatedDaysAgo: 2,
        version: 4,
        documents: stdDocs('socatral_02', 9),
        approvals: [
          { userKey: 'ce_cea', label: 'Avis technique CE / CEA' },
          { userKey: 's_dct', label: 'Visa S-DCT' },
          { userKey: 'dt', label: 'Validation DT' },
        ],
        events: [
          { actorKey: 'emp_socatral', action: 'draft_created', from: 'Draft', to: 'Draft', daysAgo: 10 },
          { actorKey: 'emp_socatral', action: 'submit', from: 'Draft', to: 'Under review', note: 'Dossier soumis par employeur', daysAgo: 9 },
          { actorKey: 'admin', action: 'assign', from: 'Under review', to: 'Under review', note: 'Assigné à AGENT (DT) — Route Regional', daysAgo: 7 },
          { actorKey: 'agent', action: 'return', from: 'Under review', to: 'Action required', note: "Pièces complémentaires demandées : relevé CNPS actualisé et quittance certifiée de l'acompte.", daysAgo: 2 },
        ],
        notifications: [
          { to: 'emp_socatral', message: '{ref} : dossier retourné pour complément de pièces (relevé CNPS actualisé et quittance certifiée).', daysAgo: 2 },
        ],
      });

      // =========================================================================
      // 3. EN COURS D'INSTRUCTION — NON ASSIGNÉ (Work queue AGENT DT + CPS dépôts)
      // =========================================================================
      await insertRequest({
        seq: 3,
        employerKey: 'agro',
        creatorKey: 'emp_agro',
        status: 'Under review',
        debtAmount: 15000000,
        months: 12,
        advanceAmount: 5000000,
        reason: 'Baisse saisonnière des exportations de cacao et décalage de trésorerie sur les campagnes agricoles.',
        createdDaysAgo: 6,
        submittedDaysAgo: 5,
        updatedDaysAgo: 5,
        version: 2,
        documents: stdDocs('agro_03', 5),
        events: [
          { actorKey: 'emp_agro', action: 'draft_created', from: 'Draft', to: 'Draft', daysAgo: 6 },
          { actorKey: 'emp_agro', action: 'submit', from: 'Draft', to: 'Under review', note: 'Soumission complète avec preuve acompte 33,3 %', daysAgo: 5 },
        ],
        notifications: [
          { to: 'admin', message: '{ref} : nouvelle demande soumise (12 mois) en attente de routage et affectation.', daysAgo: 5 },
          { to: 'cps', message: '{ref} : preuve d’acompte disponible pour vérification.', daysAgo: 5 },
        ],
      });

      // =========================================================================
      // 4. EN COURS D'INSTRUCTION — ASSIGNÉ À AGENT DT (> 7 jours, priorité haute)
      // =========================================================================
      await insertRequest({
        seq: 4,
        employerKey: 'batisud',
        creatorKey: 'emp_batisud',
        status: 'Under review',
        debtAmount: 18000000,
        months: 12,
        advanceAmount: 6000000,
        reason: 'Retard de décompte sur les chantiers routiers régionaux entraînant un cumul de cotisations sociales.',
        processorKey: 'agent',
        route: 'Technical',
        routingBasis: 'Durée de 12 mois avec enjeu supérieur à 15 M XAF : orientation Direction Technique.',
        createdDaysAgo: 11,
        submittedDaysAgo: 9,
        updatedDaysAgo: 4,
        version: 4,
        documents: [
          ...stdDocs('batisud_04', 9),
          { kind: 'cps_opinion', fileName: 'batisud_04_avis_motive_cps.pdf', uploadedBy: 'cps', daysAgo: 4 },
        ],
        approvals: [
          { userKey: 'ce_cea', label: 'Avis technique CE / CEA' },
          { userKey: 's_dct', label: 'Visa S-DCT' },
          { userKey: 'dt', label: 'Validation DT' },
        ],
        events: [
          { actorKey: 'emp_batisud', action: 'draft_created', from: 'Draft', to: 'Draft', daysAgo: 11 },
          { actorKey: 'emp_batisud', action: 'submit', from: 'Draft', to: 'Under review', daysAgo: 9 },
          { actorKey: 'admin', action: 'assign', from: 'Under review', to: 'Under review', note: 'Assigné à AGENT (DT) — Route Technical', daysAgo: 6 },
          { actorKey: 'cps', action: 'documents', from: 'Under review', to: 'Under review', note: 'cps_opinion: batisud_04_avis_motive_cps.pdf', daysAgo: 4 },
        ],
        notifications: [
          { to: 'agent', message: '{ref} : dossier assigné en instruction (priorité haute, > 7 jours).', daysAgo: 6 },
          { to: 'cps', message: '{ref} : vérification de l’acompte de 6 000 000 XAF attendue.', daysAgo: 5 },
        ],
      });

      // =========================================================================
      // 5. RECOMMANDÉ — EN ATTENTE DE CE / CEA (Étape 1/3)
      // =========================================================================
      await insertRequest({
        seq: 5,
        employerKey: 'socatral',
        creatorKey: 'emp_socatral',
        status: 'Recommended',
        debtAmount: 10000000,
        months: 10,
        advanceAmount: 3500000,
        reason: 'Consolidation des arriérés 2025 suite à la hausse des coûts de fret maritime et dédouanement.',
        processorKey: 'agent',
        route: 'Regional',
        routingBasis: 'Tranche 7–11 mois : circuit Regional (CE/CEA -> S-DCT -> DT).',
        reviewNote: 'Dossier complet et vérifié. Acompte de 35 % confirmé par le CPS Douala-Bonanjo. Avis favorable pour un moratoire de 10 mois.',
        depositConfirmed: { amount: 3500000, reference: 'QUITT-CPS-2026-0105', daysAgo: 4 },
        createdDaysAgo: 14,
        submittedDaysAgo: 12,
        updatedDaysAgo: 2,
        version: 6,
        documents: [
          ...stdDocs('socatral_05', 12),
          { kind: 'cps_opinion', fileName: 'socatral_05_avis_cps.pdf', uploadedBy: 'cps', daysAgo: 4 },
        ],
        approvals: [
          { userKey: 'ce_cea', label: 'Avis technique CE / CEA' },
          { userKey: 's_dct', label: 'Visa S-DCT' },
          { userKey: 'dt', label: 'Validation DT' },
        ],
        events: [
          { actorKey: 'emp_socatral', action: 'submit', from: 'Draft', to: 'Under review', daysAgo: 12 },
          { actorKey: 'admin', action: 'assign', from: 'Under review', to: 'Under review', note: 'Route Regional', daysAgo: 10 },
          { actorKey: 'cps', action: 'confirm-deposit', from: 'Under review', to: 'Under review', note: 'Acompte confirmé 3 500 000 XAF (QUITT-CPS-2026-0105)', daysAgo: 4 },
          { actorKey: 'agent', action: 'recommend', from: 'Under review', to: 'Recommended', note: 'Avis favorable transmis au CE / CEA.', daysAgo: 2 },
        ],
        notifications: [
          { to: 'ce_cea', message: '{ref} : en attente de votre avis technique (étape "Avis technique CE / CEA").', daysAgo: 2 },
        ],
      });

      // =========================================================================
      // 6. RECOMMANDÉ — EN ATTENTE DE S-DCT (Étape 2/3)
      // =========================================================================
      await insertRequest({
        seq: 6,
        employerKey: 'logport',
        creatorKey: 'emp_logport',
        status: 'Recommended',
        debtAmount: 24000000,
        months: 18,
        advanceAmount: 8000000,
        reason: 'Renouvellement urgent des équipements de manutention portuaire et apurement progressif de la dette sociale.',
        processorKey: 'agent',
        route: 'Technical',
        routingBasis: 'Durée de 18 mois (13+ mois) : compétence Direction Technique.',
        reviewNote: 'Situation comptable conforme, capacité de remboursement mensuel démontrée sur 18 échéances.',
        depositConfirmed: { amount: 8000000, reference: 'QUITT-CPS-2026-0112', daysAgo: 6 },
        createdDaysAgo: 18,
        submittedDaysAgo: 16,
        updatedDaysAgo: 2,
        version: 7,
        documents: [
          ...stdDocs('logport_06', 16),
          { kind: 'cps_opinion', fileName: 'logport_06_avis_cps.pdf', uploadedBy: 'cps', daysAgo: 6 },
        ],
        approvals: [
          {
            userKey: 'ce_cea',
            label: 'Avis technique CE / CEA',
            approvedDaysAgo: 2,
            note: 'Analyse financière satisfaisante, taux d’acompte supérieur au seuil réglementaire (33,3 %).',
            legalReference: 'Circulaire CNPS/DG/DT n°014/2024',
            assessment: 'Avis technique favorable sur 18 mois.',
            decidedAction: 'approve',
          },
          { userKey: 's_dct', label: 'Visa S-DCT' },
          { userKey: 'dt', label: 'Validation DT' },
        ],
        events: [
          { actorKey: 'emp_logport', action: 'submit', from: 'Draft', to: 'Under review', daysAgo: 16 },
          { actorKey: 'cps', action: 'confirm-deposit', from: 'Under review', to: 'Under review', note: 'Acompte confirmé 8 000 000 XAF (QUITT-CPS-2026-0112)', daysAgo: 6 },
          { actorKey: 'agent', action: 'recommend', from: 'Under review', to: 'Recommended', note: 'Dossier recommandé pour 18 mois.', daysAgo: 4 },
          { actorKey: 'ce_cea', action: 'approve', from: 'Recommended', to: 'Recommended', note: 'Avis technique favorable CE / CEA.', daysAgo: 2 },
        ],
        notifications: [
          { to: 's_dct', message: '{ref} : en attente de votre visa (étape "Visa S-DCT").', daysAgo: 2 },
        ],
      });

      // =========================================================================
      // 7. RECOMMANDÉ — EN ATTENTE DE DT (Étape 3/3)
      // =========================================================================
      await insertRequest({
        seq: 7,
        employerKey: 'agro',
        creatorKey: 'emp_agro',
        status: 'Recommended',
        debtAmount: 30000000,
        months: 18,
        advanceAmount: 10000000,
        reason: 'Restructuration des dettes sociales suite aux investissements de modernisation de l’usine de transformation.',
        processorKey: 'agent',
        route: 'Technical',
        routingBasis: 'Durée de 18 mois : décision finale Direction Technique.',
        reviewNote: 'Dossier complet, acompte de 10 000 000 XAF encaissé et vérifié, avis CPS favorable.',
        depositConfirmed: { amount: 10000000, reference: 'QUITT-CPS-2026-0118', daysAgo: 8 },
        createdDaysAgo: 22,
        submittedDaysAgo: 20,
        updatedDaysAgo: 1,
        version: 8,
        documents: [
          ...stdDocs('agro_07', 20),
          { kind: 'cps_opinion', fileName: 'agro_07_avis_cps.pdf', uploadedBy: 'cps', daysAgo: 8 },
        ],
        approvals: [
          {
            userKey: 'ce_cea',
            label: 'Avis technique CE / CEA',
            approvedDaysAgo: 4,
            note: 'Plan de trésorerie cohérent avec les échéances proposées.',
            legalReference: 'Circulaire CNPS/DG/DT n°014/2024',
            assessment: 'Favorable',
            decidedAction: 'approve',
          },
          {
            userKey: 's_dct',
            label: 'Visa S-DCT',
            approvedDaysAgo: 1,
            note: 'Visa favorable S-DCT. Projet de lettre d’accord prêt pour validation DT.',
            legalReference: 'Délégation DT/S-DCT 2026-04',
            assessment: 'Endossé sans réserve.',
            decidedAction: 'approve',
          },
          { userKey: 'dt', label: 'Validation DT' },
        ],
        events: [
          { actorKey: 'emp_agro', action: 'submit', from: 'Draft', to: 'Under review', daysAgo: 20 },
          { actorKey: 'cps', action: 'confirm-deposit', from: 'Under review', to: 'Under review', note: 'Acompte confirmé 10 000 000 XAF (QUITT-CPS-2026-0118)', daysAgo: 8 },
          { actorKey: 'agent', action: 'recommend', from: 'Under review', to: 'Recommended', note: 'Recommandation favorable', daysAgo: 6 },
          { actorKey: 'ce_cea', action: 'approve', from: 'Recommended', to: 'Recommended', note: 'Avis technique favorable', daysAgo: 4 },
          { actorKey: 's_dct', action: 'approve', from: 'Recommended', to: 'Recommended', note: 'Visa S-DCT accordé', daysAgo: 1 },
        ],
        notifications: [
          { to: 'dt', message: '{ref} : en attente de votre validation finale (étape "Validation DT").', daysAgo: 1 },
        ],
      });

      // =========================================================================
      // 8. RECOMMANDÉ AVEC REMISE GRACIEUSE — EN ATTENTE DE DG (Étape 4/4)
      // =========================================================================
      await insertRequest({
        seq: 8,
        employerKey: 'logport',
        creatorKey: 'emp_logport',
        status: 'Recommended',
        debtAmount: 45000000,
        months: 24,
        advanceAmount: 15000000,
        remissionRequested: true,
        remissionReason: 'Sollicitation d’une remise gracieuse partielle des majorations de retard accumulées durant la perturbation logistique portuaire.',
        reason: 'Apurement sur 24 mois du principal de la dette sociale avec demande de remise gracieuse sur majorations de retard.',
        processorKey: 'agent',
        route: 'General',
        routingBasis: 'Demande incluant une remise gracieuse : compétence exclusive Direction Générale (DG).',
        reviewNote: 'Principal intégralement reconnu, acompte de 15 M XAF vérifié. Remise gracieuse soumise à l’appréciation du DG.',
        depositConfirmed: { amount: 15000000, reference: 'QUITT-CPS-2026-0124', daysAgo: 9 },
        createdDaysAgo: 26,
        submittedDaysAgo: 24,
        updatedDaysAgo: 1,
        version: 9,
        documents: [
          ...stdDocs('logport_08', 24),
          { kind: 'cps_opinion', fileName: 'logport_08_avis_cps.pdf', uploadedBy: 'cps', daysAgo: 9 },
        ],
        approvals: [
          {
            userKey: 'ce_cea',
            label: 'Avis technique CE / CEA',
            approvedDaysAgo: 6,
            note: 'Dossier solide, bonne moralité fiscale et sociale antérieure.',
            legalReference: 'Décret n°2016/072 — Art. 38',
            assessment: 'Avis favorable sur le moratoire 24 mois.',
            decidedAction: 'approve',
          },
          {
            userKey: 's_dct',
            label: 'Visa S-DCT',
            approvedDaysAgo: 4,
            note: 'Visa S-DCT favorable pour transmission au DT et au DG.',
            legalReference: 'Note S-DCT/2026/088',
            assessment: 'Conforme aux critères d’éligibilité.',
            decidedAction: 'approve',
          },
          {
            userKey: 'dt',
            label: 'Endossement DT',
            approvedDaysAgo: 1,
            note: 'Projet de décision de remise gracieuse endossé et soumis à la signature du DG.',
            legalReference: 'Note DT/DG/2026/142',
            assessment: 'Recommandation d’accord avec remise partielle de 50 % des majorations.',
            decidedAction: 'approve',
          },
          { userKey: 'dg', label: 'Décision finale DG (Remise gracieuse)' },
        ],
        events: [
          { actorKey: 'emp_logport', action: 'submit', from: 'Draft', to: 'Under review', daysAgo: 24 },
          { actorKey: 'cps', action: 'confirm-deposit', from: 'Under review', to: 'Under review', note: 'Acompte confirmé 15 000 000 XAF (QUITT-CPS-2026-0124)', daysAgo: 9 },
          { actorKey: 'agent', action: 'recommend', from: 'Under review', to: 'Recommended', note: 'Recommandation transmise', daysAgo: 7 },
          { actorKey: 'ce_cea', action: 'approve', from: 'Recommended', to: 'Recommended', note: 'Avis technique CE/CEA favorable', daysAgo: 6 },
          { actorKey: 's_dct', action: 'approve', from: 'Recommended', to: 'Recommended', note: 'Visa S-DCT accordé', daysAgo: 4 },
          { actorKey: 'dt', action: 'approve', from: 'Recommended', to: 'Recommended', note: 'Endossement DT transmis au DG', daysAgo: 1 },
        ],
        notifications: [
          { to: 'dg', message: '{ref} : dossier avec demande de remise gracieuse en attente de votre décision finale.', daysAgo: 1 },
        ],
      });

      // =========================================================================
      // 9. APPROUVÉ — SANS ÉCHÉANCIER (Éligible création plan par CPS)
      // =========================================================================
      await insertRequest({
        seq: 9,
        employerKey: 'batisud',
        creatorKey: 'emp_batisud',
        status: 'Approved',
        debtAmount: 12000000,
        months: 6,
        advanceAmount: 4000000,
        reason: 'Étalement sur 6 mois des cotisations du second semestre.',
        processorKey: 'agent',
        route: 'Centre',
        routingBasis: 'Durée de 6 mois (tranche 1–6 mois) : circuit Centre.',
        reviewNote: 'Dossier complet, acompte de 33,3 % confirmé.',
        depositConfirmed: { amount: 4000000, reference: 'QUITT-CPS-2026-0130', daysAgo: 10 },
        createdDaysAgo: 20,
        submittedDaysAgo: 18,
        decidedDaysAgo: 3,
        updatedDaysAgo: 3,
        version: 8,
        documents: [
          ...stdDocs('batisud_09', 18),
          { kind: 'cps_opinion', fileName: 'batisud_09_avis_cps.pdf', uploadedBy: 'cps', daysAgo: 10 },
        ],
        approvals: [
          {
            userKey: 'ce_cea',
            label: 'Avis technique CE / CEA',
            approvedDaysAgo: 5,
            note: 'Avis favorable pour 6 mois.',
            legalReference: 'Circulaire CNPS/2024-14',
            assessment: 'Conforme',
            decidedAction: 'approve',
          },
          {
            userKey: 'dt',
            label: 'Décision finale DT',
            approvedDaysAgo: 3,
            note: 'Accord de moratoire sur 6 mois après vérification de l’acompte de 4 000 000 XAF.',
            legalReference: 'Décision DT/2026/091',
            assessment: 'Approuvé',
            decidedAction: 'approve',
          },
        ],
        events: [
          { actorKey: 'emp_batisud', action: 'submit', from: 'Draft', to: 'Under review', daysAgo: 18 },
          { actorKey: 'cps', action: 'confirm-deposit', from: 'Under review', to: 'Under review', note: 'Acompte confirmé 4 000 000 XAF (QUITT-CPS-2026-0130)', daysAgo: 10 },
          { actorKey: 'agent', action: 'recommend', from: 'Under review', to: 'Recommended', daysAgo: 7 },
          { actorKey: 'ce_cea', action: 'approve', from: 'Recommended', to: 'Recommended', daysAgo: 5 },
          { actorKey: 'dt', action: 'approve', from: 'Recommended', to: 'Approved', note: 'Moratoire approuvé — Décision DT/2026/091', daysAgo: 3 },
        ],
        notifications: [
          { to: 'cps', message: '{ref} : demande approuvée, prête pour la proposition de l’échéancier de paiement.', daysAgo: 3 },
          { to: 'emp_batisud', message: '{ref} : votre demande de moratoire a été approuvée.', daysAgo: 3 },
        ],
      });

      // =========================================================================
      // 10. APPROUVÉ — PLAN EN BROUILLON (En attente d'activation par DT)
      // =========================================================================
      const req10 = await insertRequest({
        seq: 10,
        employerKey: 'agro',
        creatorKey: 'emp_agro',
        status: 'Approved',
        debtAmount: 14000000,
        months: 6,
        advanceAmount: 5000000,
        reason: 'Étalement sur 6 mois du solde de cotisations sociales de l’exercice clos.',
        processorKey: 'agent',
        route: 'Centre',
        routingBasis: 'Tranche 1–6 mois : circuit Centre.',
        reviewNote: 'Acompte vérifié à 35,7 %, avis CPS favorable.',
        depositConfirmed: { amount: 5000000, reference: 'QUITT-CPS-2026-0135', daysAgo: 14 },
        createdDaysAgo: 25,
        submittedDaysAgo: 23,
        decidedDaysAgo: 5,
        updatedDaysAgo: 2,
        version: 9,
        documents: [
          ...stdDocs('agro_10', 23),
          { kind: 'cps_opinion', fileName: 'agro_10_avis_cps.pdf', uploadedBy: 'cps', daysAgo: 14 },
        ],
        approvals: [
          {
            userKey: 'ce_cea',
            label: 'Avis technique CE / CEA',
            approvedDaysAgo: 8,
            note: 'Avis favorable.',
            legalReference: 'Circulaire CNPS/2024-14',
            assessment: 'Conforme',
            decidedAction: 'approve',
          },
          {
            userKey: 'dt',
            label: 'Décision finale DT',
            approvedDaysAgo: 5,
            note: 'Moratoire approuvé sur 6 mois (solde 9 000 000 XAF).',
            legalReference: 'Décision DT/2026/084',
            assessment: 'Approuvé',
            decidedAction: 'approve',
          },
        ],
        events: [
          { actorKey: 'emp_agro', action: 'submit', from: 'Draft', to: 'Under review', daysAgo: 23 },
          { actorKey: 'dt', action: 'approve', from: 'Recommended', to: 'Approved', note: 'Décision DT/2026/084', daysAgo: 5 },
          { actorKey: 'cps', action: 'schedule_proposed', from: 'Approved', to: 'Approved', note: 'Échéancier proposé : 6 mensualités de 1 500 000 XAF', daysAgo: 2 },
        ],
        notifications: [
          { to: 'dt', message: '{ref} : échéancier proposé par le CPS en attente de votre validation/activation.', daysAgo: 2 },
        ],
      });

      await client.query(
        `INSERT INTO payment_plans (id, version, state, principal_xaf, terms_reference, created_by, created_at)
         VALUES ($1, 1, 'Draft', '9000000', 'ECH-CPS-YDE-2026-010', $2, $3)`,
        [req10.id, userIds.get('cps'), timestampOffset(-2)],
      );
      for (let m = 1; m <= 6; m++) {
        await client.query(
          `INSERT INTO payment_instalments (id, plan_id, position, due_date, amount_xaf)
           VALUES ($1, $2, $3, $4, '1500000')`,
          [randomUUID(), req10.id, m, isoDateOffset(m * 30)],
        );
      }

      // =========================================================================
      // 11. ACTIF (Active) — SOCATRAL SARL (2 échéances payées, 4 à venir)
      // =========================================================================
      const req11 = await insertRequest({
        seq: 11,
        employerKey: 'socatral',
        creatorKey: 'emp_socatral',
        status: 'Active',
        debtAmount: 20000000,
        months: 6,
        advanceAmount: 8000000,
        reason: 'Moratoire semestriel pour l’apurement progressif des arriérés 2025.',
        processorKey: 'agent',
        route: 'Centre',
        routingBasis: 'Tranche 1–6 mois : circuit Centre.',
        reviewNote: 'Acompte de 40 % versé, excellente régularité déclarative.',
        depositConfirmed: { amount: 8000000, reference: 'QUITT-CPS-2026-0080', daysAgo: 72 },
        createdDaysAgo: 80,
        submittedDaysAgo: 78,
        decidedDaysAgo: 68,
        updatedDaysAgo: 10,
        version: 12,
        documents: [
          ...stdDocs('socatral_11', 78),
          { kind: 'cps_opinion', fileName: 'socatral_11_avis_cps.pdf', uploadedBy: 'cps', daysAgo: 72 },
        ],
        approvals: [
          {
            userKey: 'ce_cea',
            label: 'Avis technique CE / CEA',
            approvedDaysAgo: 70,
            note: 'Avis technique favorable.',
            legalReference: 'Circulaire CNPS/2024-14',
            assessment: 'Favorable',
            decidedAction: 'approve',
          },
          {
            userKey: 'dt',
            label: 'Décision finale DT',
            approvedDaysAgo: 68,
            note: 'Moratoire approuvé sur 6 mois (solde 12 000 000 XAF).',
            legalReference: 'Décision DT/2026/045',
            assessment: 'Approuvé',
            decidedAction: 'approve',
          },
        ],
        events: [
          { actorKey: 'emp_socatral', action: 'submit', from: 'Draft', to: 'Under review', daysAgo: 78 },
          { actorKey: 'dt', action: 'approve', from: 'Recommended', to: 'Approved', note: 'Décision DT/2026/045', daysAgo: 68 },
          { actorKey: 'cps', action: 'schedule_proposed', from: 'Approved', to: 'Approved', note: '6 mensualités de 2 000 000 XAF', daysAgo: 65 },
          { actorKey: 'dt', action: 'schedule_approved', from: 'Approved', to: 'Active', note: 'Échéancier validé et activé', daysAgo: 64 },
          { actorKey: 'cps', action: 'payment_observed', from: 'Active', to: 'Active', note: 'VIR-SOC-2026-01: 2 000 000 XAF', daysAgo: 40 },
          { actorKey: 'cps', action: 'payment_observed', from: 'Active', to: 'Active', note: 'VIR-SOC-2026-02: 2 000 000 XAF', daysAgo: 10 },
        ],
        notifications: [
          { to: 'emp_socatral', message: '{ref} : paiement de la 2e échéance (2 000 000 XAF) enregistré par le CPS.', daysAgo: 10, read: true },
          { to: 'emp_socatral', message: '{ref} : rappel — votre 3e échéance arrive bientôt à maturité.', daysAgo: 2, read: false },
        ],
      });

      await client.query(
        `INSERT INTO payment_plans (id, version, state, principal_xaf, terms_reference, created_by, activated_by, activated_at, checked_through, checked_at, created_at)
         VALUES ($1, 4, 'Active', '12000000', 'ECH-CPS-DLA-2026-011', $2, $3, $4, $5, $6, $7)`,
        [
          req11.id,
          userIds.get('cps'),
          userIds.get('dt'),
          timestampOffset(-64),
          isoDateOffset(-5),
          timestampOffset(-5),
          timestampOffset(-65),
        ],
      );
      const activeDueOffsets = [-42, -12, 18, 48, 78, 108];
      for (let i = 0; i < activeDueOffsets.length; i++) {
        await client.query(
          `INSERT INTO payment_instalments (id, plan_id, position, due_date, amount_xaf)
           VALUES ($1, $2, $3, $4, '2000000')`,
          [randomUUID(), req11.id, i + 1, isoDateOffset(activeDueOffsets[i])],
        );
      }
      await client.query(
        `INSERT INTO observed_payments (id, plan_id, reference, amount_xaf, paid_on, evidence, recorded_by, recorded_at)
         VALUES
           ($1, $2, 'VIR-SOC-2026-01', '2000000', $3, 'Relevé bancaire SGC Cameroun — bordereau n°44812', $4, $5),
           ($6, $2, 'VIR-SOC-2026-02', '2000000', $7, 'Relevé bancaire SGC Cameroun — bordereau n°45903', $4, $8)`,
        [
          randomUUID(), req11.id, isoDateOffset(-43), userIds.get('cps'), timestampOffset(-40),
          randomUUID(), isoDateOffset(-13), timestampOffset(-10),
        ],
      );

      // =========================================================================
      // 12. EN RETARD (Overdue) — BATI-SUD CONSTRUCTION (1 défaut + relance CPS)
      // =========================================================================
      const req12 = await insertRequest({
        seq: 12,
        employerKey: 'batisud',
        creatorKey: 'emp_batisud',
        status: 'Overdue',
        debtAmount: 16000000,
        months: 6,
        advanceAmount: 6000000,
        reason: 'Moratoire semestriel pour régularisation des cotisations du personnel de chantier.',
        processorKey: 'agent',
        route: 'Centre',
        routingBasis: 'Tranche 1–6 mois : circuit Centre.',
        reviewNote: 'Acompte confirmé, plan activé.',
        depositConfirmed: { amount: 6000000, reference: 'QUITT-CPS-2026-0062', daysAgo: 95 },
        createdDaysAgo: 105,
        submittedDaysAgo: 102,
        decidedDaysAgo: 92,
        updatedDaysAgo: 5,
        version: 13,
        documents: [
          ...stdDocs('batisud_12', 102),
          { kind: 'cps_opinion', fileName: 'batisud_12_avis_cps.pdf', uploadedBy: 'cps', daysAgo: 95 },
        ],
        approvals: [
          {
            userKey: 'ce_cea',
            label: 'Avis technique CE / CEA',
            approvedDaysAgo: 94,
            note: 'Avis favorable.',
            legalReference: 'Circulaire CNPS/2024-14',
            assessment: 'Favorable',
            decidedAction: 'approve',
          },
          {
            userKey: 'dt',
            label: 'Décision finale DT',
            approvedDaysAgo: 92,
            note: 'Accord sur 6 mois (solde 10 000 000 XAF).',
            legalReference: 'Décision DT/2026/028',
            assessment: 'Approuvé',
            decidedAction: 'approve',
          },
        ],
        events: [
          { actorKey: 'emp_batisud', action: 'submit', from: 'Draft', to: 'Under review', daysAgo: 102 },
          { actorKey: 'dt', action: 'approve', from: 'Recommended', to: 'Approved', note: 'Décision DT/2026/028', daysAgo: 92 },
          { actorKey: 'dt', action: 'schedule_approved', from: 'Approved', to: 'Active', note: 'Plan activé', daysAgo: 90 },
          { actorKey: 'cps', action: 'payment_observed', from: 'Active', to: 'Active', note: 'VIR-BATI-2026-01: 1 600 000 XAF', daysAgo: 66 },
          { actorKey: 'cps', action: 'instalment_default', from: 'Active', to: 'Overdue', note: 'Échéance n°2 impayée au-delà du délai de grâce de 15 jours.', daysAgo: 12 },
          { actorKey: 'cps', action: 'recovery_follow_up', from: 'Overdue', to: 'Overdue', note: 'Mise en demeure amiable envoyée à la direction de BATI-SUD.', daysAgo: 5 },
        ],
        notifications: [
          { to: 'emp_batisud', message: '{ref} : retard de paiement constaté sur l’échéance n°2. Merci de régulariser sous 10 jours.', daysAgo: 5 },
          { to: 'cps', message: '{ref} : plan en retard (1 incident enregistré) — suivi de recouvrement en cours.', daysAgo: 5 },
        ],
      });

      await client.query(
        `INSERT INTO payment_plans (id, version, state, principal_xaf, terms_reference, created_by, activated_by, activated_at, checked_through, checked_at, created_at)
         VALUES ($1, 5, 'Overdue', '10000000', 'ECH-CPS-BFM-2026-012', $2, $3, $4, $5, $6, $7)`,
        [
          req12.id,
          userIds.get('cps'),
          userIds.get('dt'),
          timestampOffset(-90),
          isoDateOffset(-10),
          timestampOffset(-10),
          timestampOffset(-91),
        ],
      );
      const overdueSchedule = [
        { offset: -65, amount: '1600000' },
        { offset: -35, amount: '1600000' }, // Impayée + > 15j de grâce -> défaut
        { offset: -5, amount: '1600000' },  // Impayée récente
        { offset: 25, amount: '1600000' },
        { offset: 55, amount: '1800000' },
        { offset: 85, amount: '1800000' },
      ];
      let missedInstId = null;
      for (let i = 0; i < overdueSchedule.length; i++) {
        const instId = randomUUID();
        if (i === 1) missedInstId = instId;
        await client.query(
          `INSERT INTO payment_instalments (id, plan_id, position, due_date, amount_xaf)
           VALUES ($1, $2, $3, $4, $5)`,
          [instId, req12.id, i + 1, isoDateOffset(overdueSchedule[i].offset), overdueSchedule[i].amount],
        );
      }
      await client.query(
        `INSERT INTO observed_payments (id, plan_id, reference, amount_xaf, paid_on, evidence, recorded_by, recorded_at)
         VALUES ($1, $2, 'VIR-BATI-2026-01', '1600000', $3, 'Relevé Afriland First Bank — référence AFB-88912', $4, $5)`,
        [randomUUID(), req12.id, isoDateOffset(-66), userIds.get('cps'), timestampOffset(-65)],
      );
      await client.query(
        `INSERT INTO payment_defaults (instalment_id, plan_id, identified_on, grace_days, created_at)
         VALUES ($1, $2, $3, 15, $4)`,
        [missedInstId, req12.id, isoDateOffset(-12), timestampOffset(-12)],
      );
      await client.query(
        `INSERT INTO recovery_notes (id, request_id, actor_id, note, deadline, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          randomUUID(),
          req12.id,
          userIds.get('cps'),
          'Appel téléphonique et lettre de relance adressés au gérant. Engagement verbal de régularisation avant fin de quinzaine.',
          isoDateOffset(10),
          timestampOffset(-5),
        ],
      );

      // =========================================================================
      // 13. SOLDÉ / COMPLÉTÉ (Completed) — SOCATRAL SARL (avec archive SHA-256)
      // =========================================================================
      const req13 = await insertRequest({
        seq: 13,
        employerKey: 'socatral',
        creatorKey: 'emp_socatral',
        status: 'Completed',
        debtAmount: 10000000,
        months: 3,
        advanceAmount: 4000000,
        reason: 'Moratoire court terme de 3 mois intégralement respecté.',
        processorKey: 'agent',
        route: 'Centre',
        routingBasis: 'Tranche 1–6 mois : circuit Centre.',
        reviewNote: 'Dossier exemplaire, acompte de 40 % confirmé.',
        depositConfirmed: { amount: 4000000, reference: 'QUITT-CPS-2026-0021', daysAgo: 130 },
        createdDaysAgo: 140,
        submittedDaysAgo: 138,
        decidedDaysAgo: 126,
        updatedDaysAgo: 15,
        version: 14,
        documents: [
          ...stdDocs('socatral_13', 138),
          { kind: 'cps_opinion', fileName: 'socatral_13_avis_cps.pdf', uploadedBy: 'cps', daysAgo: 130 },
        ],
        approvals: [
          {
            userKey: 'ce_cea',
            label: 'Avis technique CE / CEA',
            approvedDaysAgo: 128,
            note: 'Avis favorable.',
            legalReference: 'Circulaire CNPS/2024-14',
            assessment: 'Favorable',
            decidedAction: 'approve',
          },
          {
            userKey: 'dt',
            label: 'Décision finale DT',
            approvedDaysAgo: 126,
            note: 'Moratoire approuvé sur 3 mois.',
            legalReference: 'Décision DT/2026/009',
            assessment: 'Approuvé',
            decidedAction: 'approve',
          },
        ],
        events: [
          { actorKey: 'emp_socatral', action: 'submit', from: 'Draft', to: 'Under review', daysAgo: 138 },
          { actorKey: 'dt', action: 'approve', from: 'Recommended', to: 'Approved', note: 'Décision DT/2026/009', daysAgo: 126 },
          { actorKey: 'dt', action: 'schedule_approved', from: 'Approved', to: 'Active', note: 'Plan 3 mois activé', daysAgo: 124 },
          { actorKey: 'cps', action: 'payment_observed', from: 'Active', to: 'Active', note: 'VIR-SOC-2025-11: 2 000 000 XAF', daysAgo: 92 },
          { actorKey: 'cps', action: 'payment_observed', from: 'Active', to: 'Active', note: 'VIR-SOC-2025-12: 2 000 000 XAF', daysAgo: 62 },
          { actorKey: 'cps', action: 'payment_observed', from: 'Active', to: 'Completed', note: 'VIR-SOC-2026-00: 2 000 000 XAF — Plan soldé intégralement.', daysAgo: 15 },
        ],
        notifications: [
          { to: 'emp_socatral', message: '{ref} : félicitations, votre plan de moratoire est intégralement soldé.', daysAgo: 15, read: true },
        ],
      });

      await client.query(
        `INSERT INTO payment_plans (id, version, state, principal_xaf, terms_reference, created_by, activated_by, activated_at, checked_through, checked_at, closed_at, created_at)
         VALUES ($1, 5, 'Completed', '6000000', 'ECH-CPS-DLA-2026-013', $2, $3, $4, $5, $6, $6, $7)`,
        [
          req13.id,
          userIds.get('cps'),
          userIds.get('dt'),
          timestampOffset(-124),
          isoDateOffset(-15),
          timestampOffset(-15),
          timestampOffset(-125),
        ],
      );
      const completedOffsets = [-90, -60, -20];
      const completedRefs = ['VIR-SOC-2025-11', 'VIR-SOC-2025-12', 'VIR-SOC-2026-00'];
      for (let i = 0; i < completedOffsets.length; i++) {
        await client.query(
          `INSERT INTO payment_instalments (id, plan_id, position, due_date, amount_xaf)
           VALUES ($1, $2, $3, $4, '2000000')`,
          [randomUUID(), req13.id, i + 1, isoDateOffset(completedOffsets[i])],
        );
        await client.query(
          `INSERT INTO observed_payments (id, plan_id, reference, amount_xaf, paid_on, evidence, recorded_by, recorded_at)
           VALUES ($1, $2, $3, '2000000', $4, $5, $6, $7)`,
          [
            randomUUID(),
            req13.id,
            completedRefs[i],
            isoDateOffset(completedOffsets[i] - 2),
            `Relevé SGC Cameroun — virement ${completedRefs[i]}`,
            userIds.get('cps'),
            timestampOffset(-(Math.abs(completedOffsets[i]) - 1)),
          ],
        );
      }
      const archiveSnapshot = {
        id: req13.id,
        reference: req13.reference,
        state: 'Completed',
        principal_xaf: '6000000',
        totalPaid: '6000000',
        balance: '0',
        terms_reference: 'ECH-CPS-DLA-2026-013',
        closed_at: timestampOffset(-15),
      };
      await client.query(
        `INSERT INTO payment_archives (id, plan_id, state, snapshot, sha256, created_at)
         VALUES ($1, $2, 'Completed', $3, $4, $5)`,
        [
          randomUUID(),
          req13.id,
          JSON.stringify(archiveSnapshot),
          digest(canonicalJSON(archiveSnapshot)),
          timestampOffset(-15),
        ],
      );

      // =========================================================================
      // 14. REJETÉ (Rejected) — LOGISTIQUE PORTUAIRE DU LITTORAL SA
      // =========================================================================
      await insertRequest({
        seq: 14,
        employerKey: 'logport',
        creatorKey: 'emp_logport',
        status: 'Rejected',
        debtAmount: 8500000,
        months: 12,
        advanceAmount: 2600000,
        reason: 'Demande de rééchelonnement d’un reliquat de cotisations 2024.',
        processorKey: 'agent',
        route: 'Technical',
        routingBasis: 'Durée de 12 mois : circuit Direction Technique.',
        reviewNote: 'Incident de paiement antérieur non soldé sur l’exercice précédent.',
        depositConfirmed: { amount: 2600000, reference: 'QUITT-CPS-2026-0051', daysAgo: 38 },
        createdDaysAgo: 45,
        submittedDaysAgo: 43,
        decidedDaysAgo: 30,
        updatedDaysAgo: 30,
        version: 7,
        documents: [
          ...stdDocs('logport_14', 43),
          { kind: 'cps_opinion', fileName: 'logport_14_avis_cps.pdf', uploadedBy: 'cps', daysAgo: 38 },
        ],
        approvals: [
          {
            userKey: 'ce_cea',
            label: 'Avis technique CE / CEA',
            approvedDaysAgo: 34,
            note: 'Réserves émises sur la capacité de couverture.',
            legalReference: 'Circulaire CNPS/2024-14 — Art. 9',
            assessment: 'Sous réserve de justification complémentaire.',
            decidedAction: 'approve',
          },
          {
            userKey: 'dt',
            label: 'Décision finale DT',
            note: 'Demande rejetée : non-respect d’un moratoire antérieur non encore régularisé et discordance sur la dette déclarée.',
            legalReference: 'Décision DT/2026/052',
            assessment: 'Rejet motivé.',
            decidedAction: 'reject',
          },
        ],
        events: [
          { actorKey: 'emp_logport', action: 'submit', from: 'Draft', to: 'Under review', daysAgo: 43 },
          { actorKey: 'agent', action: 'recommend', from: 'Under review', to: 'Recommended', daysAgo: 36 },
          { actorKey: 'ce_cea', action: 'approve', from: 'Recommended', to: 'Recommended', daysAgo: 34 },
          { actorKey: 'dt', action: 'reject', from: 'Recommended', to: 'Rejected', note: 'Rejet motivé — Décision DT/2026/052 : non-respect d’un moratoire antérieur.', daysAgo: 30 },
        ],
        notifications: [
          { to: 'emp_logport', message: '{ref} : votre demande a été rejetée. Consultez le motif détaillé dans votre espace.', daysAgo: 30, read: true },
        ],
      });

      // =========================================================================
      // 15. RECOMMANDÉ — MORATOIRE STANDARD EN ATTENTE DE SIGNATURE FINALE DG
      // =========================================================================
      await insertRequest({
        seq: 15,
        employerKey: 'agro',
        creatorKey: 'emp_agro',
        status: 'Recommended',
        debtAmount: 22000000,
        months: 18,
        advanceAmount: 7500000,
        reason: 'Moratoire de 18 mois sollicité suite au décalage de campagne agro-industrielle, sans demande de remise gracieuse.',
        processorKey: 'agent',
        route: 'General',
        routingBasis: 'Enjeu financier élevé (> 20 M XAF sur 18 mois) soumis à l’accord final du Directeur Général.',
        reviewNote: 'Dossier conforme aux critères de la Note de service n° 15/24/DG/CSP/DT/CNPS du 22 avril 2024. Acompte de 34,1 % vérifié.',
        depositConfirmed: { amount: 7500000, reference: 'QUITT-CPS-2026-0148', daysAgo: 7 },
        createdDaysAgo: 19,
        submittedDaysAgo: 17,
        updatedDaysAgo: 1,
        version: 8,
        documents: [
          ...stdDocs('agro_15', 17),
          { kind: 'cps_opinion', fileName: 'agro_15_avis_cps.pdf', uploadedBy: 'cps', daysAgo: 7 },
        ],
        approvals: [
          {
            userKey: 'ce_cea',
            label: 'Avis technique CE / CEA',
            approvedDaysAgo: 5,
            note: 'Situation débitrice confrontée à EnergiZer : concordante. Acompte conforme.',
            legalReference: 'Note de service n° 15/24/DG/CSP/DT/CNPS du 22 avril 2024',
            assessment: 'Avis technique favorable sur 18 mois.',
            decidedAction: 'approve',
          },
          {
            userKey: 's_dct',
            label: 'Visa S-DCT',
            approvedDaysAgo: 3,
            note: 'Visa favorable S-DCT sans réserve.',
            legalReference: 'Décret n° 2015/2517/PM du 16 juillet 2015',
            assessment: 'Conforme au manuel de procédures.',
            decidedAction: 'approve',
          },
          {
            userKey: 'dt',
            label: 'Validation DT',
            approvedDaysAgo: 1,
            note: 'Note technique validée par la Direction Technique et soumise à l’accord final du Directeur Général.',
            legalReference: 'Note de service n° 15/24/DG/CSP/DT/CNPS du 22 avril 2024',
            assessment: 'Avis très favorable pour un étalement sur 18 mensualités.',
            decidedAction: 'approve',
          },
          { userKey: 'dg', label: 'Décision finale DG' },
        ],
        events: [
          { actorKey: 'emp_agro', action: 'submit', from: 'Draft', to: 'Under review', daysAgo: 17 },
          { actorKey: 'cps', action: 'confirm-deposit', from: 'Under review', to: 'Under review', note: 'Acompte confirmé 7 500 000 XAF (QUITT-CPS-2026-0148)', daysAgo: 7 },
          { actorKey: 'agent', action: 'recommend', from: 'Under review', to: 'Recommended', note: 'Instruction achevée, dossier recommandé.', daysAgo: 6 },
          { actorKey: 'ce_cea', action: 'approve', from: 'Recommended', to: 'Recommended', daysAgo: 5 },
          { actorKey: 's_dct', action: 'approve', from: 'Recommended', to: 'Recommended', daysAgo: 3 },
          { actorKey: 'dt', action: 'approve', from: 'Recommended', to: 'Recommended', note: 'Note DT validée et transmise au DG.', daysAgo: 1 },
        ],
        notifications: [
          { to: 'dg', message: '{ref} : moratoire standard (22 000 000 XAF / 18 mois) validé par la DT, en attente de votre accord final.', daysAgo: 1 },
        ],
      });

      // =========================================================================
      // 16. REMISE GRACIEUSE SIGNÉE DG — RELIQUAT EN COURS DE RECOUVREMENT (Active)
      // =========================================================================
      const req16 = await insertRequest({
        seq: 16,
        employerKey: 'socatral',
        creatorKey: 'emp_socatral',
        status: 'Active',
        debtAmount: 4500000,
        months: 2,
        advanceAmount: 1500000,
        remissionRequested: true,
        remissionReason: 'Demande de remise gracieuse sur les majorations de retard (4 500 000 XAF) suite au règlement intégral du principal des cotisations.',
        reason: 'Remise gracieuse partielle des MPR et paiement du reliquat sous 60 jours.',
        processorKey: 'agent',
        route: 'General',
        routingBasis: 'Remise gracieuse des MPR : compétence exclusive du Directeur Général.',
        reviewNote: 'Principal entièrement apuré dans EnergiZer ; éligible à une remise partielle des MPR.',
        depositConfirmed: { amount: 1500000, reference: 'QUITT-CPS-2026-0092', daysAgo: 38 },
        createdDaysAgo: 48,
        submittedDaysAgo: 45,
        decidedDaysAgo: 30,
        updatedDaysAgo: 12,
        version: 11,
        documents: [
          ...stdDocs('socatral_16', 45),
          { kind: 'cps_opinion', fileName: 'socatral_16_avis_cps.pdf', uploadedBy: 'cps', daysAgo: 38 },
        ],
        approvals: [
          {
            userKey: 'ce_cea',
            label: 'Avis technique CE / CEA',
            approvedDaysAgo: 36,
            note: 'Principal soldé confirmé sur EnergiZer. Proposition de remise à 60 %.',
            legalReference: 'Note de service n° 16/DG/CSP/CNPS du 24 avril 2023',
            assessment: 'Favorable',
            decidedAction: 'approve',
          },
          {
            userKey: 'dt',
            label: 'Validation DT',
            approvedDaysAgo: 33,
            note: 'Projet de décision de remise gracieuse à 60 % visé par la DT.',
            legalReference: 'Note de service n° 16/DG/CSP/CNPS du 24 avril 2023',
            assessment: 'Visé pour signature du Directeur Général.',
            decidedAction: 'approve',
          },
          {
            userKey: 'dg',
            label: 'Décision finale DG (Remise gracieuse)',
            approvedDaysAgo: 30,
            note: 'Accord de remise gracieuse de 60 % des majorations de retard sous réserve du règlement intégral du reliquat de 1 800 000 XAF dans le délai imparti.',
            legalReference: 'Note de service n° 16/DG/CSP/CNPS du 24 avril 2023',
            assessment: 'Décision de remise gracieuse signée par le Directeur Général.',
            remission: true,
            remissionRationale: 'Employeur à jour sur le principal des cotisations et justifiant de difficultés conjoncturelles documentées.',
            decidedAction: 'approve',
            decisionNumber: 'DEC-DG-2026-001',
            remissionRatePct: 60,
            remissionAmountXaf: 2700000,
            reliquatAmountXaf: 1800000,
            reliquatDeadlineOffset: 28,
          },
        ],
        events: [
          { actorKey: 'emp_socatral', action: 'submit', from: 'Draft', to: 'Under review', daysAgo: 45 },
          { actorKey: 'dt', action: 'approve', from: 'Recommended', to: 'Recommended', note: 'Projet de décision visé DT', daysAgo: 33 },
          { actorKey: 'dg', action: 'approve', from: 'Recommended', to: 'Approved', note: 'DEC-DG-2026-001 — Remise gracieuse 60 % (2 700 000 XAF), reliquat 1 800 000 XAF.', daysAgo: 30 },
          { actorKey: 'dg', action: 'schedule_approved', from: 'Approved', to: 'Active', note: 'Suivi du reliquat activé sur 2 tranches', daysAgo: 28 },
          { actorKey: 'cps', action: 'payment_observed', from: 'Active', to: 'Active', note: 'VIR-REL-SOC-01: 900 000 XAF encaissés sur le reliquat', daysAgo: 12 },
        ],
        notifications: [
          { to: 'dg', message: '{ref} : 1ère tranche du reliquat (900 000 XAF / 1 800 000 XAF) recouvrée par le CPS.', daysAgo: 12, read: true },
        ],
      });

      await client.query(
        `INSERT INTO payment_plans (id, version, state, principal_xaf, terms_reference, created_by, activated_by, activated_at, checked_through, checked_at, created_at)
         VALUES ($1, 3, 'Active', '1800000', 'DEC-DG-2026-001 (Reliquat MPR)', $2, $3, $4, $5, $6, $7)`,
        [req16.id, userIds.get('cps'), userIds.get('dg'), timestampOffset(-28), isoDateOffset(-5), timestampOffset(-5), timestampOffset(-29)],
      );
      await client.query(
        `INSERT INTO payment_instalments (id, plan_id, position, due_date, amount_xaf)
         VALUES ($1, $2, 1, $3, '900000'), ($4, $2, 2, $5, '900000')`,
        [randomUUID(), req16.id, isoDateOffset(-10), randomUUID(), isoDateOffset(28)],
      );
      await client.query(
        `INSERT INTO observed_payments (id, plan_id, reference, amount_xaf, paid_on, evidence, recorded_by, recorded_at)
         VALUES ($1, $2, 'VIR-REL-SOC-01', '900000', $3, 'Quittance CPS Douala-Bonanjo — Reliquat DEC-DG-2026-001', $4, $5)`,
        [randomUUID(), req16.id, isoDateOffset(-12), userIds.get('cps'), timestampOffset(-12)],
      );

      // =========================================================================
      // 17. REMISE GRACIEUSE SIGNÉE DG — RELIQUAT EN RETARD (Overdue)
      // =========================================================================
      const req17 = await insertRequest({
        seq: 17,
        employerKey: 'batisud',
        creatorKey: 'emp_batisud',
        status: 'Overdue',
        debtAmount: 3000000,
        months: 1,
        advanceAmount: 1000000,
        remissionRequested: true,
        remissionReason: 'Demande de remise gracieuse sur majorations de retard 2024 (3 000 000 XAF).',
        reason: 'Remise gracieuse 50 % et règlement du reliquat en une échéance.',
        processorKey: 'agent',
        route: 'General',
        routingBasis: 'Remise gracieuse des MPR : décision du Directeur Général.',
        reviewNote: 'Dossier vérifié, remise partielle 50 % recommandée.',
        depositConfirmed: { amount: 1000000, reference: 'QUITT-CPS-2026-0071', daysAgo: 62 },
        createdDaysAgo: 70,
        submittedDaysAgo: 68,
        decidedDaysAgo: 55,
        updatedDaysAgo: 4,
        version: 10,
        documents: [
          ...stdDocs('batisud_17', 68),
          { kind: 'cps_opinion', fileName: 'batisud_17_avis_cps.pdf', uploadedBy: 'cps', daysAgo: 62 },
        ],
        approvals: [
          {
            userKey: 'dt',
            label: 'Validation DT',
            approvedDaysAgo: 57,
            note: 'Note technique favorable pour une remise de 50 %.',
            legalReference: 'Note de service n° 16/DG/CSP/CNPS du 24 avril 2023',
            assessment: 'Visé DT.',
            decidedAction: 'approve',
          },
          {
            userKey: 'dg',
            label: 'Décision finale DG (Remise gracieuse)',
            approvedDaysAgo: 55,
            note: 'Remise gracieuse de 50 % accordée (1 500 000 XAF) conditionnée au règlement du reliquat de 1 500 000 XAF.',
            legalReference: 'Note de service n° 16/DG/CSP/CNPS du 24 avril 2023',
            assessment: 'Décision signée sous condition suspensive de règlement du reliquat.',
            remission: true,
            remissionRationale: 'Difficultés de trésorerie attestées sur chantiers publics.',
            decidedAction: 'approve',
            decisionNumber: 'DEC-DG-2026-002',
            remissionRatePct: 50,
            remissionAmountXaf: 1500000,
            reliquatAmountXaf: 1500000,
            reliquatDeadlineOffset: -10,
          },
        ],
        events: [
          { actorKey: 'emp_batisud', action: 'submit', from: 'Draft', to: 'Under review', daysAgo: 68 },
          { actorKey: 'dg', action: 'approve', from: 'Recommended', to: 'Approved', note: 'DEC-DG-2026-002 — Remise 50 %, reliquat 1 500 000 XAF.', daysAgo: 55 },
          { actorKey: 'dg', action: 'schedule_approved', from: 'Approved', to: 'Active', note: 'Plan de règlement du reliquat activé.', daysAgo: 53 },
          { actorKey: 'cps', action: 'recovery_follow_up', from: 'Overdue', to: 'Overdue', note: 'Relance formalisée envoyée : échéance du reliquat dépassée de 10 jours.', daysAgo: 4 },
        ],
        notifications: [
          { to: 'dg', message: '{ref} : alerte défaillance — reliquat après remise gracieuse (DEC-DG-2026-002) en retard.', daysAgo: 4 },
        ],
      });

      await client.query(
        `INSERT INTO payment_plans (id, version, state, principal_xaf, terms_reference, created_by, activated_by, activated_at, checked_through, checked_at, created_at)
         VALUES ($1, 3, 'Overdue', '1500000', 'DEC-DG-2026-002 (Reliquat MPR)', $2, $3, $4, $5, $6, $7)`,
        [req17.id, userIds.get('cps'), userIds.get('dg'), timestampOffset(-53), isoDateOffset(-4), timestampOffset(-4), timestampOffset(-54)],
      );
      const req17InstId = randomUUID();
      await client.query(
        `INSERT INTO payment_instalments (id, plan_id, position, due_date, amount_xaf)
         VALUES ($1, $2, 1, $3, '1500000')`,
        [req17InstId, req17.id, isoDateOffset(-10)],
      );
      await client.query(
        `INSERT INTO recovery_notes (id, request_id, actor_id, note, deadline, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [randomUUID(), req17.id, userIds.get('cps'), 'Relance formalisée (reliquat MPR) : mise en demeure avant caducité de la remise gracieuse DEC-DG-2026-002.', isoDateOffset(5), timestampOffset(-4)],
      );

      // =========================================================================
      // 18. REJET MOTIVÉ SIGNÉ PAR LE DG (Rejected)
      // =========================================================================
      await insertRequest({
        seq: 18,
        employerKey: 'logport',
        creatorKey: 'emp_logport',
        status: 'Rejected',
        debtAmount: 19000000,
        months: 24,
        advanceAmount: 6000000,
        remissionRequested: true,
        remissionReason: 'Demande d’annulation totale (100 %) des majorations de retard.',
        reason: 'Sollicitation d’une remise totale des MPR et moratoire sur 24 mois.',
        processorKey: 'agent',
        route: 'General',
        routingBasis: 'Demande de remise gracieuse intégrale soumise au Directeur Général.',
        reviewNote: 'Absence de justificatifs comptables probants et non-respect d’un engagement antérieur.',
        depositConfirmed: { amount: 6000000, reference: 'QUITT-CPS-2026-0044', daysAgo: 42 },
        createdDaysAgo: 52,
        submittedDaysAgo: 50,
        decidedDaysAgo: 35,
        updatedDaysAgo: 35,
        version: 8,
        documents: [
          ...stdDocs('logport_18', 50),
          { kind: 'cps_opinion', fileName: 'logport_18_avis_cps.pdf', uploadedBy: 'cps', daysAgo: 42 },
        ],
        approvals: [
          {
            userKey: 'ce_cea',
            label: 'Avis technique CE / CEA',
            approvedDaysAgo: 40,
            note: 'Réserves majeures : l’employeur n’a pas respecté les conditions de la Lettre n° 1134/22.',
            legalReference: 'Lettre n° 1134/22/CNPS/DG/DT/SCDT du 1er mars 2022',
            assessment: 'Avis réservé.',
            decidedAction: 'approve',
          },
          {
            userKey: 'dt',
            label: 'Validation DT',
            approvedDaysAgo: 38,
            note: 'Note transmise au DG avec proposition de rejet de la remise totale.',
            legalReference: 'Lettre n° 1134/22/CNPS/DG/DT/SCDT du 1er mars 2022',
            assessment: 'Proposition de rejet motivé.',
            decidedAction: 'approve',
          },
          {
            userKey: 'dg',
            label: 'Décision finale DG',
            note: 'Demande rejetée : conditions réglementaires de remise gracieuse non réunies (défaut d’apurement du principal et manquement sur un précédent moratoire).',
            legalReference: 'Lettre n° 1134/22/CNPS/DG/DT/SCDT du 1er mars 2022',
            assessment: 'Rejet définitif signé par la Direction Générale.',
            decidedAction: 'reject',
            decisionNumber: 'DEC-DG-2026-003',
          },
        ],
        events: [
          { actorKey: 'emp_logport', action: 'submit', from: 'Draft', to: 'Under review', daysAgo: 50 },
          { actorKey: 'dt', action: 'approve', from: 'Recommended', to: 'Recommended', daysAgo: 38 },
          { actorKey: 'dg', action: 'reject', from: 'Recommended', to: 'Rejected', note: 'DEC-DG-2026-003 — Rejet motivé par le Directeur Général.', daysAgo: 35 },
        ],
        notifications: [
          { to: 'emp_logport', message: '{ref} : décision de rejet signée par la Direction Générale (DEC-DG-2026-003).', daysAgo: 35, read: true },
        ],
      });

      // Avancer les séquences pour éviter toute collision avec les nouvelles demandes/décisions
      await client.query("SELECT setval('request_reference_seq', GREATEST(18, (SELECT last_value FROM request_reference_seq)))");
      await client.query("SELECT setval('dg_decision_seq', GREATEST(3, (SELECT last_value FROM dg_decision_seq)))");
    });

    console.log('\n==============================================================');
    console.log(' Seeder Moratorium exécuté avec succès !');
    console.log('==============================================================');
    console.log(` Mot de passe commun : ${PASSWORD}`);
    console.log('--------------------------------------------------------------');
    console.log(' Comptes actifs (8 rôles) :');
    console.log('   Admin        : admin@cnps.cm');
    console.log('   AGENT (DT)   : agent@cnps.cm');
    console.log('   CE / CEA     : ce_cea@cnps.cm');
    console.log('   S-DCT        : s_dct@cnps.cm');
    console.log('   DT           : dt@cnps.cm');
    console.log('   DG           : dg@cnps.cm');
    console.log('   CPS          : cps@cnps.cm');
    console.log('   Employeur 1  : employeur@cnps.cm   (SOCATRAL SARL)');
    console.log('   Employeur 2  : agro@cnps.cm        (CAMEROUN AGRO-INDUSTRIE SA)');
    console.log('   Employeur 3  : batisud@cnps.cm     (BATI-SUD CONSTRUCTION SARL)');
    console.log('   Employeur 4  : logport@cnps.cm     (LOGISTIQUE PORTUAIRE SA)');
    console.log('   En attente   : pending@cnps.cm     (inactif — pour test activation)');
    console.log('--------------------------------------------------------------');
    console.log(' Données générées : 5 CPS, 5 employeurs, 12 comptes, 14 dossiers');
    console.log(' couvrant tous les statuts (Draft, Action required, Under review,');
    console.log(' Recommended à chaque étape, Approved, Active, Overdue, Completed,');
    console.log(' Rejected) + 4 plans de paiement, paiements, défaut et archive.');
    console.log('==============================================================\n');
  } finally {
    await db.end();
  }
}

seed().catch((error) => {
  console.error('Échec du seeder :', error);
  process.exitCode = 1;
});
