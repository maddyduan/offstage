// POST /api/billing/portal — Stripe Customer Portal for plan changes/cancel.
// Cancelling must be one click from the user's side; Stripe Portal handles it.
import Stripe from 'npm:stripe@17';
import { json, fail, preflight } from '../_shared/cors.ts';
import { adminClient, requireUserId } from '../_shared/server.ts';

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  const origin = req.headers.get('origin');
  try {
    const userId = await requireUserId(req);
    if (!userId) return fail('unauthorized', 401, origin);
    const key = Deno.env.get('STRIPE_SECRET_KEY');
    if (!key) return fail('payments not configured', 503, origin);
    const stripe = new Stripe(key, { apiVersion: '2024-06-20' });

    const admin = adminClient();
    const { data: sub } = await admin
      .from('subscriptions').select('stripe_customer_id')
      .eq('user_id', userId).maybeSingle();
    if (!sub?.stripe_customer_id) return fail('no billing account', 404, origin);

    const appUrl = Deno.env.get('APP_URL') ?? origin ?? '';
    const session = await stripe.billingPortal.sessions.create({
      customer: sub.stripe_customer_id,
      return_url: `${appUrl}/settings`,
    });
    return json({ url: session.url }, 200, origin);
  } catch (err) {
    console.error('billing-portal error', err);
    return fail('portal failed', 500, origin);
  }
});
