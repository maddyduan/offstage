-- ============================================================================
-- Migration 20261208000002_rpc_storage
-- Server-side reads that must not be done by trusting the client:
--   * dashboard aggregates (grouped by currency)
--   * cross-entity Ctrl-K search
--   * deal payment summary incl. the over-invoicing warning
--   * calendar bucketing
-- Plus Storage bucket for attachments/receipts/logos and the job audit log.
-- All RPCs are `security invoker` by default so RLS still applies.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Authorisation helper — one answer to "can this user do this to this row"
-- ---------------------------------------------------------------------------
create or replace function can_access(p_user uuid, p_owner uuid)
returns boolean language sql stable as $$
  select p_user is not null and p_user = p_owner;
$$;
revoke all on function can_access(uuid, uuid) from public;
grant execute on function can_access(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Dashboard — 6 KPIs + 6 widgets, money grouped by currency (never summed
--    across currencies). Uses RLS-scoped tables, so no user_id filter needed.
-- ---------------------------------------------------------------------------
create or replace function rpc_dashboard()
returns jsonb language plpgsql stable security invoker
set search_path = public, pg_temp as $$
declare v jsonb;
begin
  select jsonb_build_object(
    'kpis', jsonb_build_object(
      'activeProspects', (select count(*) from prospects where not archived),
      'dueThisWeek', (select count(*) from deliverables
                       where draft_due_date between current_date
                             and current_date + 7 and status <> 'posted'),
      'openDeals', (select count(*) from deals
                     where status in ('confirmed','in_progress','due_soon','overdue')),
      'expectedPipeline', (
        select coalesce(jsonb_agg(jsonb_build_object(
                 'currency', currency, 'cents', cents)) , '[]'::jsonb)
        from (select currency, sum(deal_total_cents)::integer as cents
                from deals
               where status in ('confirmed','in_progress','due_soon','overdue')
               group by currency) x),
      'monthlyIncome', (
        select coalesce(jsonb_agg(jsonb_build_object(
                 'currency', currency, 'cents', cents)), '[]'::jsonb)
        from (select currency, sum(amount_paid_cents)::integer as cents
                from invoices
               where paid_at >= date_trunc('month', current_date)
               group by currency) x),
      'monthlyExpenses', (
        select coalesce(jsonb_agg(jsonb_build_object(
                 'currency', currency, 'cents', cents)), '[]'::jsonb)
        from (select currency, sum(amount_cents)::integer as cents
                from expenses
               where date >= date_trunc('month', current_date)::date
               group by currency) x)
    ),
    'upcomingDeliverables', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'title', d.title, 'draft_due_date', d.draft_due_date,
        'post_date', d.post_date, 'status', d.status,
        'needs_attention', d.needs_attention,
        'brand_name', dl.brand_name)
        order by d.draft_due_date nulls last)
      from deliverables d join deals dl on dl.id = d.deal_id
      where d.status <> 'posted' and d.draft_due_date <= current_date + 14), '[]'::jsonb),
    'unpaidInvoices', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.invoice_number, 'due_date', i.due_date,
        'total_cents', i.total_cents, 'status', i.status,
        'currency', i.currency, 'client', c.name)
        order by i.due_date nulls last)
      from invoices i join clients c on c.id = i.client_id
      where i.status in ('sent','overdue','partial')), '[]'::jsonb),
    'activeProspectsList', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'brand_name', p.brand_name, 'stage', p.stage,
        'follow_up_date', p.follow_up_date, 'priority', p.priority)
        order by p.follow_up_date nulls last)
      from prospects p where not p.archived), '[]'::jsonb),
    'openDealsList', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'brand_name', d.brand_name, 'status', d.status,
        'deal_total_cents', d.deal_total_cents, 'currency', d.currency)
        order by d.updated_at desc)
      from deals d
      where d.status in ('confirmed','in_progress','due_soon','overdue')), '[]'::jsonb),
    'next7', coalesce((
      select jsonb_agg(jsonb_build_object(
        'date', d.draft_due_date, 'title', d.title, 'brand_name', dl.brand_name)
        order by d.draft_due_date)
      from deliverables d join deals dl on dl.id = d.deal_id
      where d.draft_due_date between current_date and current_date + 7), '[]'::jsonb),
    'reconciliationWarnings', coalesce((
      select jsonb_agg(jsonb_build_object('deal_id', s.deal_id,
                                         'invoiced_cents', s.invoiced,
                                         'deal_total_cents', s.deal_total))
      from (
        select d.id as deal_id,
               coalesce((select sum(i.total_cents) from invoices i
                          where i.deal_id = d.id and i.status <> 'voided'), 0) as invoiced,
               d.deal_total_cents
        from deals d
      ) s where s.invoiced > 0 and s.invoiced <> s.deal_total_cents), '[]'::jsonb)
  ) into v;
  return v;
