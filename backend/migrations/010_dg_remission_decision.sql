-- Formal DG remission decision fields & reliquat tracking (Note de cadrage §2.2, §2.3, §4.2)
ALTER TABLE request_approvals
  ADD COLUMN IF NOT EXISTS decision_number TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS remission_rate_pct INTEGER CHECK (remission_rate_pct IS NULL OR remission_rate_pct BETWEEN 1 AND 100),
  ADD COLUMN IF NOT EXISTS remission_amount_xaf BIGINT CHECK (remission_amount_xaf IS NULL OR remission_amount_xaf BETWEEN 0 AND 9007199254740991),
  ADD COLUMN IF NOT EXISTS reliquat_amount_xaf BIGINT CHECK (reliquat_amount_xaf IS NULL OR reliquat_amount_xaf BETWEEN 0 AND 9007199254740991),
  ADD COLUMN IF NOT EXISTS reliquat_deadline DATE;

CREATE SEQUENCE IF NOT EXISTS dg_decision_seq;

-- Extend correspondence templates to support the distinct DG Remission Decision document
ALTER TABLE correspondence_templates DROP CONSTRAINT IF EXISTS correspondence_templates_code_check;
ALTER TABLE correspondence_templates
  ADD CONSTRAINT correspondence_templates_code_check
  CHECK (code IN ('approval', 'rejection', 'reminder', 'remission_decision'));

INSERT INTO correspondence_templates (code, title, body)
VALUES (
  'remission_decision',
  'Décision de remise gracieuse des majorations et pénalités de retard (MPR)',
  'RÉPUBLIQUE DU CAMEROUN — CAISSE NATIONALE DE PRÉVOYANCE SOCIALE (CNPS)
DIRECTION GÉNÉRALE

DÉCISION N° {{decisionNumber}} DU {{date}}
PORTANT REMISE GRACIEUSE DES MAJORATIONS ET PÉNALITÉS DE RETARD

Vu le cadre réglementaire applicable : {{legalReference}}.
Vu la demande référencée {{reference}} introduite par l''employeur {{employer}} (N° CNPS : {{cnpsNumber}}).
Vu la note technique validée par la Direction Technique.

ARTICLE 1er : Il est accordé à l''employeur {{employer}} une remise gracieuse sur les majorations et pénalités de retard au taux de {{remissionRate}}, correspondant à un montant remis de {{remissionAmount}}.
Motifs de la décision : {{grounds}}
Motifs spécifiques de la remise : {{remissionRationale}}

ARTICLE 2 : Le bénéfice de la présente remise gracieuse est subordonné au règlement intégral du reliquat de {{reliquatAmount}} au plus tard le {{reliquatDeadline}}. À défaut de règlement dans le délai imparti, la remise devient caduque de plein droit.

ARTICLE 3 : La Direction Technique et le Centre de Prévoyance Sociale de rattachement sont chargés, chacun en ce qui le concerne, de l''exécution et du suivi de la présente décision.

Signataire : {{signer}} — Direction Générale CNPS'
)
ON CONFLICT (code) DO NOTHING;
