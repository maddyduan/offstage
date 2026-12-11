// POST /api/billing/checkout — start a Stripe Checkout session for Pro ($39/mo).
// Stripe TEST keys until replica-deploy. Customer id is persisted by the
// webhook; if absent we let Checkout create it and capture it on completion.
import Stripe from 'npm:stripe@17';
import { corsHeaders, json, fail, preflight } from '../_shared/cors.ts';
import { adminClient, requireUserId } from '../_shared/server.ts';

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  const origin = req.headers.get('origin');
  try {
    const userId = await requireUserId(req);
    if (!userId) return fail('unauthorized', 401, origin);

    const key = Deno.env.get('STRIPE_SECRET_KEY');
    const priceId = Deno.env.get('STRIPE_PRO_PRICE_ID');
    if (!key || !priceId) return fail('payments not configured', 503, origin);
    const stripe = new Stripe(key, { apiVersion: '2024-06-20' });

    const admin = adminClient();
    const { data: sub } = await admin
      .from('subscriptions').select('stripe_customer_id, plan, status')
      .eq('user_id', userId).maybeSingle();
    if (sub?.plan === 'pro' && ['active', 'trialing'].includes(sub.status)) {
      return fail('already on Pro', 409, origin);
    }

    const appUrl = Deno.env.get('APP_URL') ?? req.headers.get('origin') ?? '';
    const idempotencyKey = req.headers.get('x-idempotency-key') ?? `checkout-${userId}-${Date.now()}`;
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      customer: sub?.stripe_customer_id ?? undefined,
      customer_email: sub?.stripe_customer_id ? undefined : (await admin.auth.getUser(userId)).data.user?.email,
      client_reference_id: userId,
      metadata: { user_id: userId },
      subscription_data: { metadata: { user_id: userId } },
      allow_promotion_codes: true,
      success_url: `${appUrl}/settings?billing=success`,
      cancel_url: `${appUrl}/settings?billing=cancelled`,
    }, { idempotencyKey });

    return json({ url: session.url }, 200, origin);
  } catch (err) {
    console.error('billing-checkout error', err);
    return fail('checkout failed', 500, origin);
  }
});
