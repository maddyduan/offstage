// POST /api/webhooks/stripe — subscription lifecycle, signature-verified and
// idempotent. Handles exactly the 4 events from architecture.md. No user data
// in logs beyond the stripe event id and our own user_id.
import Stripe from 'npm:stripe@17';
import { corsHeaders, json, fail } from '../_shared/cors.ts';
import { adminClient } from '../_shared/server.ts';

const HANDLED = new Set([
  'checkout.session.completed',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.payment_failed',
]);

function mapStatus(status: string): string {
  switch (status) {
    case 'active': case 'trialing': return status;
    case 'past_due': case 'unpaid': return 'past_due';
    case 'canceled': case 'incomplete_expired': return 'canceled';
    default: return 'past_due';
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  try {
    const secret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
    const key = Deno.env.get('STRIPE_SECRET_KEY');
    if (!secret || !key) return fail('webhook not configured', 503);
    const signature = req.headers.get('stripe-signature');
    if (!signature) return fail('missing signature', 400);

    const stripe = new Stripe(key, { apiVersion: '2024-06-20' });
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(await req.text(), signature, secret);
    } catch (err) {
      console.error('stripe signature verification failed');
      return fail('invalid signature', 400);
    }

    const admin = adminClient();
    // Idempotency guard: PK (provider, event_id). A duplicate insert fails -> skip.
    const { error: dup } = await admin
      .from('webhook_events').insert({ provider: 'stripe', event_id: event.id });
    if (dup) {
      console.log('duplicate stripe event, ignoring', event.id);
      return json({ received: true, duplicate: true });
    }
    if (!HANDLED.has(event.type)) {
      return json({ received: true, ignored: event.type });
    }

    const obj = event.data.object as Record<string, unknown>;
    const meta = (obj.metadata ?? {}) as Record<string, string>;

    if (event.type === 'checkout.session.completed') {
      const userId = (obj.client_reference_id as string) || meta.user_id;
      if (!userId) return json({ received: true, warning: 'no user_id' });
      const customerId = obj.customer as string;
      const subscriptionId = obj.subscription as string;
      const { data: current } = await admin.from('subscriptions')
        .select('stripe_customer_id').eq('user_id', userId).maybeSingle();
      await admin.from('subscriptions').upsert({
        user_id: userId,
        stripe_customer_id: customerId ?? current?.stripe_customer_id ?? null,
        stripe_subscription_id: subscriptionId ?? null,
        plan: 'pro',
        status: 'active',
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });
    }

    if (event.type === 'customer.subscription.updated' ||
        event.type === 'customer.subscription.deleted') {
      const subscriptionId = obj.id as string;
      const userId = meta.user_id;
      const status = mapStatus((obj.status as string) ?? 'past_due');
      const periodEnd = obj.current_period_end
        ? new Date(Number(obj.current_period_end) * 1000).toISOString() : null;
      const patch: Record<string, unknown> = {
        status,
        current_period_end: periodEnd,
        updated_at: new Date().toISOString(),
      };
      if (status === 'canceled') patch.plan = 'basic';
      let query = admin.from('subscriptions').update(patch).eq('stripe_subscription_id', subscriptionId);
      if (userId) query = query.eq('user_id', userId);
      const { error } = await query;
      if (error) console.error('subscription update failed', event.id);
    }

    if (event.type === 'invoice.payment_failed') {
      const customerId = obj.customer as string;
      // Mark the matching subscription past_due; never trust client status.
      await admin.from('subscriptions')
        .update({ status: 'past_due', updated_at: new Date().toISOString() })
        .eq('stripe_customer_id', customerId ?? '');
    }

    return json({ received: true });
  } catch (err) {
    console.error('stripe-webhook error', err);
    return fail('webhook error', 500);
  }
});
