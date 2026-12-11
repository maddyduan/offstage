// Scheduled jobs (Inngest or Supabase cron -> this function, service-role only).
// Every invocation must carry `x-cron-secret` equal to CRON_SECRET env var.
// Times are stored UTC; "local 09:00" is computed per user's IANA timezone.
import { corsHeaders, json, fail } from '../_shared/cors.ts';
import { adminClient } from '../_shared/server.ts';
import { dispatchOnce } from '../_shared/email.ts';

type Admin = ReturnType<typeof adminClient>;

function todayInZone(zone: string): string {
  // Intl gives the calendar date in the user's zone; "3 days before" is then
  // calendar arithmetic, never "now - 72h" on a UTC timestamp (DST-safe).
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}
function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
/** Only dispatch when it is ~09:00 local for this user (within the current hour). */
function isLocalMorning(zone: string): boolean {
  const hour = Number(new Intl.DateTimeFormat('en-US', {
    timeZone: zone, hour: 'numeric', hour12: false,
  }).format(new Date()));
  return hour === 9;
}

async function syncOverdue(admin: Admin) {
  const today = new Date().toISOString().slice(0, 10);
  await admin.from('invoices')
    .update({ status: 'overdue' })
    .eq('status', 'sent').lt('due_date', today);
  await admin.from('deliverables')
    .update({ needs_attention: true })
    .eq('status', 'posted').lt('post_date', today);
  return { invoicesAndDeliverablesScanned: true, today };
}

async function deliverableReminders(admin: Admin) {
  let sent = 0;
  const { data: users } = await admin.from('profiles')
    .select('id, email, full_name, timezone, deleted_at').is('deleted_at', null);
  for (const u of users ?? []) {
    if (!isLocalMorning(u.timezone || 'UTC')) continue;
    const today = todayInZone(u.timezone || 'UTC');
    const { data: settings } = await admin.from('notification_settings')
      .select('*').eq('user_id', u.id).maybeSingle();
    const { data: dues } = await admin.from('deliverables')
      .select('id, title, draft_due_date')
      .in('status', ['to_do', 'in_progress', 'submitted']);
    for (const d of dues ?? []) {
      if (!d.draft_due_date) continue;
      const daysUntil = Math.round((Date.parse(d.draft_due_date) - Date.parse(today)) / 86400000);
      if (daysUntil === 3 && settings?.email_upcoming_deliverables) {
        if (await dispatchOnce({
          admin, userId: u.id, rule: 'deliverable_due_3d', entityType: 'deliverable',
          entityId: d.id, scheduledFor: d.draft_due_date, channel: 'email', to: u.email,
          title: 'A draft is due in 3 days',
          body: `“${d.title}” is due on ${d.draft_due_date}. Post early to leave room for revisions.`,
        })) sent++;
      }
      if (daysUntil < 0 && settings?.email_overdue_deliverables) {
        if (await dispatchOnce({
          admin, userId: u.id, rule: 'deliverable_overdue_daily', entityType: 'deliverable',
          entityId: d.id, scheduledFor: today, channel: 'email', to: u.email,
          title: 'A draft is overdue',
          body: `“${d.title}” was due on ${d.draft_due_date}. Update its status when it is ready.`,
        })) sent++;
      }
    }
  }
  return { remindersSent: sent };
}

async function invoiceReminders(admin: Admin) {
  let sent = 0;
  const { data: users } = await admin.from('profiles')
    .select('id, email, timezone, deleted_at').is('deleted_at', null);
  for (const u of users ?? []) {
    if (!isLocalMorning(u.timezone || 'UTC')) continue;
    const today = todayInZone(u.timezone || 'UTC');
    const { data: settings } = await admin.from('notification_settings')
      .select('*').eq('user_id', u.id).maybeSingle();
    const { data: invoices } = await admin.from('invoices')
      .select('id, invoice_number, due_date, status')
      .in('status', ['sent', 'overdue', 'partial']);
    for (const inv of invoices ?? []) {
      if (!inv.due_date) continue;
      const daysOverdue = Math.round((Date.parse(today) - Date.parse(inv.due_date)) / 86400000);
      if (daysOverdue === 7 && settings?.email_overdue_invoices) {
        if (await dispatchOnce({
          admin, userId: u.id, rule: 'invoice_overdue_7d_once', entityType: 'invoice',
          entityId: inv.id, scheduledFor: inv.due_date, channel: 'email', to: u.email,
          title: `Invoice ${inv.invoice_number} is a week overdue`,
          body: `Invoice ${inv.invoice_number} was due on ${inv.due_date}. Consider sending a reminder.`,
        })) sent++;
      }
      const cadenceDays = settings?.email_invoice_reminders ? [0, 7, 14] : [];
      if (cadenceDays.includes(daysOverdue)) {
        if (await dispatchOnce({
          admin, userId: u.id, rule: `invoice_reminder_${daysOverdue}d`, entityType: 'invoice',
          entityId: inv.id, scheduledFor: addDays(inv.due_date, daysOverdue),
          channel: 'email', to: u.email,
          title: `Invoice ${inv.invoice_number} reminder`,
          body: `A reminder for invoice ${inv.invoice_number} is scheduled for today.`,
        })) sent++;
      }
    }
  }
  return { remindersSent: sent };
}