end;
$$;
revoke all on function rpc_dashboard() from public;
grant execute on function rpc_dashboard() to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Deal summary — the S18 reconciliation warning. Over-invoicing is legal;
--    we surface the difference instead of blocking it in a CHECK constraint.
-- ---------------------------------------------------------------------------
create or replace function rpc_deal_summary(p_deal uuid)
returns jsonb language plpgsql stable security invoker
set search_path = public, pg_temp as $$
declare
  v_total integer; v_invoiced integer; v_paid integer; v_draft integer; v_count integer;
begin
  select deal_total_cents into v_total from deals where id = p_deal;
  if not found then raise exception 'deal not found or not visible'; end if;

  select coalesce(sum(total_cents), 0),
         coalesce(sum(amount_paid_cents), 0),
         coalesce(sum(total_cents) filter (where status = 'draft'), 0),
         count(*)
    into v_invoiced, v_paid, v_draft, v_count
    from invoices where deal_id = p_deal and status <> 'voided';

  return jsonb_build_object(
    'dealTotalCents', v_total,
    'invoicedCents', v_invoiced,
    'paidCents', v_paid,
    'unpaidCents', v_invoiced - v_paid,
    'draftCents', v_draft,
    'invoiceCount', v_count,
    'warning', case when v_invoiced > 0 and v_invoiced <> v_total
      then format('Invoice total (%s) differs from deal total (%s).',
                  v_invoiced, v_total) else null end
  );
