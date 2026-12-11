// Shared CORS headers for browser-callable Edge Functions.
// Restrict to your own deployment origin via ALLOWED_ORIGIN in .env.
export function corsHeaders(origin?: string | null): Record<string, string> {
  const allowed = Deno.env.get('ALLOWED_ORIGIN') ?? '*';
  return {
    'Access-Control-Allow-Origin': allowed === '*' ? (origin ?? '*') : allowed,
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, x-idempotency-key',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Max-Age': '86400',
  };
}

export function json(body: unknown, status = 200, origin?: string | null): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' },
  });
}

export function empty(status = 204, origin?: string | null): Response {
  return new Response(null, { status, headers: corsHeaders(origin) });
}

export function fail(message: string, status = 400, origin?: string | null): Response {
  return json({ error: message }, status, origin);
}

export function preflight(req: Request): Response | null {
  if (req.method === 'OPTIONS') return empty(204, req.headers.get('origin'));
  return null;
}
