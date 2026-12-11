// POST /api/invoices/[id]/send — Pro-gated. Generates a public token, sends via
// email and/or returns a shareable link; PDF generation is a separate function.
import { z } from 'npm:zod@3';
import { json, fail, preflight } from '../_shared/cors.ts';
import { adminClient, requireUserId, assertOwned, isPro } from '../_shared/server.ts';
import { sendInvoiceEmail } from '../_shared/email.ts';

const schema = z.object({
  invoiceId: z.string().uuid(),
  channel: z.enum(['link', 'email']),
  recipient: z.string().email().optional(),
});

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  const origin = req.headers.get('origin');
  try {
    const userId = await requireUserId(req);
    if (!userId) return fail('unauthorized', 401, origin);
    const body = schema.parse(await req.json());
    const admin = adminClient();
    if (!(await isPro(admin, userId))) return fail('Pro plan required', 403, origin);
    if (!(await assertOwned(admin, 'invoices', body.invoiceId, userId))) return fail('not found', 404, origin);

    const { data: inv } = await admin.from('invoices')
      .select('invoice_number, total_cents, currency, public_token, status')
      .eq('id', body.invoiceId).single();
    if (!inv) return fail('not found', 404, origin);
    if (inv.status === 'voided') return fail('voided invoice cannot be sent', 409, origin);

    let token = inv.public_token as string | null;
    if (!token) {
      token = crypto.randomUUID();
      const { error } = await admin.from('invoices')
        .update({ public_token: token }).eq('id', body.invoiceId);
      if (error) throw error;
    }
    if (body.channel === 'email') {
      if (!body.recipient) return fail('recipient required for email', 400, origin);
      const amount = (inv.total_cents / 100).toFixed(2);
      const ok = await sendInvoiceEmail(body.recipient, inv.invoice_number, token, amount, inv.currency);
      if (!ok) return fail('email delivery failed', 502, origin);
    }
    await admin.from('invoices').update({
      status: inv.status === 'draft' ? 'sent' : inv.status,
      sent_at: new Date().toISOString(),
    }).eq('id', body.invoiceId);

    const appUrl = Deno.env.get('APP_URL') ?? origin ?? '';
    return json({ token, url: `${appUrl}/i/${token}` }, 200, origin);
  } catch (err) {
    if (err instanceof z.ZodError) return fail('invalid input', 400, origin);
    console.error('invoice-send error', err);
    return fail('send failed', 500, origin);
  }
});
