// Server-side Supabase client + auth/authorisation helpers.
// NEVER expose SUPABASE_SERVICE_ROLE_KEY to the browser or a client bundle.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

export function adminClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not configured');
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** Verify the caller's bearer token and return the authenticated user id.
 *  Returns null for missing/invalid tokens — callers must reject with 401. */
export async function requireUserId(req: Request): Promise<string | null> {
  const header = req.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  const url = Deno.env.get('SUPABASE_URL');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  if (!url || !anon) return null;
  const client = createClient(url, anon, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user.id;
}

/** Assert a row is owned by the caller. Every write path calls this even though
 *  RLS also guards it: defence in depth + a clear 404 instead of a silent miss. */
export async function assertOwned(
  admin: SupabaseClient,
  table: string,
  id: string,
  userId: string,
): Promise<boolean> {
  const { data, error } = await admin.from(table).select('id').eq('id', id).eq('user_id', userId).maybeSingle();
  return !error && !!data;
}

/** Subscription gate. Read from the DB, never from the client. */
export async function isPro(admin: SupabaseClient, userId: string): Promise<boolean> {
  const { data } = await admin
    .from('subscriptions')
    .select('plan, status')
    .eq('user_id', userId)
    .maybeSingle();
  return !!data && data.plan === 'pro' && ['active', 'trialing'].includes(data.status);
}
