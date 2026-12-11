// POST /api/attachments/sign — short-lived signed upload URL. The client never
// picks a Storage path; we build it as {user_id}/{owner_type}/{owner_id}/… so
// the bucket RLS policy (first path segment = auth.uid()) cannot be bypassed.
import { z } from 'npm:zod@3';
import { json, fail, preflight } from '../_shared/cors.ts';
import { adminClient, requireUserId, isPro } from '../_shared/server.ts';

const schema = z.object({
  ownerType: z.enum(['deal', 'deliverable', 'invoice', 'client', 'business_profile']),
  ownerId: z.string().uuid(),
  filename: z.string().min(1).max(200).regex(/^[^/\\]+$/, 'no path separators'),
  sizeBytes: z.number().int().positive().max(5242880, '5MB limit'),
  mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp', 'application/pdf']),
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

    const safeName = body.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${userId}/${body.ownerType}/${body.ownerId}/${crypto.randomUUID()}-${safeName}`;
    const { data, error } = await admin.storage.from('attachments')
      .createSignedUploadUrl(path, { upsert: false });
    if (error) throw error;

    const { data: att, error: attErr } = await admin.from('attachments').insert({
      user_id: userId,
      owner_type: body.ownerType,
      owner_id: body.ownerId,
      kind: 'file',
      name: safeName,
      url_or_path: path,
      size_bytes: body.sizeBytes,
      mime_type: body.mimeType,
    }).select('id').single();
    if (attErr) throw attErr;

    return json({ url: data.signedUrl, token: data.token, path, attachmentId: att.id }, 200, origin);
  } catch (err) {
    if (err instanceof z.ZodError) return fail('invalid input', 400, origin);
    console.error('sign-upload error', err);
    return fail('sign failed', 500, origin);
  }
});
