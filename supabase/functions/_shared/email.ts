// Transactional email via Resend. Templates are written fresh for this rebuild.
// SPF/DKIM/DMARC on your verified sending domain is a deployment prerequisite.
import { createClient } from 'npm:@supabase/supabase-js@2';

const FROM = () => Deno.env.get('EMAIL_FROM') ?? 'Offstage <no-reply@example.com>';
const APP_URL = () => Deno.env.get('APP_URL') ?? '';

async function send(to: string, subject: string, html: string): Promise<boolean> {
  const key = Deno.env.get('RESEND_API_KEY');
  if (!key) { console.warn('RESEND_API_KEY not configured, email skipped'); return false; }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM(), to: [to], subject, html }),
  });
  if (!res.ok) { console.error('resend failed', res.status, await res.text()); return false; }
  return true;
}

/** Idempotent dispatch: unique (rule, entity, date, channel) is the guard.
 *  A replayed job calls this again but the insert fails -> no second email. */
export async function dispatchOnce(params: {
  admin: ReturnType<typeof createClient>;
  userId: string;
  rule: string;
  entityType: string;
  entityId: string;
  scheduledFor: string;
  channel: 'email' | 'in_app';
  to?: string;
  title: string;
  body: string;
}): Promise<boolean> {
  const { admin, userId, rule, entityType, entityId, scheduledFor, channel, to, title, body } = params;
  const { error } = await admin.from('notification_dispatches').insert({
    user_id: userId, rule, entity_type: entityType, entity_id: entityId,
    scheduled_for: scheduledFor, channel,
  });
  if (error) return false; // duplicate or invalid -> never send twice

  if (channel === 'in_app') {
    await admin.from('notifications').insert({
      user_id: userId, type: rule, title, body,
      entity_type: entityType, entity_id: entityId,
    });
    return true;
  }
  if (!to) return false;
  const ok = await send(to, title, emailShell(title, body));
  await admin.from('notification_dispatches')
    .update({ sent_at: ok ? new Date().toISOString() : null })
    .eq('user_id', userId).eq('rule', rule).eq('entity_id', entityId)
    .eq('scheduled_for', scheduledFor).eq('channel', channel);
  if (!ok) {
    // Leave sent_at null: the daily job can retry on the next run without
    // creating a duplicate row (unique key still holds).
    await admin.from('notification_dispatches').delete()
      .eq('user_id', userId).eq('rule', rule).eq('entity_id', entityId)
      .eq('scheduled_for', scheduledFor).eq('channel', channel).is('sent_at', null);
  }
  return ok;
}

function emailShell(title: string, body: string): string {
  return `<!doctype html><html><body style="margin:0;padding:32px;background:#f7f7f7;font-family:Inter,Arial,sans-serif;color:#0f172b">
    <div style="max-width:560px;margin:auto;background:#fff;border:1px solid #e4e7ec;border-radius:12px;padding:28px">
      <h1 style="font-size:18px;margin:0 0 16px">${esc(title)}</h1>
      <p style="font-size:14px;line-height:1.6;color:#475467">${esc(body)}</p>
      <p style="margin-top:24px"><a href="${APP_URL()}" style="background:#0E6E6E;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-size:14px">Review the invoice</a></p>
      <hr style="border:none;border-top:1px solid #e4e7ec;margin:24px 0 12px"/>
      <p style="font-size:12px;color:#98a2b3">You're getting this because of your notification settings. Change them any time in Settings.</p>
    </div></body></html>`;
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c));
}

/** Invoice delivery email — fresh wording, link points at our own public route. */
export async function sendInvoiceEmail(to: string, invoiceNumber: string, token: string, amount: string, currency: string) {
  const url = `${APP_URL()}/i/${token}`;
  const body = `Invoice ${invoiceNumber} for ${amount} ${currency} is ready. View it securely at the link below. You do not need an account to open it.`;
  const html = emailShell(`Invoice ${invoiceNumber} is ready to review`, body).replace(
    '</div></body></html>',
    `<p style="margin-top:16px"><a href="${url}" style="color:#0E6E6E;font-size:14px">Review invoice ${esc(invoiceNumber)}</a></p></div></body></html>`,
  );
  return send(to, `Invoice ${invoiceNumber} is ready to review`, html);
}