end;
$$;
revoke all on function rpc_deal_summary(uuid) from public;
grant execute on function rpc_deal_summary(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Cross-entity search (Ctrl-K). pg_trgm + to_tsvector, no external service.
-- ---------------------------------------------------------------------------
create or replace function rpc_search(p_q text, p_limit integer default 20)
returns jsonb language plpgsql stable security invoker
set search_path = public, pg_temp as $$
declare q text := lower(trim(p_q)); lim integer := least(coalesce(p_limit,20), 50);
begin
  if q = '' then return '{"clients":[],"prospects":[],"deals":[],"invoices":[]}'::jsonb; end if;
  return jsonb_build_object(
    'clients', coalesce((
      select jsonb_agg(jsonb_build_object('id', id, 'label', name,
                       'sub', coalesce(company,'')) order by name)
      from (select id, name, company from clients
            where name ilike '%'||q||'%' or company ilike '%'||q||'%'
            limit lim) x), '[]'::jsonb),
    'prospects', coalesce((
      select jsonb_agg(jsonb_build_object('id', id, 'label', brand_name,
                       'sub', stage) order by brand_name)
      from (select id, brand_name, stage from prospects
            where not archived and (brand_name ilike '%'||q||'%'
               or coalesce(notes,'') ilike '%'||q||'%') limit lim) x), '[]'::jsonb),
    'deals', coalesce((
      select jsonb_agg(jsonb_build_object('id', id, 'label', brand_name,
                       'sub', coalesce(campaign_title,status)) order by brand_name)
      from (select id, brand_name, campaign_title, status from deals
            where brand_name ilike '%'||q||'%'
               or coalesce(campaign_title,'') ilike '%'||q||'%'
            limit lim) x), '[]'::jsonb),
    'invoices', coalesce((
      select jsonb_agg(jsonb_build_object('id', id, 'label', invoice_number,
                       'sub', status) order by invoice_number)
      from (select id, invoice_number, status from invoices
            where invoice_number ilike '%'||q||'%' limit lim) x), '[]'::jsonb)
  );
end;
$$;
revoke all on function rpc_search(text, integer) from public;
grant execute on function rpc_search(text, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Calendar — dated deliverables bucketed Today / Overdue / DueSoon /
--    Completed. Dates are calendar dates; no UTC shift.
-- ---------------------------------------------------------------------------
create or replace function rpc_calendar(p_from date, p_to date)
returns jsonb language plpgsql stable security invoker
set search_path = public, pg_temp as $$
declare v jsonb;
begin
  select jsonb_build_object(
    'counts', jsonb_build_object(
      'today', (select count(*) from deliverables
                 where draft_due_date = current_date and status <> 'posted'),
      'overdue', (select count(*) from deliverables
                   where draft_due_date < current_date and status <> 'posted'),
      'dueSoon', (select count(*) from deliverables
                   where draft_due_date between current_date + 1
                         and current_date + 7 and status <> 'posted'),
      'completed', (select count(*) from deliverables where status = 'posted')
    ),
    'events', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'date', d.draft_due_date, 'post_date', d.post_date,
        'title', d.title, 'brand_name', dl.brand_name,
        'status', d.status, 'needs_attention', d.needs_attention,
        'bucket', case
          when d.status = 'posted' then 'completed'
          when d.draft_due_date < current_date then 'overdue'
          when d.draft_due_date = current_date then 'today'
          else 'due_soon' end)
        order by d.draft_due_date, d.title)
      from deliverables d join deals dl on dl.id = d.deal_id
      where d.draft_due_date between p_from and p_to
         or d.post_date between p_from and p_to), '[]'::jsonb)
  ) into v;
  return v;
end;
$$;
revoke all on function rpc_calendar(date, date) from public;
grant execute on function rpc_calendar(date, date) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Storage — one private bucket. 5MB cap, MIME allowlist enforced by the
--    signed-upload Edge Function (client never picks a path).
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('attachments', 'attachments', false, 5242880,
        array['image/png','image/jpeg','image/webp','application/pdf']::text[])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Objects are laid out as {user_id}/{owner_type}/{owner_id}/{uuid}-{filename}.
-- First path segment must be the caller's uid -> RLS without a join.
create policy "own folder read" on storage.objects for select to authenticated
  using (bucket_id = 'attachments'
         and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own folder insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'attachments'
              and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own folder update" on storage.objects for update to authenticated
  using (bucket_id = 'attachments'
         and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own folder delete" on storage.objects for delete to authenticated
  using (bucket_id = 'attachments'
         and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- 7. Job audit log — service-role only. Retries/dead-letter live here.
-- ---------------------------------------------------------------------------
create table if not exists job_runs (
  id uuid primary key default gen_random_uuid(),
  job text not null,
  run_key text not null,
  status text not null default 'running'
    check (status in ('running','success','failed','dead_letter')),
  attempts integer not null default 1,
  last_error text,
  payload jsonb,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  unique (job, run_key)
);
alter table job_runs enable row level security;  -- no policies = service role only

-- ---------------------------------------------------------------------------
-- 8. pg_trgm indexes for the LIKE-based search above
-- ---------------------------------------------------------------------------
create index if not exists clients_name_trgm on clients using gin (name gin_trgm_ops);
create index if not exists prospects_brand_trgm on prospects using gin (brand_name gin_trgm_ops);
create index if not exists deals_brand_trgm on deals using gin (brand_name gin_trgm_ops);
