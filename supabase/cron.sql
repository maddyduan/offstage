-- ============================================================================
-- Scheduled job registration. Run in the hosted Supabase SQL editor AFTER
-- deploying the scheduled-jobs Edge Function. Replace the placeholder project
-- ref and the cron secret with your own values. All times UTC.
-- ============================================================================

-- select cron.schedule(...); needs pg_cron + pg_net (enabled on Supabase hosted).

-- 1. Overdue sync — daily 00:05 UTC
select cron.schedule('sync-overdue', '5 0 * * *', $$
  select net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/scheduled-jobs?job=sync-overdue',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer <SUPABASE_ANON_KEY>',
      'x-cron-secret', '<CRON_SECRET>'),
    body := '{}'::jsonb
  ) as request_id;
$$);

-- 2. Deliverable reminders — hourly; the function checks each user's local 09:00
select cron.schedule('deliverable-reminders', '0 * * * *', $$
  select net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/scheduled-jobs?job=deliverable-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer <SUPABASE_ANON_KEY>',
      'x-cron-secret', '<CRON_SECRET>'),
    body := '{}'::jsonb
  ) as request_id;
$$);

-- 3. Invoice reminders — hourly (same local-morning guard)
select cron.schedule('invoice-reminders', '10 * * * *', $$
  select net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/scheduled-jobs?job=invoice-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer <SUPABASE_ANON_KEY>',
      'x-cron-secret', '<CRON_SECRET>'),
    body := '{}'::jsonb
  ) as request_id;
$$);

-- 4. Deal reconciliation — hourly at minute 20
select cron.schedule('reconcile-deals', '20 * * * *', $$
  select net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/scheduled-jobs?job=reconcile-deals',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer <SUPABASE_ANON_KEY>',
      'x-cron-secret', '<CRON_SECRET>'),
    body := '{}'::jsonb
  ) as request_id;
$$);

-- 5. Soft-delete purge + orphan cleanup — daily 03:00 UTC
select cron.schedule('purge-and-cleanup', '0 3 * * *', $$
  select net.http_post(
    url := 'https://<PROJECT_REF>.supabase.co/functions/v1/scheduled-jobs?job=purge-and-cleanup',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer <SUPABASE_ANON_KEY>',
      'x-cron-secret', '<CRON_SECRET>'),
    body := '{}'::jsonb
  ) as request_id;
$$);

-- Inspect: select * from cron.job;   Unschedule: select cron.unschedule('<name>');
