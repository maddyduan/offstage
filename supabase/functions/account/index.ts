// POST /api/account/export  |  DELETE /api/account
// Export assembles a JSON bundle into a signed Storage URL (7-day expiry).
// Delete is a soft delete (deleted_at) + 30-day purge by the cleanup job,
// matching architecture.md. Requires an explicit confirmation phrase.
import { z } from 'npm:zod@3';
import { json, fail, preflight } from '../_shared/cors.ts';
import { adminClient, requireUserId } from '../_shared/server.ts';

const OWNED = ['clients', 'prospects', 'deals', 'deliverables', 'invoices',
               'expenses', 'notifications', 'attachments'];

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  const origin = req.headers.get('origin');
  try {
    const userId = await requireUserId(req);
    if (!userId) return fail('unauthorized', 401, origin);
    const admin = adminClient();

    if (req.method === 'DELETE') {
      const body = await req.json().catch(() => ({}));
      const parsed = z.object({ confirm: z.string() }).safeParse(body);
      if (!parsed.success || parsed.data.confirm !== 'DELETE MY ACCOUNT') {
        return fail('confirmation phrase required', 400, origin);
      }
      const { error } = await admin.from('profiles')
        .update({ deleted_at: new Date().toISOString() }).eq('id', userId);
      if (error) throw error;
      // End all sessions (sign out everywhere).
      await admin.auth.admin.signOut(userId, 'global');
      return json({ accepted: true, purgeAfterDays: 30 }, 202, origin);
    }

    if (req.method === 'POST') {
      const bundle: Record<string, unknown> = { exportedAt: new Date().toISOString() };
      for (const table of OWNED) {
        const { data } = await admin.from(table).select('*').eq('user_id', userId);
        bundle[table] = data ?? [];
      }
      const settings = await admin.from('notification_settings').select('*').eq('user_id', userId).maybeSingle();
      const business = await admin.from('business_profiles').select('*').eq('user_id', userId).maybeSingle();
      bundle.notificationSettings = settings.data ?? null;
      bundle.businessProfile = business.data ?? null;

      const path = `${userId}/exports/offstage-export-${Date.now()}.json`;
      const { error: up } = await admin.storage.from('attachments')
        .upload(path, JSON.stringify(bundle, null, 2), { contentType: 'application/json' });
      if (up) throw up;
      const { data: signed, error: sg } = await admin.storage.from('attachments')
        .createSignedUrl(path, 7 * 24 * 3600);
      if (sg) throw sg;
      return json({ url: signed.signedUrl, expiresInDays: 7 }, 200, origin);
    }

    return fail('method not allowed', 405, origin);
  } catch (err) {
    console.error('account error', err);
    return fail('request failed', 500, origin);
  }
});