async function reconcileDeals(admin: Admin) {
  // Reuse the SQL function; emit one in-app warning per newly imbalanced deal.
  const { data: deals } = await admin.from('deals').select('id, user_id, deal_total_cents');
  let warnings = 0;
  for (const d of deals ?? []) {
    const { data: summary } = await admin.rpc('rpc_deal_summary', { p_deal: d.id });
    const s = summary as { warning?: string; invoicedCents?: number } | null;
    if (s?.warning) {
      if (await dispatchOnce({
        admin, userId: d.user_id, rule: 'deal_invoice_mismatch', entityType: 'deal',
        entityId: d.id, scheduledFor: new Date().toISOString().slice(0, 10),
        channel: 'in_app', title: 'Invoice total does not match the deal',
        body: s.warning,
      })) warnings++;
    }
  }
  return { warningsEmitted: warnings };
}

async function purgeCleanup(admin: Admin) {
  const cutoff = new Date(Date.now() - 30 * 86400000).toISOString();
  const { data: expired } = await admin.from('profiles')
    .select('id').not('deleted_at', 'is', null).lt('deleted_at', cutoff);
  let purged = 0;
  for (const p of expired ?? []) {
    // Auth user delete cascades profiles -> all owned tables.
    const { error } = await admin.auth.admin.deleteUser(p.id);
    if (!error) purged++;
  }
  // Orphan attachments: owner rows deleted without cascade (polymorphic).
  const { data: atts } = await admin.from('attachments').select('id, owner_type, owner_id');
  for (const a of atts ?? []) {
    const table = a.owner_type === 'deal' ? 'deals'
      : a.owner_type === 'deliverable' ? 'deliverables'
      : a.owner_type === 'invoice' ? 'invoices'
      : a.owner_type === 'client' ? 'clients' : null;
    if (!table) continue;
    const { data: owner } = await admin.from(table).select('id').eq('id', a.owner_id).maybeSingle();
    if (!owner) {
      // Remove the Storage object whose path ends with the attachment id, then the row.
      const { data: objs } = await admin.storage.from('attachments').list('', { limit: 1000 });
      for (const o of objs ?? []) {
        if (o.name.includes(a.id)) await admin.storage.from('attachments').remove([o.name]);
      }
      await admin.from('attachments').delete().eq('id', a.id);
    }
  }
  return { profilesPurged: purged };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders() });
  const secret = Deno.env.get('CRON_SECRET');
  if (!secret || req.headers.get('x-cron-secret') !== secret) return fail('unauthorized', 401);
  const job = new URL(req.url).searchParams.get('job');
  const allowed = ['sync-overdue', 'deliverable-reminders', 'invoice-reminders', 'reconcile-deals', 'purge-and-cleanup'];
  if (!job || !allowed.includes(job)) return fail('unknown job', 400);
  const admin = adminClient();
  const runKey = `${job}-${new Date().toISOString().slice(0, 10)}`;
  const { error: claim } = await admin.from('job_runs').insert({ job, run_key: runKey });
  if (claim) return json({ skipped: 'already ran', job });
  try {
    let result: unknown;
    switch (job) {
      case 'sync-overdue': result = await syncOverdue(admin); break;
      case 'deliverable-reminders': result = await deliverableReminders(admin); break;
      case 'invoice-reminders': result = await invoiceReminders(admin); break;
      case 'reconcile-deals': result = await reconcileDeals(admin); break;
      case 'purge-and-cleanup': result = await purgeCleanup(admin); break;
    }
    await admin.from('job_runs').update({ status: 'success', finished_at: new Date().toISOString() })
      .eq('job', job).eq('run_key', runKey);
    return json({ job, ok: true, result });
  } catch (err) {
    console.error('job failed', job, err);
    await admin.from('job_runs').update({
      status: 'failed', attempts: 1, last_error: String(err).slice(0, 500),
      finished_at: new Date().toISOString(),
    }).eq('job', job).eq('run_key', runKey);
    return fail('job failed', 500);
  }
});
