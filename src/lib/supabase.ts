// Browser Supabase client. Only the ANON key is allowed here — never a service
// role key. Session lives in httpOnly-friendly localStorage via supabase-js;
// for SSR use @supabase/ssr cookies instead (this clone is a Vite SPA).
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isBackendConfigured = Boolean(URL && ANON);

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!URL || !ANON) {
    throw new Error('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local, or run with the local fake data layer.');
  }
  if (!client) {
    client = createClient(URL, ANON, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return client;
}

// ---- Auth (F01) -----------------------------------------------------------
export async function signUp(fullName: string, email: string, password: string) {
  const sb = supabase();
  const { data, error } = await sb.auth.signUp({
    email, password,
    options: { data: { full_name: fullName }, emailRedirectTo: `${location.origin}/auth/callback` },
  });
  if (error) throw error;
  return data;
}

export async function signIn(email: string, password: string) {
  const sb = supabase();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signInWithMagicLink(email: string) {
  const { error } = await supabase().auth.signInWithOtp({
    email, options: { emailRedirectTo: `${location.origin}/auth/callback` },
  });
  if (error) throw error;
}

export async function sendPasswordReset(email: string) {
  const { error } = await supabase().auth.resetPasswordForEmail(email, {
    redirectTo: `${location.origin}/reset-password`,
  });
  if (error) throw error;
}

export async function updatePassword(newPassword: string) {
  const { error } = await supabase().auth.updateUser({ password: newPassword });
  if (error) throw error;
}

/** Global sign-out — invalidates every session for this user. */
export async function signOutEverywhere() {
  const sb = supabase();
  const { error } = await sb.auth.signOut({ scope: 'global' });
  if (error) throw error;
}

export async function currentUserId(): Promise<string | null> {
  const { data } = await supabase().auth.getUser();
  return data.user?.id ?? null;
}

// ---- Typed data access (RLS-scoped; no service role) ----------------------
export async function callRpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const sb = supabase();
  const { data, error } = await sb.rpc(fn, args);
  if (error) throw error;
  return data as T;
}

export async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const sb = supabase();
  const { data, error } = await sb.functions.invoke(name, { body });
  if (error) throw error;
  return data as T;
}
