import type { RequestStatus } from '../../types/domain';

/**
 * Shared types, CNPS regulatory references (Note de cadrage §2.3) and
 * formatting utilities for the Directeur Général (DG) workspace pages.
 */

export interface DGApprovalStep {
  position: number;
  role: string;
  label?: string;
  actorName: string;
  opinion: string;
  legalReference?: string;
  status: 'approved' | 'pending' | 'rejected';
}

export interface DGRequestRow {
  id: string;
  reference: string;
  status: RequestStatus;
  employerName: string;
  cnpsNumber?: string | null;
  debtAmount: string | null;
  months: number | null;
  route: string | null;
  submittedAt: string | null;
  decidedAt?: string | null;
  daysInQueue: number;
  priority: 'high' | 'medium' | 'low';
  currentPosition: number;
  totalPositions: number;
  version: number;
  isRemissionRequest: boolean;
  dtValidation: string;
  approvalChain: DGApprovalStep[];
  remissionGranted: boolean;
  decisionNumber: string;
  legalReference: string;
  remissionRatePct: number | null;
  remissionAmountXaf: string | null;
  reliquatAmountXaf: string | null;
  reliquatDeadline: string | null;
  remissionRationale: string;
  planState: string | null;
  planPrincipal: string | null;
  totalPaid: string;
}

export interface DGDashboardData {
  awaitingDecision: number;
  returned: number;
  approvedThisMonth: number;
  averageDecisionTime: string;
  remissionRequests: number;
  totalSubmitted: number;
  totalApproved: number;
  totalRejected: number;
  approvalRate: number | null;
  validatedPlans: number;
  completedPlans: number;
  overduePlans: number;
  executionRate: number | null;
  totalScheduledXaf: string;
  totalRecoveredXaf: string;
  recoveryRate: number | null;
  remissionsGranted: number;
  remittedTotalXaf: string;
  reliquatTotalXaf: string;
  reliquatRecoveredXaf: string;
  overdueReliquats: number;
  statusBreakdown: { status: RequestStatus; count: number }[];
  byRoute: { route: string; count: number }[];
  byCentre: {
    id: string;
    code: string;
    name: string;
    requests: number;
    approved: number;
    scheduled_xaf: string;
    recovered_xaf: string;
  }[];
}

/**
 * Cadre réglementaire de référence CNPS (Note de cadrage §2.3).
 * Permet au DG de sélectionner en 1 clic le fondement juridique opposable.
 */
export const CNPS_LEGAL_TEXTS = [
  {
    code: 'decret-2015',
    shortLabel: 'Décret n° 2015/2517/PM (16 juil. 2015)',
    fullText: 'Décret n° 2015/2517/PM du 16 juillet 2015 fixant les modalités d’application de la loi n° 017/2001 (recouvrement des créances sociales)',
  },
  {
    code: 'ns-moratoire-2024',
    shortLabel: 'Note de service n° 15/24 (22 avr. 2024)',
    fullText: 'Note de service n° 15/24/DG/CSP/DT/CNPS du 22 avril 2024 portant politique d’octroi de moratoire sur les créances de cotisations sociales',
  },
  {
    code: 'ns-remise-2023',
    shortLabel: 'Note de service n° 16 (24 avr. 2023)',
    fullText: 'Note de service n° 16/DG/CSP/CNPS du 24 avril 2023 portant politique d’octroi des remises gracieuses des majorations de retard',
  },
  {
    code: 'ns-delegation-2021',
    shortLabel: 'Note de service n° 14/20 (02 avr. 2021)',
    fullText: 'Note de service n° 14/20/CNPS/DG/DAJC/SCX du 02 avril 2021 portant délégation de signature aux chefs de CPS et Directeurs Régionaux',
  },
  {
    code: 'lettre-2022',
    shortLabel: 'Lettre n° 1134/22 (1er mars 2022)',
    fullText: 'Lettre n° 1134/22/CNPS/DG/DT/SCDT du 1er mars 2022 relative aux conditions d’octroi des moratoires et remises gracieuses',
  },
] as const;

function activeLocale(): string {
  return typeof document !== 'undefined' && document.documentElement.lang === 'en'
    ? 'en-GB'
    : 'fr-FR';
}

export function formatXaf(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const num = Number(value);
  if (!Number.isFinite(num)) return `${value} XAF`;
  return `${num.toLocaleString(activeLocale())} XAF`;
}

export function formatShortDate(value: string | null | undefined): string {
  if (!value) return '—';
  const parsed = new Date(value.length === 10 ? `${value}T00:00:00Z` : value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString(activeLocale(), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function percentOf(part: string | number | null | undefined, total: string | number | null | undefined): number {
  const p = Number(part || 0);
  const t = Number(total || 0);
  if (!Number.isFinite(p) || !Number.isFinite(t) || t <= 0) return 0;
  return Math.min(100, Math.round((p / t) * 100));
}

export function isDateOverdue(isoDate: string | null | undefined): boolean {
  if (!isoDate) return false;
  const target = new Date(isoDate.length === 10 ? `${isoDate}T23:59:59Z` : isoDate);
  return !Number.isNaN(target.getTime()) && target.getTime() < Date.now();
}
