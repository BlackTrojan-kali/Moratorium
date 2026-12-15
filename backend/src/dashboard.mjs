import { currentUser, fail } from './auth.mjs';
import { scope } from './requests.mjs';

const integer = value => Number.parseInt(value || '0', 10);
async function approvalMetrics(db, user) {
  const row = (await db.query(`SELECT
    COUNT(*) FILTER (
      WHERE approved_at IS NULL
        AND EXISTS (SELECT 1 FROM moratorium_requests r WHERE r.id=request_approvals.request_id AND r.status='Recommended')
        AND position = (SELECT MIN(a2.position) FROM request_approvals a2 WHERE a2.request_id=request_approvals.request_id AND a2.approved_at IS NULL)
    ) pending,
    COUNT(*) FILTER (WHERE approved_at>=date_trunc('month',CURRENT_DATE)) completed
    FROM request_approvals WHERE user_id=$1`, [user.id])).rows[0];
  return { pending: integer(row.pending), completed: integer(row.completed) };
}

export async function dashboardRoute({ db, req, send }) {
  if (req.method !== 'GET') fail(405, 'Method not allowed.');
  const user = await currentUser(db, req);
  const url = new URL(req.url, 'http://localhost');
  const requestedRole = url.searchParams.get('role');
  const view = url.searchParams.get('view');
  if (requestedRole && requestedRole !== user.role) fail(403, 'Dashboard access denied.');

  if (user.role === 'employer' && view === 'actions') {
    const rows = (await db.query(`SELECT id,reference,COALESCE(review_note,'Update and resubmit your request.') action,(updated_at+INTERVAL '7 days') deadline FROM moratorium_requests WHERE employer_id=$1 AND status='Action required' ORDER BY updated_at DESC LIMIT 20`, [user.employer_id])).rows;
    return send(200, { items: rows });
  }
  if (user.role === 'employer' && view === 'instalments') {
    const rows = (await db.query(`SELECT r.id,r.reference,pi.amount_xaf amount,pi.due_date "dueDate" FROM payment_instalments pi JOIN payment_plans pp ON pp.id=pi.plan_id JOIN moratorium_requests r ON r.id=pp.id WHERE r.employer_id=$1 AND pp.state IN ('Active','Overdue') AND pi.due_date>=CURRENT_DATE ORDER BY pi.due_date LIMIT 20`, [user.employer_id])).rows;
    return send(200, { items: rows });
  }
  if (user.role === 'cps' && view === 'deposits') {
    const rows = (await db.query(`SELECT r.id,r.reference,e.name "employerName",COALESCE((r.form->>'advanceAmount')::numeric,0)::text "depositAmount",r.submitted_at "submittedAt" FROM moratorium_requests r JOIN employers e ON e.id=r.employer_id WHERE r.status IN ('Under review','Recommended') AND r.submitted_at IS NOT NULL AND r.deposit_amount_xaf IS NULL AND EXISTS (SELECT 1 FROM request_documents d WHERE d.request_id=r.id AND d.removed_at IS NULL AND d.kind='deposit_proof') ORDER BY r.submitted_at LIMIT 50`)).rows;
    return send(200, { items: rows });
  }
  if (view) fail(404, 'Dashboard view not found.');

  if (user.role === 'employer') {
    const s=scope(user); const row=(await db.query(`SELECT COUNT(*) total,COUNT(*) FILTER (WHERE status='Under review') under_review,COUNT(*) FILTER (WHERE status='Action required') action_required FROM moratorium_requests r WHERE ${s.sql}`,s.args)).rows[0];
    const next=(await db.query(`SELECT pi.amount_xaf, pi.due_date::text AS "dueDate", pi.position, pp.id AS "planId", r.reference FROM payment_instalments pi JOIN payment_plans pp ON pp.id=pi.plan_id JOIN moratorium_requests r ON r.id=pp.id WHERE r.employer_id=$1 AND pp.state IN ('Active','Overdue') AND pi.due_date>=CURRENT_DATE ORDER BY pi.due_date LIMIT 1`,[user.employer_id])).rows[0];
    const activePlan=(await db.query(`SELECT pp.id, pp.state, pp.principal_xaf AS scheduled, r.reference, COALESCE((SELECT sum(amount_xaf) FROM observed_payments o WHERE o.plan_id=pp.id AND o.reversed_at IS NULL), 0)::text AS paid FROM payment_plans pp JOIN moratorium_requests r ON r.id=pp.id WHERE r.employer_id=$1 ORDER BY pp.created_at DESC LIMIT 1`,[user.employer_id])).rows[0]||null;
    const notifications=(await db.query('SELECT id, message, created_at, read_at FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 5',[user.id])).rows;
    return send(200,{totalRequests:integer(row.total),underReview:integer(row.under_review),actionRequired:integer(row.action_required),nextAmountDue:next?.amount_xaf||null,nextInstalment:next?{amount:next.amount_xaf,dueDate:next.dueDate,position:next.position,planId:next.planId,reference:next.reference}:null,activePlan,notifications});
  }
  if (user.role === 'agent_dt') {
    const row=(await db.query(`SELECT COUNT(*) FILTER (WHERE processor_id=$1 AND status='Under review') assigned,COUNT(*) FILTER (WHERE processor_id IS NULL AND status='Under review') unassigned,COUNT(*) FILTER (WHERE status='Action required') awaiting,COUNT(*) FILTER (WHERE status='Under review' AND COALESCE(submitted_at,created_at)<NOW()-INTERVAL '7 days') old, ROUND(AVG(EXTRACT(EPOCH FROM (updated_at - submitted_at))/86400.0) FILTER (WHERE processor_id=$1 AND submitted_at IS NOT NULL AND status<>'Under review')::numeric,1) avg_days FROM moratorium_requests`,[user.id])).rows[0];
    return send(200,{assignedToMe:integer(row.assigned),unassigned:integer(row.unassigned),awaitingEmployer:integer(row.awaiting),over7Days:integer(row.old),averageProcessingTime:row.avg_days!==null?`${row.avg_days} j`:'—'});
  }
  if (['ce_cea','s_dct','dt','dg'].includes(user.role)) {
    const m=await approvalMetrics(db,user);
    const returned=integer((await db.query("SELECT COUNT(*) count FROM request_events WHERE action='return' AND created_at>=date_trunc('month',CURRENT_DATE)")).rows[0].count);
    const stageAvgRow=(await db.query(`SELECT ROUND(AVG(EXTRACT(EPOCH FROM (a.approved_at - r.submitted_at))/86400.0)::numeric,1) AS avg_days FROM request_approvals a JOIN moratorium_requests r ON r.id=a.request_id WHERE a.user_id=$1 AND a.approved_at IS NOT NULL AND r.submitted_at IS NOT NULL`,[user.id])).rows[0];
    const stageAvg=stageAvgRow.avg_days!==null?`${stageAvgRow.avg_days} j`:'—';
    if(user.role==='ce_cea'){
      const pendingCPSInput=integer((await db.query(`SELECT COUNT(*) count FROM moratorium_requests r WHERE r.status='Recommended' AND (SELECT user_id FROM request_approvals WHERE request_id=r.id AND approved_at IS NULL ORDER BY position LIMIT 1)=$1 AND NOT EXISTS (SELECT 1 FROM request_documents d WHERE d.request_id=r.id AND d.removed_at IS NULL AND d.kind='cps_opinion')`,[user.id])).rows[0].count);
      return send(200,{awaitingDecision:m.pending,returned,approvedThisMonth:m.completed,averageDecisionTime:stageAvg,pendingCPSInput});
    }
    if(user.role==='s_dct')return send(200,{awaitingEndorsement:m.pending,returned,endorsedThisMonth:m.completed,averageReviewTime:stageAvg,pendingLetters:m.pending});
    if(user.role==='dt'){
      const remissionDrafts=integer((await db.query(`SELECT COUNT(*) count FROM moratorium_requests r WHERE r.status='Recommended' AND r.form->>'remissionRequested'='true' AND (SELECT user_id FROM request_approvals WHERE request_id=r.id AND approved_at IS NULL ORDER BY position LIMIT 1)=$1`,[user.id])).rows[0].count);
      const cnpsSummary=(await db.query(`SELECT COUNT(*) FILTER (WHERE status<>'Draft')::int AS total_submitted, COUNT(*) FILTER (WHERE status IN ('Approved','Active','Completed','Overdue'))::int AS total_approved, COUNT(*) FILTER (WHERE status='Rejected')::int AS total_rejected FROM moratorium_requests`)).rows[0];
      const decided=cnpsSummary.total_approved+cnpsSummary.total_rejected;
      const approvalRate=decided>0?Math.round((cnpsSummary.total_approved/decided)*1000)/10:null;
      return send(200,{awaitingValidation:m.pending,lettersToSign:m.pending,remissionDrafts,validatedThisMonth:m.completed,averageValidationTime:stageAvg,totalSubmitted:cnpsSummary.total_submitted,approvalRate});
    }

    // DG consolidated executive dashboard (Note de cadrage §4.2 & §4.3 — ≥5 KPIs across CNPS)
    const pendingRemissions = integer((await db.query(
      `SELECT COUNT(*) AS count
         FROM moratorium_requests r
        WHERE r.status = 'Recommended'
          AND r.form->>'remissionRequested' = 'true'
          AND (SELECT a.user_id FROM request_approvals a WHERE a.request_id = r.id AND a.approved_at IS NULL ORDER BY a.position LIMIT 1) = $1`,
      [user.id],
    )).rows[0].count);

    const avgRow = (await db.query(
      `SELECT ROUND(AVG(EXTRACT(EPOCH FROM (decided_at - submitted_at)) / 86400.0)::numeric, 1) AS avg_days
         FROM moratorium_requests
        WHERE submitted_at IS NOT NULL AND decided_at IS NOT NULL`,
    )).rows[0];
    const averageDecisionTime = avgRow.avg_days !== null ? `${avgRow.avg_days} j` : '—';

    const cnpsCounts = (await db.query(
      `SELECT
         COUNT(*) FILTER (WHERE status <> 'Draft')::int AS total_submitted,
         COUNT(*) FILTER (WHERE status IN ('Approved','Active','Completed','Overdue'))::int AS total_approved,
         COUNT(*) FILTER (WHERE status = 'Rejected')::int AS total_rejected
       FROM moratorium_requests`,
    )).rows[0];

    const decidedTotal = cnpsCounts.total_approved + cnpsCounts.total_rejected;
    const approvalRate = decidedTotal > 0 ? Math.round((cnpsCounts.total_approved / decidedTotal) * 1000) / 10 : null;

    const planSummary = (await db.query(
      `SELECT
         COUNT(*) FILTER (WHERE state <> 'Draft')::int AS validated_plans,
         COUNT(*) FILTER (WHERE state = 'Completed')::int AS completed_plans,
         COUNT(*) FILTER (WHERE state IN ('Overdue','Defaulted'))::int AS overdue_plans,
         COALESCE(SUM(principal_xaf) FILTER (WHERE state <> 'Draft'), 0)::text AS scheduled_xaf,
         COALESCE(SUM((SELECT COALESCE(SUM(o.amount_xaf),0) FROM observed_payments o WHERE o.plan_id = p.id AND o.reversed_at IS NULL)) FILTER (WHERE state <> 'Draft'), 0)::text AS recovered_xaf
       FROM payment_plans p`,
    )).rows[0];

    const executionRate = planSummary.validated_plans > 0
      ? Math.round((planSummary.completed_plans / planSummary.validated_plans) * 1000) / 10
      : null;

    const scheduledBig = BigInt(planSummary.scheduled_xaf || '0');
    const recoveredBig = BigInt(planSummary.recovered_xaf || '0');
    const recoveryRate = scheduledBig > 0n
      ? Number((recoveredBig * 1000n) / scheduledBig) / 10
      : null;

    const remissionSummary = (await db.query(
      `SELECT
         COUNT(DISTINCT a.request_id)::int AS granted_count,
         COALESCE(SUM(a.remission_amount_xaf), 0)::text AS remitted_total_xaf,
         COALESCE(SUM(a.reliquat_amount_xaf), 0)::text AS reliquat_total_xaf,
         COALESCE(SUM((SELECT COALESCE(SUM(o.amount_xaf),0) FROM observed_payments o WHERE o.plan_id = a.request_id AND o.reversed_at IS NULL)), 0)::text AS reliquat_recovered_xaf,
         COUNT(DISTINCT a.request_id) FILTER (
           WHERE (a.reliquat_deadline IS NOT NULL AND a.reliquat_deadline < CURRENT_DATE AND r.status <> 'Completed')
              OR r.status = 'Overdue'
         )::int AS overdue_reliquats
       FROM request_approvals a
       JOIN moratorium_requests r ON r.id = a.request_id
       WHERE a.remission = TRUE`,
    )).rows[0];

    const statusBreakdown = (await db.query(
      `SELECT status, COUNT(*)::int AS count
         FROM moratorium_requests
        WHERE status <> 'Draft'
        GROUP BY status
        ORDER BY count DESC, status ASC`,
    )).rows;

    const byRoute = (await db.query(
      `SELECT COALESCE(route, 'Non assigné') AS route, COUNT(*)::int AS count
         FROM moratorium_requests
        WHERE status <> 'Draft'
        GROUP BY COALESCE(route, 'Non assigné')
        ORDER BY count DESC`,
    )).rows;

    const byCentre = (await db.query(
      `SELECT
         c.id,
         c.code,
         c.name,
         COUNT(DISTINCT r.id) FILTER (WHERE r.status <> 'Draft')::int AS requests,
         COUNT(DISTINCT r.id) FILTER (WHERE r.status IN ('Approved','Active','Completed','Overdue'))::int AS approved,
         COALESCE(SUM(p.principal_xaf) FILTER (WHERE p.state <> 'Draft'), 0)::text AS scheduled_xaf,
         COALESCE(SUM((SELECT COALESCE(SUM(o.amount_xaf),0) FROM observed_payments o WHERE o.plan_id = p.id AND o.reversed_at IS NULL)) FILTER (WHERE p.state <> 'Draft'), 0)::text AS recovered_xaf
       FROM reference_centres c
       LEFT JOIN employers e ON e.centre_id = c.id
       LEFT JOIN moratorium_requests r ON r.employer_id = e.id
       LEFT JOIN payment_plans p ON p.id = r.id
       GROUP BY c.id, c.code, c.name
       ORDER BY requests DESC, c.name ASC`,
    )).rows;

    return send(200, {
      awaitingDecision: m.pending,
      returned,
      approvedThisMonth: m.completed,
      averageDecisionTime,
      remissionRequests: pendingRemissions,
      totalSubmitted: cnpsCounts.total_submitted,
      totalApproved: cnpsCounts.total_approved,
      totalRejected: cnpsCounts.total_rejected,
      approvalRate,
      validatedPlans: planSummary.validated_plans,
      completedPlans: planSummary.completed_plans,
      overduePlans: planSummary.overdue_plans,
      executionRate,
      totalScheduledXaf: planSummary.scheduled_xaf,
      totalRecoveredXaf: planSummary.recovered_xaf,
      recoveryRate,
      remissionsGranted: remissionSummary.granted_count,
      remittedTotalXaf: remissionSummary.remitted_total_xaf,
      reliquatTotalXaf: remissionSummary.reliquat_total_xaf,
      reliquatRecoveredXaf: remissionSummary.reliquat_recovered_xaf,
      overdueReliquats: remissionSummary.overdue_reliquats,
      statusBreakdown,
      byRoute,
      byCentre,
    });
  }
  if (user.role === 'cps') {
    const row=(await db.query(`SELECT COUNT(DISTINCT pp.id) FILTER (WHERE pp.state IN ('Active','Overdue')) active,COUNT(pi.id) FILTER (WHERE pi.due_date>=CURRENT_DATE AND pi.due_date<CURRENT_DATE+INTERVAL '1 month') due,COUNT(pi.id) FILTER (WHERE pi.due_date<CURRENT_DATE AND pp.state IN ('Active','Overdue')) overdue FROM payment_plans pp LEFT JOIN payment_instalments pi ON pi.plan_id=pp.id`)).rows[0];
    const recovered=(await db.query("SELECT COALESCE(SUM(amount_xaf),0)::text total FROM observed_payments WHERE reversed_at IS NULL AND recorded_at>=date_trunc('year',CURRENT_DATE)")).rows[0].total;
    return send(200,{activePlans:integer(row.active),dueThisMonth:integer(row.due),overdue:integer(row.overdue),recoveredYTD:recovered});
  }
  if (user.role === 'administrator') {
    const row=(await db.query('SELECT COUNT(*) FILTER (WHERE active) active,COUNT(*) FILTER (WHERE NOT active) pending FROM users')).rows[0];
    return send(200,{activeUsers:integer(row.active),pendingActivation:integer(row.pending),workflowRules:1,deliveryFailures:0});
  }
  fail(403,'Dashboard access denied.');
}
