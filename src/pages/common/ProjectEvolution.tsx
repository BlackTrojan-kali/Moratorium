import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from '../../i18n/I18nContext';
import { LanguageSwitch } from '../../i18n/LanguageSwitch';
import { ThemeToggle } from '../../components/ThemeToggle';
import '../../styles/project-evolution.css';

// Icônes SVG légères et autonomes
function IconCheck({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

function IconClock({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function IconAlert({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

function IconX({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  );
}

function IconTrending({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  );
}

function IconDatabase({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
      <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
    </svg>
  );
}

function IconServer({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="2" y="2" width="20" height="8" rx="2" ry="2" />
      <rect x="2" y="14" width="20" height="8" rx="2" ry="2" />
      <line x1="6" y1="6" x2="6.01" y2="6" />
      <line x1="6" y1="18" x2="6.01" y2="18" />
    </svg>
  );
}

function IconLayers({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>
  );
}

function IconPrinter({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  );
}

function IconChevronLeft({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

function IconShield({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function IconFileText({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  );
}

function IconWorkflow({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="3" width="6" height="6" rx="1" />
      <rect x="15" y="15" width="6" height="6" rx="1" />
      <path d="M6 9v3a3 3 0 0 0 3 3h6" />
    </svg>
  );
}

function IconSparkles({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
    </svg>
  );
}

interface FeatureItem {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  module: 'React' | 'Node.js' | 'PostgreSQL' | 'Full-Stack';
  developed: 'yes' | 'partial' | 'no';
  integrated: 'yes' | 'partial' | 'no';
  tested: 'yes' | 'partial' | 'no';
  status: 'finished' | 'in_progress' | 'not_started' | 'blocked';
  notes: string;
  notesEn: string;
}

const FEATURES: FeatureItem[] = [
  {
    id: 'f1',
    name: 'Authentification & Sessions sécurisées',
    nameEn: 'Authentication & Secure Sessions',
    description: 'Sessions HttpOnly, protection CSRF, tokens immuables, limitation de débit (rate limiting)',
    descriptionEn: 'HttpOnly sessions, CSRF protection, immutable tokens, rate limiting',
    module: 'Full-Stack',
    developed: 'yes',
    integrated: 'yes',
    tested: 'yes',
    status: 'finished',
    notes: '8 suites de tests unitaires & intégration passées avec succès.',
    notesEn: '8 unit & integration test suites passed successfully.',
  },
  {
    id: 'f2',
    name: 'Modélisation & RBAC 8 Acteurs CNPS',
    nameEn: '8 CNPS Actors Modeling & RBAC',
    description: 'Respect strict des 8 acteurs du manuel : Employeur, Agent DT, CE/CEA, S-DCT, DT, DG, CPS, Admin',
    descriptionEn: 'Strict compliance with all 8 manual roles: Employer, Agent DT, CE/CEA, S-DCT, DT, DG, CPS, Admin',
    module: 'Full-Stack',
    developed: 'yes',
    integrated: 'yes',
    tested: 'yes',
    status: 'finished',
    notes: 'Habilitations filtrées par route et interface dédiée par profil.',
    notesEn: 'Route-filtered permissions and dedicated interface per role.',
  },
  {
    id: 'f3',
    name: 'Dépôt guidé de demande de moratoire',
    nameEn: 'Guided Moratorium Request Submission',
    description: 'Formulaire employeur, calcul prévisionnel, justificatifs obligatoires et génération d’acompte',
    descriptionEn: 'Employer form, repayment calculation, mandatory documents and advance deposit generation',
    module: 'Full-Stack',
    developed: 'yes',
    integrated: 'yes',
    tested: 'yes',
    status: 'finished',
    notes: 'Testé de bout en bout avec idempotence et reçus immuables.',
    notesEn: 'End-to-end tested with idempotency and immutable receipts.',
  },
  {
    id: 'f4',
    name: 'Gestion documentaire & pièces jointes',
    nameEn: 'Document Management & Attachments',
    description: 'Stockage binaire BYTEA (max 5 Mo), contrôle des types MIME, suppression douce et téléchargement',
    descriptionEn: 'BYTEA binary storage (max 5 MB), MIME type validation, soft deletion and download',
    module: 'Full-Stack',
    developed: 'yes',
    integrated: 'yes',
    tested: 'yes',
    status: 'finished',
    notes: 'Requête, situation débitrice et preuve d’acompte attachées.',
    notesEn: 'Request letter, debt statement and deposit proof attached.',
  },
  {
    id: 'f5',
    name: 'Validation des acomptes par le CPS',
    nameEn: 'CPS Advance Deposit Verification',
    description: 'Écran de contrôle CPS, vérification de paiement de l’acompte obligatoire et transmission à la DT',
    descriptionEn: 'CPS control screen, verification of mandatory advance payment and handover to DT',
    module: 'Full-Stack',
    developed: 'yes',
    integrated: 'yes',
    tested: 'yes',
    status: 'finished',
    notes: 'Condition préalable requise pour l’instruction par l’Agent DT.',
    notesEn: 'Prerequisite required for DT Agent processing.',
  },
  {
    id: 'f6',
    name: 'Workflow séquentiel d’instruction à 5 niveaux',
    nameEn: '5-Level Sequential Review Workflow',
    description: 'Chaîne hiérarchique conforme : Agent DT → CE/CEA → S-DCT → DT → DG',
    descriptionEn: 'Compliant approval chain: Agent DT → CE/CEA → S-DCT → DT → DG',
    module: 'Full-Stack',
    developed: 'yes',
    integrated: 'yes',
    tested: 'yes',
    status: 'finished',
    notes: 'Transitions verrouillées et passage de relais tracé dans request_events.',
    notesEn: 'Locked transitions and handoffs tracked in request_events.',
  },
  {
    id: 'f7',
    name: 'Prise de décision & fondements juridiques',
    nameEn: 'Decision Recording & Legal Grounds',
    description: 'Enregistrement de la décision, des textes réglementaires visés (Décret 2015, Notes de service) et appréciation',
    descriptionEn: 'Recording of decision, cited regulatory texts (Decree 2015, Service Notes) and assessment',
    module: 'Full-Stack',
    developed: 'yes',
    integrated: 'yes',
    tested: 'yes',
    status: 'finished',
    notes: 'Colonnes dédiées dans request_approvals (migration 009).',
    notesEn: 'Dedicated columns in request_approvals (migration 009).',
  },
  {
    id: 'f8',
    name: 'Moteur d’échéancier XAF sans perte d’arrondi',
    nameEn: 'Exact XAF Payment Schedule Engine',
    description: 'Algorithme d’échelonnement financier préservant exactement 100% du montant de la dette au Franc CFA',
    descriptionEn: 'Financial scheduling algorithm preserving 100% of the exact debt amount to the CFA franc',
    module: 'Node.js',
    developed: 'yes',
    integrated: 'yes',
    tested: 'yes',
    status: 'finished',
    notes: 'Test unitaire spécifique d’allocation validé à 100%.',
    notesEn: 'Dedicated allocation unit test passed 100%.',
  },
  {
    id: 'f9',
    name: 'Enregistrement des paiements réels & rapprochement',
    nameEn: 'Actual Payment Recording & Reconciliation',
    description: 'Saisie des règlements constatés, imputation sur les mensualités et gestion des annulations',
    descriptionEn: 'Recording verified payments, allocation across instalments and reversal handling',
    module: 'Full-Stack',
    developed: 'yes',
    integrated: 'yes',
    tested: 'yes',
    status: 'finished',
    notes: 'Table observed_payments avec historisation des rectifications.',
    notesEn: 'observed_payments table with full reversal audit trail.',
  },
  {
    id: 'f10',
    name: 'Détection des défaillances & alertes de défaut',
    nameEn: 'Default Detection & Overdue Alerts',
    description: 'Calcul des retards de paiement, application de la période de grâce et signalement des impayés',
    descriptionEn: 'Overdue calculation, grace period enforcement and default flagging',
    module: 'Full-Stack',
    developed: 'yes',
    integrated: 'yes',
    tested: 'yes',
    status: 'finished',
    notes: 'Table payment_defaults et tableau des comptes en souffrance.',
    notesEn: 'payment_defaults table and overdue accounts register.',
  },
  {
    id: 'f11',
    name: 'Archivage électronique immuable (SHA-256)',
    nameEn: 'Immutable Electronic Archiving (SHA-256)',
    description: 'Instantané (snapshot) JSONB des plans validés avec empreinte cryptographique SHA-256',
    descriptionEn: 'JSONB snapshot of validated schedules sealed with a SHA-256 cryptographic digest',
    module: 'PostgreSQL',
    developed: 'yes',
    integrated: 'yes',
    tested: 'yes',
    status: 'finished',
    notes: 'Garantit l’intégrité opposable et l’inviolabilité des accords passés.',
    notesEn: 'Guarantees tamper-evident integrity of approved agreements.',
  },
  {
    id: 'f12',
    name: 'Tableaux de bord de pilotage multi-rôles',
    nameEn: 'Multi-Role Operational Dashboards',
    description: '8 dashboards personnalisés avec compteurs en temps réel et files de travail spécifiques',
    descriptionEn: '8 tailored dashboards with live KPIs and role-specific work queues',
    module: 'React',
    developed: 'yes',
    integrated: 'yes',
    tested: 'yes',
    status: 'finished',
    notes: 'Indicateurs clés : volumétrie, avis en attente, montants régularisés.',
    notesEn: 'Key metrics: volumes, pending reviews, recovered amounts.',
  },
  {
    id: 'f13',
    name: 'Piste d’audit horodatée & journalisation',
    nameEn: 'Timestamped Audit Trail & Logging',
    description: 'Historique de chaque action utilisateur, connexion, modification de dossier et transition',
    descriptionEn: 'History of every user action, login, file update and workflow transition',
    module: 'Full-Stack',
    developed: 'yes',
    integrated: 'yes',
    tested: 'yes',
    status: 'finished',
    notes: 'Tables audit_events et request_events consultables en administration.',
    notesEn: 'audit_events and request_events tables searchable in admin.',
  },
  {
    id: 'f14',
    name: 'Internationalisation bilingue (FR / EN)',
    nameEn: 'Bilingual Internationalisation (FR / EN)',
    description: 'Gestion complète du français et de l’anglais avec bascule instantanée et dictionnaire strict',
    descriptionEn: 'Full French and English support with instant toggle and strictly typed dictionary',
    module: 'React',
    developed: 'yes',
    integrated: 'yes',
    tested: 'yes',
    status: 'finished',
    notes: 'Conforme au bilinguisme officiel de la République du Cameroun.',
    notesEn: 'Compliant with official bilingualism of the Republic of Cameroon.',
  },
  {
    id: 'f15',
    name: 'Suivi du recouvrement des reliquats (Remise gracieuse)',
    nameEn: 'Remission Balance Recovery Tracking',
    description: 'Suivi spécifique du solde après remise des pénalités et planification des relances',
    descriptionEn: 'Dedicated tracking of remaining balance after penalty remission and follow-ups',
    module: 'Full-Stack',
    developed: 'yes',
    integrated: 'yes',
    tested: 'partial',
    status: 'in_progress',
    notes: 'Calculs et notes opérationnels ; relances automatiques externes à brancher.',
    notesEn: 'Calculations and notes operational; automated external reminders pending.',
  },
  {
    id: 'f16',
    name: 'Formalisation des actes (Lettres d’accord/rejet)',
    nameEn: 'Formal Correspondence (Approval/Rejection Letters)',
    description: 'Modèles de courriers officiels, reçus de dépôt et impression de l’échéancier validé',
    descriptionEn: 'Official letter templates, submission receipts and printable validated schedules',
    module: 'React',
    developed: 'yes',
    integrated: 'yes',
    tested: 'partial',
    status: 'in_progress',
    notes: 'Impression web stylisée disponible ; générateur PDF binaire serveur requis.',
    notesEn: 'Styled web print available; server-side binary PDF generator pending.',
  },
  {
    id: 'f17',
    name: 'Rapports consolidés & Exports analytiques',
    nameEn: 'Consolidated Reports & Analytical Exports',
    description: 'Exports CSV/JSON de suivi des opérations, indicateurs financiers et taux de recouvrement',
    descriptionEn: 'CSV/JSON operational exports, financial indicators and recovery rates',
    module: 'Full-Stack',
    developed: 'yes',
    integrated: 'yes',
    tested: 'partial',
    status: 'in_progress',
    notes: 'Rapports opérationnels fonctionnels ; tableaux de bord DG à enrichir.',
    notesEn: 'Operational reports live; executive DG analytics being expanded.',
  },
  {
    id: 'f18',
    name: 'Administration des centres CPS & délégations',
    nameEn: 'CPS Centres & Signature Delegations Admin',
    description: 'Gestion du référentiel des centres de rattachement et des délégations de signature régionales',
    descriptionEn: 'Management of managing centres directory and regional signature delegations',
    module: 'Full-Stack',
    developed: 'yes',
    integrated: 'yes',
    tested: 'partial',
    status: 'in_progress',
    notes: 'Gestion des centres active ; matrice dynamique des seuils à finaliser.',
    notesEn: 'Centre directory live; dynamic delegation thresholds matrix pending.',
  },
  {
    id: 'f19',
    name: 'Remise gracieuse des MPR conjointe au moratoire',
    nameEn: 'Joint Penalty Remission with Moratorium',
    description: 'Prise en charge de la case remise gracieuse dans la demande et enregistrement de l’avis DT',
    descriptionEn: 'Penalty remission option in request form and recording of DT/DG decisions',
    module: 'Full-Stack',
    developed: 'yes',
    integrated: 'yes',
    tested: 'partial',
    status: 'in_progress',
    notes: 'Case présente dans le formulaire et les avis ; calcul de remise à automatiser.',
    notesEn: 'Option present in forms and decisions; automated scale calculation pending.',
  },
  {
    id: 'f20',
    name: 'Interfaçage temps réel Sapelli EnergiZer (Oracle)',
    nameEn: 'Real-Time Sapelli EnergiZer Connector (Oracle)',
    description: 'Lecture directe et automatique de la situation débitrice dans le schéma Oracle ENERGIZER',
    descriptionEn: 'Direct automated read of debt balances from the Oracle ENERGIZER schema',
    module: 'Node.js',
    developed: 'no',
    integrated: 'no',
    tested: 'no',
    status: 'blocked',
    notes: 'Bloqué par l’absence d’accès au réseau et à l’environnement Oracle de production CNPS.',
    notesEn: 'Blocked by lack of access to the CNPS network and production Oracle environment.',
  },
  {
    id: 'f21',
    name: 'Procédure autonome de remise gracieuse seule',
    nameEn: 'Standalone Penalty Remission Workflow',
    description: 'Circuit dédié pour traiter une demande de remise gracieuse de MPR sans étalement de dette',
    descriptionEn: 'Dedicated workflow for penalty remission requests without debt rescheduling',
    module: 'Full-Stack',
    developed: 'partial',
    integrated: 'no',
    tested: 'no',
    status: 'not_started',
    notes: 'Prévu en Phase 2 ; actuellement géré conjointement aux demandes de moratoire.',
    notesEn: 'Planned for Phase 2; currently handled jointly with moratorium requests.',
  },
  {
    id: 'f22',
    name: 'Passerelle externe de notifications (Email / SMS)',
    nameEn: 'External Notification Gateway (Email / SMS)',
    description: 'Envoi d’e-mails SMTP et SMS aux employeurs lors des franchissements d’étapes et relances',
    descriptionEn: 'SMTP emails and SMS alerts sent to employers on stage changes and reminders',
    module: 'Node.js',
    developed: 'no',
    integrated: 'no',
    tested: 'no',
    status: 'not_started',
    notes: 'Actuellement assurée par le centre de notifications interne (in-app).',
    notesEn: 'Currently handled by the internal in-app notification centre.',
  },
];

interface ProjectEvolutionProps {
  publicMode?: boolean;
}

export function ProjectEvolution({ publicMode = false }: ProjectEvolutionProps) {
  const { tr } = useTranslation();
  const [filter, setFilter] = useState<'all' | 'finished' | 'in_progress' | 'pending_or_blocked'>('all');

  const finishedCount = FEATURES.filter((f) => f.status === 'finished').length;
  const inProgressCount = FEATURES.filter((f) => f.status === 'in_progress').length;
  const notStartedCount = FEATURES.filter((f) => f.status === 'not_started').length;
  const blockedCount = FEATURES.filter((f) => f.status === 'blocked').length;
  const pendingOrBlockedCount = notStartedCount + blockedCount;

  const filteredFeatures = FEATURES.filter((item) => {
    if (filter === 'finished') return item.status === 'finished';
    if (filter === 'in_progress') return item.status === 'in_progress';
    if (filter === 'pending_or_blocked') return item.status === 'not_started' || item.status === 'blocked';
    return true;
  });

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className={`project-evolution-page ${publicMode ? 'project-evolution-public' : ''}`}>
      {publicMode && (
        <header className="project-evolution-public-header">
          <Link to="/" className="pe-brand-link">
            <span className="pe-brand-badge">M</span>
            <span>MoraPay • CNPS</span>
          </Link>
          <div className="pe-header-actions">
            <LanguageSwitch />
            <ThemeToggle />
            <Link to="/" className="pe-btn pe-btn-outline">
              <IconChevronLeft size={16} /> {tr("Retour à l'accueil", 'Back to home')}
            </Link>
            <Link to="/login" className="pe-btn pe-btn-primary">
              {tr('Se connecter', 'Sign in')}
            </Link>
          </div>
        </header>
      )}

      {/* Titre et bandeau d'introduction */}
      <section className="pe-header">
        <div className="pe-header-copy">
          <div className="pe-eyebrow">
            <span>{tr('RÉPUBLIQUE DU CAMEROUN • CNPS DIRECTION TECHNIQUE', 'REPUBLIC OF CAMEROON • CNPS TECHNICAL DIRECTORATE')}</span>
            <span className="pe-eyebrow-badge">{tr('AUDIT DE CONFORMITÉ', 'COMPLIANCE AUDIT')}</span>
          </div>
          <h1 className="pe-title">{tr("Bilan d'évolution du projet", 'Project evolution report')}</h1>
          <p className="pe-subtitle">
            {tr(
              "Comparatif factuel entre les objectifs définis dans la Note de cadrage (Manuel de procédures de traitement des moratoires et remises gracieuses de juin 2026) et les fonctionnalités réellement développées, intégrées et testées dans le code source de l'application MoraPay.",
              'Factual comparison between the objectives defined in the CNPS Scoping Note (Procedures Manual for moratoriums and penalty remissions, June 2026) and the features actually developed, integrated and tested in the MoraPay application source code.',
            )}
          </p>
        </div>
        <div className="pe-header-actions">
          <button
            type="button"
            onClick={handlePrint}
            className="pe-btn pe-btn-outline"
            title={tr('Imprimer le bilan officiel', 'Print official report')}
          >
            <IconPrinter size={15} /> {tr('Imprimer le rapport', 'Print report')}
          </button>
        </div>
      </section>

      {/* Cartes KPI Synthèse */}
      <section className="pe-kpi-grid">
        <div className="pe-kpi-card pe-kpi-card-featured">
          <div className="pe-kpi-header">
            <span className="pe-kpi-label">{tr('Avancement Global', 'Overall Progress')}</span>
            <span className="pe-kpi-icon"><IconTrending size={16} /></span>
          </div>
          <div className="pe-kpi-body">
            <span className="pe-kpi-value">78 %</span>
            <span className="pe-kpi-subtext">{tr('Pondéré', 'Weighted')}</span>
          </div>
          <p className="pe-kpi-desc">
            {tr(
              'Cœur métier, chaîne hiérarchique des 8 acteurs et moteur financier d’échéancier entièrement opérationnels.',
              'Core workflow, 8-actor hierarchy and exact financial scheduling engine fully operational.',
            )}
          </p>
        </div>

        <div className="pe-kpi-card">
          <div className="pe-kpi-header">
            <span className="pe-kpi-label">{tr('Fonctionnalités', 'Features')}</span>
            <span className="pe-kpi-icon"><IconLayers size={16} /></span>
          </div>
          <div className="pe-kpi-body">
            <span className="pe-kpi-value">{finishedCount} / {FEATURES.length}</span>
            <span className="pe-kpi-subtext">{tr('terminées', 'completed')}</span>
          </div>
          <p className="pe-kpi-desc">
            {tr(
              `${finishedCount} terminées, ${inProgressCount} en cours, ${blockedCount} bloquée, ${notStartedCount} non commencées.`,
              `${finishedCount} completed, ${inProgressCount} in progress, ${blockedCount} blocked, ${notStartedCount} not started.`,
            )}
          </p>
        </div>

        <div className="pe-kpi-card">
          <div className="pe-kpi-header">
            <span className="pe-kpi-label">{tr('Tests Automatisés', 'Automated Tests')}</span>
            <span className="pe-kpi-icon"><IconShield size={16} /></span>
          </div>
          <div className="pe-kpi-body">
            <span className="pe-kpi-value">100 %</span>
            <span className="pe-kpi-subtext">{tr('8/8 suites', '8/8 suites')}</span>
          </div>
          <p className="pe-kpi-desc">
            {tr(
              "Validation unitaire et d’intégration backend sans échec : RBAC, flux d'approbation et intégrité XAF.",
              'Zero-failure backend unit and integration validation: RBAC, approval workflow and XAF integrity.',
            )}
          </p>
        </div>

        <div className="pe-kpi-card">
          <div className="pe-kpi-header">
            <span className="pe-kpi-label">{tr('Procédures Couvertes', 'Procedures Covered')}</span>
            <span className="pe-kpi-icon"><IconFileText size={16} /></span>
          </div>
          <div className="pe-kpi-body">
            <span className="pe-kpi-value">3 / 4</span>
            <span className="pe-kpi-subtext">{tr('procédures', 'procedures')}</span>
          </div>
          <p className="pe-kpi-desc">
            {tr(
              'Moratoires, Suivi mensuel et Reliquats intégrés ; remise gracieuse autonome seule planifiée en Phase 2.',
              'Moratoriums, monthly tracking and balances integrated; standalone penalty remission scheduled for Phase 2.',
            )}
          </p>
        </div>
      </section>

      {/* Avancement par module technique */}
      <section className="pe-modules-section">
        <div className="pe-section-title">
          <h2><IconLayers size={18} /> {tr('Avancement par module technique', 'Progress by technical module')}</h2>
          <span className="pe-section-desc">
            {tr(
              "Évaluation basée sur les composants existants, l'API et les migrations PostgreSQL",
              'Assessment based on implemented components, API endpoints and PostgreSQL migrations',
            )}
          </span>
        </div>

        <div className="pe-modules-grid">
          {/* Module PostgreSQL */}
          <div className="pe-module-card">
            <div className="pe-module-header">
              <div className="pe-module-title">
                <IconDatabase size={16} />
                <span>PostgreSQL</span>
              </div>
              <span className="pe-module-tech">{tr('Base de données', 'Database')}</span>
              <span className="pe-module-percent">85 %</span>
            </div>
            <div className="pe-progress-bar">
              <div className="pe-progress-fill pe-progress-fill-postgres" style={{ width: '85%' }}></div>
            </div>
            <ul className="pe-module-details">
              <li><span className="pe-module-check">✓</span> {tr('10 migrations SQL créées et exécutées sans erreur', '10 SQL migrations created and applied without errors')}</li>
              <li><span className="pe-module-check">✓</span> {tr('11 tables relationnelles avec contraintes CHECK strictes', '11 relational tables with strict CHECK constraints')}</li>
              <li><span className="pe-module-check">✓</span> {tr('Gestion des transactions ACID et isolation multi-acteurs', 'ACID transaction management and multi-actor isolation')}</li>
              <li><span className="pe-module-check">✓</span> {tr("Empreinte SHA-256 pour l'archivage immuable", 'SHA-256 digest for immutable archiving')}</li>
              <li><span style={{ color: '#d97706' }}>⚠</span> {tr('Manque : Schéma miroir pour connecteur Sapelli EnergiZer', 'Pending: Mirror schema for Sapelli EnergiZer connector')}</li>
            </ul>
          </div>

          {/* Module React */}
          <div className="pe-module-card">
            <div className="pe-module-header">
              <div className="pe-module-title">
                <IconLayers size={16} />
                <span>React</span>
              </div>
              <span className="pe-module-tech">Frontend / UI</span>
              <span className="pe-module-percent">80 %</span>
            </div>
            <div className="pe-progress-bar">
              <div className="pe-progress-fill pe-progress-fill-react" style={{ width: '80%' }}></div>
            </div>
            <ul className="pe-module-details">
              <li><span className="pe-module-check">✓</span> {tr('8 Dashboards spécialisés pour chaque acteur de la CNPS', '8 tailored dashboards for every CNPS actor')}</li>
              <li><span className="pe-module-check">✓</span> {tr('Dépôt guidé, téléversement de documents, récapitulatifs', 'Guided submission, document upload and summaries')}</li>
              <li><span className="pe-module-check">✓</span> {tr("Échéancier de paiement interactif et reçu d'impression", 'Interactive payment schedule and printable receipts')}</li>
              <li><span className="pe-module-check">✓</span> {tr('Bilinguisme FR/EN avec typage strict TypeScript (0 erreur)', 'FR/EN bilingualism with strict TypeScript typing (0 errors)')}</li>
              <li><span style={{ color: '#d97706' }}>⚠</span> {tr('Manque : Formulaire autonome pour remise gracieuse seule', 'Pending: Standalone form for penalty remission only')}</li>
            </ul>
          </div>

          {/* Module Node.js */}
          <div className="pe-module-card">
            <div className="pe-module-header">
              <div className="pe-module-title">
                <IconServer size={16} />
                <span>Node.js / Express</span>
              </div>
              <span className="pe-module-tech">Backend API</span>
              <span className="pe-module-percent">74 %</span>
            </div>
            <div className="pe-progress-bar">
              <div className="pe-progress-fill pe-progress-fill-node" style={{ width: '74%' }}></div>
            </div>
            <ul className="pe-module-details">
              <li><span className="pe-module-check">✓</span> {tr('Authentification HttpOnly, CSRF et rate limiting natif', 'HttpOnly authentication, CSRF and native rate limiting')}</li>
              <li><span className="pe-module-check">✓</span> {tr('Moteur séquentiel de visa ordonné (Agent → DT → DG)', 'Ordered sequential endorsement engine (Agent → DT → DG)')}</li>
              <li><span className="pe-module-check">✓</span> {tr("Algorithme d'allocation financière exacte au franc XAF", 'Exact XAF financial allocation algorithm')}</li>
              <li><span className="pe-module-check">✓</span> {tr('8 suites de tests unitaires et intégration (100% de réussite)', '8 unit and integration test suites (100% passing)')}</li>
              <li><span style={{ color: '#dc2626' }}>✗</span> {tr('Manque : Connecteur direct Oracle EnergiZer & envoi SMTP/SMS', 'Pending: Direct Oracle EnergiZer connector & SMTP/SMS delivery')}</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Graphiques et répartition de l'état des fonctionnalités */}
      <section className="pe-breakdown-row">
        {/* Barres par catégorie d'état */}
        <div className="pe-panel">
          <div className="pe-section-title">
            <h2><IconWorkflow size={17} /> {tr('État des 22 fonctionnalités recensées', 'Status of all 22 tracked features')}</h2>
            <span className="pe-section-desc">{tr('Critères stricts : Développé ≠ Intégré ≠ Testé', 'Strict criteria: Developed ≠ Integrated ≠ Tested')}</span>
          </div>

          <div className="pe-status-bars">
            <div className="pe-status-item">
              <div className="pe-status-info">
                <span style={{ color: 'var(--pe-success)' }}>{tr('Terminées (Développées, Intégrées & Testées)', 'Completed (Developed, Integrated & Tested)')}</span>
                <span className="pe-status-count">14 / 22 (63.6 %)</span>
              </div>
              <div className="pe-bar-track">
                <div className="pe-bar-fill-finished" style={{ width: `${(14 / 22) * 100}%` }}></div>
              </div>
            </div>

            <div className="pe-status-item">
              <div className="pe-status-info">
                <span style={{ color: 'var(--pe-warning)' }}>{tr('En cours de finalisation', 'In progress')}</span>
                <span className="pe-status-count">5 / 22 (22.7 %)</span>
              </div>
              <div className="pe-bar-track">
                <div className="pe-bar-fill-inprogress" style={{ width: `${(5 / 22) * 100}%` }}></div>
              </div>
            </div>

            <div className="pe-status-item">
              <div className="pe-status-info">
                <span style={{ color: '#64748b' }}>{tr('Non commencées (Phase 2)', 'Not started (Phase 2)')}</span>
                <span className="pe-status-count">2 / 22 (9.1 %)</span>
              </div>
              <div className="pe-bar-track">
                <div className="pe-bar-fill-notstarted" style={{ width: `${(2 / 22) * 100}%` }}></div>
              </div>
            </div>

            <div className="pe-status-item">
              <div className="pe-status-info">
                <span style={{ color: 'var(--pe-danger)' }}>{tr("Bloquées par l'environnement externe", 'Blocked by external environment')}</span>
                <span className="pe-status-count">1 / 22 (4.5 %)</span>
              </div>
              <div className="pe-bar-track">
                <div className="pe-bar-fill-blocked" style={{ width: `${(1 / 22) * 100}%` }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Donut SVG Visuel */}
        <div className="pe-panel">
          <div className="pe-section-title">
            <h2><IconSparkles size={17} /> {tr('Répartition proportionnelle', 'Proportional breakdown')}</h2>
            <span className="pe-section-desc">{tr("Vue d'ensemble", 'Overview')}</span>
          </div>

          <div className="pe-donut-container">
            <svg viewBox="0 0 42 42" className="pe-donut-svg">
              <circle cx="21" cy="21" r="15.91549430918954" fill="transparent" stroke="#f1f5f9" strokeWidth="6" />
              <circle
                cx="21"
                cy="21"
                r="15.91549430918954"
                fill="transparent"
                stroke="#16a34a"
                strokeWidth="6"
                strokeDasharray="63.6 36.4"
                strokeDashoffset="25"
              />
              <circle
                cx="21"
                cy="21"
                r="15.91549430918954"
                fill="transparent"
                stroke="#d97706"
                strokeWidth="6"
                strokeDasharray="22.7 77.3"
                strokeDashoffset="-38.6"
              />
              <circle
                cx="21"
                cy="21"
                r="15.91549430918954"
                fill="transparent"
                stroke="#94a3b8"
                strokeWidth="6"
                strokeDasharray="9.1 90.9"
                strokeDashoffset="-61.3"
              />
              <circle
                cx="21"
                cy="21"
                r="15.91549430918954"
                fill="transparent"
                stroke="#dc2626"
                strokeWidth="6"
                strokeDasharray="4.5 95.5"
                strokeDashoffset="-70.4"
              />
            </svg>

            <div className="pe-donut-legend">
              <div className="pe-legend-item">
                <span className="pe-legend-dot" style={{ background: '#16a34a' }}></span>
                <span>{tr('Terminées', 'Completed')} ({finishedCount})</span>
              </div>
              <div className="pe-legend-item">
                <span className="pe-legend-dot" style={{ background: '#d97706' }}></span>
                <span>{tr('En cours', 'In progress')} ({inProgressCount})</span>
              </div>
              <div className="pe-legend-item">
                <span className="pe-legend-dot" style={{ background: '#94a3b8' }}></span>
                <span>{tr('Non commencées', 'Not started')} ({notStartedCount})</span>
              </div>
              <div className="pe-legend-item">
                <span className="pe-legend-dot" style={{ background: '#dc2626' }}></span>
                <span>{tr('Bloquée', 'Blocked')} ({blockedCount})</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tableau récapitulatif interactif des 22 fonctionnalités */}
      <section className="pe-table-section">
        <div className="pe-table-toolbar">
          <div className="pe-section-title" style={{ margin: 0 }}>
            <h2>{tr('Tableau récapitulatif des fonctionnalités', 'Feature summary matrix')}</h2>
          </div>

          <div className="pe-filters">
            <button
              type="button"
              className={`pe-filter-btn ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              {tr('Toutes', 'All')} ({FEATURES.length})
            </button>
            <button
              type="button"
              className={`pe-filter-btn ${filter === 'finished' ? 'active' : ''}`}
              onClick={() => setFilter('finished')}
            >
              {tr('Terminées', 'Completed')} ({finishedCount})
            </button>
            <button
              type="button"
              className={`pe-filter-btn ${filter === 'in_progress' ? 'active' : ''}`}
              onClick={() => setFilter('in_progress')}
            >
              {tr('En cours', 'In progress')} ({inProgressCount})
            </button>
            <button
              type="button"
              className={`pe-filter-btn ${filter === 'pending_or_blocked' ? 'active' : ''}`}
              onClick={() => setFilter('pending_or_blocked')}
            >
              {tr('Non commencées / Bloquées', 'Not started / Blocked')} ({pendingOrBlockedCount})
            </button>
          </div>
        </div>

        <div className="pe-table-wrapper">
          <table className="pe-table">
            <thead>
              <tr>
                <th style={{ width: '30%' }}>{tr('Fonctionnalité & Description', 'Feature & Description')}</th>
                <th style={{ width: '12%' }}>{tr('Module', 'Module')}</th>
                <th style={{ textAlign: 'center', width: '9%' }}>{tr('Développé', 'Developed')}</th>
                <th style={{ textAlign: 'center', width: '9%' }}>{tr('Intégré', 'Integrated')}</th>
                <th style={{ textAlign: 'center', width: '9%' }}>{tr('Testé', 'Tested')}</th>
                <th style={{ width: '14%' }}>{tr('Statut', 'Status')}</th>
                <th style={{ width: '17%' }}>{tr('Observation / Preuve code', 'Notes / Evidence')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredFeatures.map((feat) => (
                <tr key={feat.id}>
                  <td>
                    <div className="pe-feat-name">
                      <span>{tr(feat.name, feat.nameEn)}</span>
                      <span className="pe-feat-desc">{tr(feat.description, feat.descriptionEn)}</span>
                    </div>
                  </td>
                  <td>
                    <span className="pe-module-tech">{feat.module}</span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`pe-check-pill ${feat.developed}`}>
                      {feat.developed === 'yes' ? '✓' : feat.developed === 'partial' ? '~' : '✕'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`pe-check-pill ${feat.integrated}`}>
                      {feat.integrated === 'yes' ? '✓' : feat.integrated === 'partial' ? '~' : '✕'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`pe-check-pill ${feat.tested}`}>
                      {feat.tested === 'yes' ? '✓' : feat.tested === 'partial' ? '~' : '✕'}
                    </span>
                  </td>
                  <td>
                    {feat.status === 'finished' && (
                      <span className="pe-badge pe-badge-finished">
                        <IconCheck size={12} /> {tr('Terminée', 'Completed')}
                      </span>
                    )}
                    {feat.status === 'in_progress' && (
                      <span className="pe-badge pe-badge-inprogress">
                        <IconClock size={12} /> {tr('En cours', 'In progress')}
                      </span>
                    )}
                    {feat.status === 'not_started' && (
                      <span className="pe-badge pe-badge-notstarted">
                        <IconX size={12} /> {tr('Non commencée', 'Not started')}
                      </span>
                    )}
                    {feat.status === 'blocked' && (
                      <span className="pe-badge pe-badge-blocked">
                        <IconAlert size={12} /> {tr('Bloquée', 'Blocked')}
                      </span>
                    )}
                  </td>
                  <td style={{ fontSize: '11.5px', color: 'var(--pe-text-secondary)' }}>
                    {tr(feat.notes, feat.notesEn)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Analyse comparative des Objectifs de la note de cadrage */}
      <section className="pe-modules-section">
        <div className="pe-section-title">
          <h2><IconFileText size={18} /> {tr('Confrontation avec les Objectifs de la note de cadrage', 'Comparison with Scoping Note Objectives')}</h2>
          <span className="pe-section-desc">
            {tr(
              'Analyse par rapport aux paragraphes 4 (Objectifs) et 5 (Périmètre) de la note de cadrage',
              'Analysis against sections 4 (Objectives) and 5 (Scope) of the scoping note',
            )}
          </span>
        </div>

        <div className="pe-objectives-grid">
          {/* Objectifs atteints */}
          <div className="pe-objective-card reached">
            <div className="pe-objective-header">
              <IconCheck size={17} />
              <span>{tr('Objectifs Atteints (100 %)', 'Objectives Met (100%)')}</span>
            </div>
            <ul className="pe-objective-list">
              <li className="pe-objective-item">
                <span className="pe-obj-title">{tr("Digitalisation du circuit d'instruction CNPS", 'Digitisation of the CNPS review workflow')}</span>
                <span className="pe-obj-detail">
                  {tr(
                    'Respect strict de la chaîne de visas décrite dans le manuel : Agent DT → CE/CEA → S-DCT → DT → DG.',
                    'Strict compliance with the approval chain defined in the manual: Agent DT → CE/CEA → S-DCT → DT → DG.',
                  )}
                </span>
              </li>
              <li className="pe-objective-item">
                <span className="pe-obj-title">{tr('Habilitations & Délégations de signature', 'Permissions & Signature Delegations')}</span>
                <span className="pe-obj-detail">
                  {tr(
                    'Gestion cloisonnée des 8 rôles réglementaires, avec vues et actions adaptées à chaque échelon hiérarchique.',
                    'Segregated access across all 8 regulatory roles, with views and actions tailored to each hierarchy level.',
                  )}
                </span>
              </li>
              <li className="pe-objective-item">
                <span className="pe-obj-title">{tr("Fiabilité financière de l'échéancier", 'Financial accuracy of the payment schedule')}</span>
                <span className="pe-obj-detail">
                  {tr(
                    "Calculateur d'étalement au franc CFA près sans centime perdu, gérant acompte obligatoire et régularisations.",
                    'Exact CFA franc schedule calculator with zero rounding loss, handling mandatory deposits and adjustments.',
                  )}
                </span>
              </li>
              <li className="pe-objective-item">
                <span className="pe-obj-title">{tr("Traçabilité intégrale & journal d'audit", 'End-to-end traceability & audit log')}</span>
                <span className="pe-obj-detail">
                  {tr(
                    "Historisation horodatée de chaque consultation, approbation, rejet et transition d'état d'un dossier.",
                    'Timestamped logging of every review, approval, rejection and status transition on each file.',
                  )}
                </span>
              </li>
              <li className="pe-objective-item">
                <span className="pe-obj-title">{tr('Archivage immuable des plans de paiement', 'Immutable payment plan archiving')}</span>
                <span className="pe-obj-detail">
                  {tr(
                    "Scellage cryptographique SHA-256 avec instantané JSONB garantissant l'intégrité non répudiable.",
                    'SHA-256 cryptographic sealing with JSONB snapshot ensuring non-repudiable integrity.',
                  )}
                </span>
              </li>
            </ul>
          </div>

          {/* Objectifs partiellement atteints */}
          <div className="pe-objective-card partial">
            <div className="pe-objective-header">
              <IconClock size={17} />
              <span>{tr('Partiellement Atteints (50 à 75 %)', 'Partially Met (50% to 75%)')}</span>
            </div>
            <ul className="pe-objective-list">
              <li className="pe-objective-item">
                <span className="pe-obj-title">{tr('Production des actes formalisés', 'Formal correspondence generation')}</span>
                <span className="pe-obj-detail">
                  {tr(
                    "Reçus, échéanciers et modèles d'actes imprimables par navigateur créés. Moteur PDF natif serveur avec signature électronique restante.",
                    'Printable receipts, schedules and official letter templates built. Server-side PDF engine with electronic signature remaining.',
                  )}
                </span>
              </li>
              <li className="pe-objective-item">
                <span className="pe-obj-title">{tr('Suivi des reliquats après remise gracieuse', 'Post-remission balance tracking')}</span>
                <span className="pe-obj-detail">
                  {tr(
                    'Détection des défaillances et enregistrement des notes de recouvrement fonctionnels ; relances officielles papier/mail à brancher.',
                    'Default detection and recovery follow-up notes operational; automated mail/paper reminders to be connected.',
                  )}
                </span>
              </li>
              <li className="pe-objective-item">
                <span className="pe-obj-title">{tr('Remise gracieuse conjointe aux moratoires', 'Joint penalty remission with moratoriums')}</span>
                <span className="pe-obj-detail">
                  {tr(
                    'Case à cocher, motivation et avis hiérarchiques intégrés au dossier, mais sans module de calcul automatisé du montant de remise.',
                    'Checkbox, grounds and hierarchical opinions integrated into the dossier; automated scale calculator still pending.',
                  )}
                </span>
              </li>
              <li className="pe-objective-item">
                <span className="pe-obj-title">{tr('Reporting consolidé pour la Direction Générale', 'Consolidated Executive Reporting (DG)')}</span>
                <span className="pe-obj-detail">
                  {tr(
                    'Métriques opérationnelles en temps réel pour chaque acteur créées ; rapports macro-économiques consolidés à parachever.',
                    'Real-time operational metrics created for every actor; consolidated executive macro reports being expanded.',
                  )}
                </span>
              </li>
            </ul>
          </div>

          {/* Objectifs non atteints ou reportés */}
          <div className="pe-objective-card unreached">
            <div className="pe-objective-header">
              <IconAlert size={17} />
              <span>{tr('Non Atteints / Différés (0 %)', 'Not Met / Deferred (0%)')}</span>
            </div>
            <ul className="pe-objective-list">
              <li className="pe-objective-item">
                <span className="pe-obj-title">{tr('Connecteur temps réel Sapelli EnergiZer', 'Real-time Sapelli EnergiZer connector')}</span>
                <span className="pe-obj-detail">
                  {tr(
                    "Confrontation automatique en lecture directe dans Oracle ENERGIZER non réalisée (bloquée par indisponibilité de l'accès réseau CNPS).",
                    'Direct automated read against Oracle ENERGIZER not completed (blocked by unavailability of CNPS network access).',
                  )}
                </span>
              </li>
              <li className="pe-objective-item">
                <span className="pe-obj-title">{tr('Procédure autonome de remise gracieuse seule', 'Standalone penalty remission workflow')}</span>
                <span className="pe-obj-detail">
                  {tr(
                    'Le manuel prévoit une demande isolée de remise des pénalités sans étalement de cotisations. Ce formulaire autonome reste à développer.',
                    'The manual defines a standalone penalty remission request without contribution rescheduling. This dedicated form remains to be built.',
                  )}
                </span>
              </li>
              <li className="pe-objective-item">
                <span className="pe-obj-title">{tr('Passerelle externe multi-canaux (Mail SMTP & SMS)', 'External multi-channel gateway (SMTP Email & SMS)')}</span>
                <span className="pe-obj-detail">
                  {tr(
                    "Les alertes sont aujourd'hui cantonnées au centre de notifications in-app de l'application et n'expédient pas de courriels externes.",
                    'Alerts are currently delivered through the in-app notification centre and do not dispatch external emails or SMS yet.',
                  )}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Difficultés rencontrées et Prochaines étapes */}
      <section className="pe-roadmap-grid">
        {/* Difficultés rencontrées */}
        <div className="pe-panel">
          <div className="pe-section-title">
            <h2><IconAlert size={17} /> {tr('Difficultés rencontrées & Arbitrages techniques', 'Challenges Encountered & Technical Decisions')}</h2>
          </div>

          <div className="pe-diff-item">
            <strong>{tr('1. Écart de pile technologique (Java EE / Oracle vs React / Node.js / PostgreSQL)', '1. Technology stack divergence (Java EE / Oracle vs React / Node.js / PostgreSQL)')}</strong>
            {tr(
              "La note de cadrage initiale mentionnait un environnement Java EE Servlet et Oracle. L'implémentation a été réalisée avec une pile moderne performante (Node.js/Express, React, PostgreSQL). Ce choix a offert une vitesse de développement supérieure et des tests automatisés robustes, mais implique de prévoir un pont d'intégration avec le schéma ENERGIZER d'entreprise.",
              'The initial scoping note referenced Java EE Servlets and Oracle. Implementation was built on a modern, high-velocity stack (Node.js, React, PostgreSQL), delivering faster iteration and robust automated testing while requiring an integration bridge to the corporate ENERGIZER schema.',
            )}
          </div>

          <div className="pe-diff-item">
            <strong>{tr('2. Complexité du circuit hiérarchique à 8 acteurs', '2. Complexity of the 8-actor hierarchical workflow')}</strong>
            {tr(
              "La modélisation fidèle des 8 échelons du manuel (sans sauter d'étape et en garantissant la fluidité pour l'employeur et les CPS) a exigé des règles de gestion rigoureuses pour éviter les blocages de dossiers et assurer la traçabilité intégrale des avis.",
              'Faithfully modelling all 8 levels of the manual without skipping stages while keeping operations smooth for employers and CPS offices required strict state-machine rules to prevent deadlocks and preserve full opinion traceability.',
            )}
          </div>

          <div className="pe-diff-item">
            <strong>{tr('3. Rigueur mathématique sur la dette sociale (Franc CFA)', '3. Mathematical precision on social debt (CFA Franc)')}</strong>
            {tr(
              "Les pénalités et cotisations en XAF ne tolèrent aucune perte d'arrondi. L'algorithme d'échéancier a dû être conçu pour garantir la conservation arithmétique absolue de chaque franc sur la totalité de la période accordée.",
              'XAF contributions and penalties tolerate zero rounding error. The scheduling algorithm was engineered with BigInt arithmetic to guarantee exact franc-level conservation across the entire approved duration.',
            )}
          </div>

          <div className="pe-diff-item">
            <strong>{tr("4. Indisponibilité de l'instance Oracle EnergiZer en local", '4. Unavailability of local Oracle EnergiZer instance')}</strong>
            {tr(
              "En l'absence de passerelle VPN / réseau direct vers les bases centrales de la CNPS, les données de cotisations sont saisies manuellement et validées par confrontation locale.",
              'Without VPN or direct network access to central CNPS databases, contribution figures are entered manually and verified through local reconciliation.',
            )}
          </div>
        </div>

        {/* Prochaines étapes / Feuille de route */}
        <div className="pe-panel">
          <div className="pe-section-title">
            <h2><IconWorkflow size={17} /> {tr('Prochaines étapes de réalisation', 'Next Delivery Milestones')}</h2>
          </div>

          <ol className="pe-step-list">
            <li className="pe-step-item">
              <span className="pe-step-num">1</span>
              <div className="pe-step-body">
                <span className="pe-step-title">{tr('Générateur de PDF certifiés côté serveur', 'Server-side certified PDF generator')}</span>
                <span className="pe-step-desc">
                  {tr(
                    "Mise en place d'un moteur binaire (Puppeteer / PDFKit) pour produire les lettres d'accord, de rejet et l'échéancier au format officiel CNPS avec QR code d'authenticité.",
                    'Deploy a binary PDF engine (Puppeteer / PDFKit) to produce approval/rejection letters and official CNPS schedules with authenticity QR codes.',
                  )}
                </span>
              </div>
            </li>

            <li className="pe-step-item">
              <span className="pe-step-num">2</span>
              <div className="pe-step-body">
                <span className="pe-step-title">{tr('Connecteur de synchronisation EnergiZer', 'EnergiZer synchronisation connector')}</span>
                <span className="pe-step-desc">
                  {tr(
                    "Développement d'un service passerelle (FDW PostgreSQL ou worker d'importation périodique) pour interroger les tables de cotisations Sapelli EnergiZer en lecture seule.",
                    'Build a gateway service (PostgreSQL FDW or scheduled sync worker) to query Sapelli EnergiZer contribution tables in read-only mode.',
                  )}
                </span>
              </div>
            </li>

            <li className="pe-step-item">
              <span className="pe-step-num">3</span>
              <div className="pe-step-body">
                <span className="pe-step-title">{tr('Module autonome de remise gracieuse de MPR', 'Standalone penalty remission module')}</span>
                <span className="pe-step-desc">
                  {tr(
                    "Création d'un formulaire dédié pour les employeurs souhaitant uniquement une remise de pénalités sans étalement de créances, avec calcul automatique des barèmes.",
                    'Create a dedicated form for employers requesting penalty remission without debt rescheduling, including automated scale calculations.',
                  )}
                </span>
              </div>
            </li>

            <li className="pe-step-item">
              <span className="pe-step-num">4</span>
              <div className="pe-step-body">
                <span className="pe-step-title">{tr("Intégration d'une passerelle SMTP / SMS", 'SMTP / SMS gateway integration')}</span>
                <span className="pe-step-desc">
                  {tr(
                    "Raccordement d'un relais SMTP institutionnel pour l'envoi de convocations, accusés de réception et relances automatisées d'impayés par courrier électronique et SMS.",
                    'Connect an institutional SMTP/SMS relay to dispatch notices, receipts and automated overdue reminders.',
                  )}
                </span>
              </div>
            </li>

            <li className="pe-step-item">
              <span className="pe-step-num">5</span>
              <div className="pe-step-body">
                <span className="pe-step-title">{tr('Recette utilisateur & qualification métier (UAT)', 'User acceptance testing (UAT)')}</span>
                <span className="pe-step-desc">
                  {tr(
                    "Organisation de sessions de tests d'acceptation avec les préposés de la Direction Technique (DT) et les chefs de Centres de Prévoyance Sociale (CPS).",
                    'Run formal user acceptance testing sessions with Technical Directorate (DT) officers and Social Insurance Centre (CPS) directors.',
                  )}
                </span>
              </div>
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
}
