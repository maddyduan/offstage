-- ============================================================================
-- Migration 20261208000001_init
-- Clean-room rebuild of a reference creator-business app. Mirrors replica/schema.sql.
-- Apply: supabase db push  (or: psql "$DATABASE_URL" -f this-file)
-- Idempotency note: objects are CREATE [IF NOT EXISTS] where safe; reapplying
-- the whole file by hand will error on CREATE TABLE. Use the migration table.
-- ============================================================================
-- Offstage — PostgreSQL schema (Supabase-flavoured)
-- Derived from replica/recon.md v3 (26 screenshots, user's own account).
-- Conventions:
--   * money = integer minor units (cents) + ISO-4217 currency code; never float
--   * timestamps = timestamptz stored UTC; calendar due dates = date (no time)
--   * every owned row carries user_id -> profiles(id)
--   * RLS is the primary tenant boundary; child tables check via parent EXISTS
-- Run order: as-is. Requires pgcrypto + pg_trgm (both standard on Supabase).
-- ============================================================================

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- 1. Identity & configuration
-- ---------------------------------------------------------------------------

-- auth.users is managed by Supabase Auth. This row is our public mirror.
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  avatar_initials text,
  default_currency text not null default 'USD'
    check (default_currency ~ '^[A-Z]{3}$'),
  timezone text not null default 'UTC',       -- IANA zone for local reminder times
  invoice_next_number integer not null default 1 check (invoice_next_number > 0),
  deleted_at timestamptz,                    -- soft delete; hard purge after 30d
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- S25 Business Profile. Business Name and Full Name are distinct fields;
-- completeness is a UI warning on S15, deliberately NOT a DB constraint.
create table business_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references profiles(id) on delete cascade,
  business_name text,
  full_name text,
  tax_id_vat_number text,
  logo_path text,
  business_email text,
  phone_number text,
  website text,
  country text,
  city text,
  postal_code text,
  street_address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- S26: ACH details are a *record for invoice footer*, not a money rail.
-- account_number must be encrypted at rest by the app; store last4 for display.
create table payment_methods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  type text not null default 'us_bank_account'
    check (type in ('us_bank_account')),
  label text not null,
  bank_name text not null,
  account_type text not null default 'checking'
    check (account_type in ('checking', 'savings')),
  routing_number text not null check (routing_number ~ '^[0-9]{9}$'),
  account_number text not null,
  account_number_last4 text not null check (account_number_last4 ~ '^[0-9]{4}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on payment_methods (user_id);

-- S27 default currency lives on profiles; this is the 4+4 toggle board of S28.
create table notification_settings (
  user_id uuid primary key references profiles(id) on delete cascade,
  email_upcoming_deliverables boolean not null default true,   -- 3 days before
  email_overdue_deliverables boolean not null default true,    -- daily
  email_overdue_invoices boolean not null default true,        -- once at 7+ days
  email_invoice_reminders boolean not null default false,      -- due / +7 / +14
  inapp_prospects boolean not null default true,
  inapp_deals boolean not null default true,
  inapp_deliverables boolean not null default true,
  inapp_invoices boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Pro ($39/mo) gate. Basic is free; no feature flags stored on rows.
create table subscriptions (
  user_id uuid primary key references profiles(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  plan text not null default 'basic' check (plan in ('basic', 'pro')),
  status text not null default 'active'
    check (status in ('active', 'trialing', 'past_due', 'canceled')),
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

-- Stripe webhook de-duplication (idempotency).
create table webhook_events (
  provider text not null,
  event_id text not null,
  received_at timestamptz not null default now(),
  primary key (provider, event_id)
);

-- ---------------------------------------------------------------------------
-- 2. CRM entities
-- ---------------------------------------------------------------------------

create table clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  email text,
  phone text,
  company text,
  role text,
  billing_email text,
  billing_address text,
  vat_tax_id text,
  notes text check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on clients (user_id, company);
create index on clients (user_id, name);

create table prospects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  client_id uuid references clients(id) on delete set null,
  brand_name text not null,
  source text not null default 'outbound'
    check (source in ('outbound', 'inbound')),
  stage text not null default 'to_pitch'
    check (stage in ('to_pitch', 'pitched', 'in_conversation',
                     'negotiating', 'confirmed', 'follow_up')),
  contact_platform text,
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high')),
  follow_up_date date,
  notes text check (char_length(notes) <= 5000),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on prospects (user_id, stage) where not archived;
create index on prospects (user_id, follow_up_date) where not archived;

-- ---------------------------------------------------------------------------
-- 3. Deals & deliverables (the licensing domain)
-- ---------------------------------------------------------------------------

create table deals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  client_id uuid not null references clients(id) on delete restrict,
  prospect_id uuid references prospects(id) on delete set null,  -- F03 traceability
  brand_name text not null,
  campaign_title text,
  pricing_type text not null default 'fixed'
    check (pricing_type in ('fixed', 'per_deliverable')),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  deal_total_cents integer not null default 0 check (deal_total_cents >= 0),
  contract_status text not null default 'not_required'
    check (contract_status in ('not_required', 'not_sent', 'sent',
                               'signed', 'declined')),
  usage_organic boolean not null default true,
  usage_paid_ads boolean not null default false,
  usage_whitelisting boolean not null default false,
  usage_full_buyout boolean not null default false,
  exclusivity text not null default 'none'
    check (exclusivity in ('none', 'has')),
  reference_links jsonb not null default '[]'::jsonb,
  notes text check (char_length(notes) <= 5000),
  status text not null default 'confirmed'
    check (status in ('confirmed', 'in_progress', 'due_soon', 'overdue',
                      'completed', 'cancelled', 'invoiced', 'paid')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on deals (user_id, status);
create index on deals (user_id, client_id);
create index on deals (user_id, created_at desc);
create index on deals (user_id, brand_name);

create table deliverables (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  deal_id uuid not null references deals(id) on delete cascade,
  platforms text[] not null default '{}',
  content_type text
    check (content_type in ('reel', 'story', 'post', 'carousel', 'photo')),
  title text,
  rate_cents integer not null default 0 check (rate_cents >= 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  draft_due_date date,
  post_date date,
  revision_limit integer not null default 0 check (revision_limit >= 0),
  revisions_count integer not null default 0 check (revisions_count >= 0),
  status text not null default 'to_do'
    check (status in ('to_do', 'in_progress', 'submitted', 'approved', 'posted')),
  needs_attention boolean not null default false,
  posted_at timestamptz,
  notes text check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint platforms_whitelist check (
    platforms <@ array['instagram','tiktok','youtube','youtube_shorts',
                       'facebook','pinterest','x_twitter','linkedin']::text[]
  ),
  constraint draft_before_post check (
    draft_due_date is null or post_date is null or draft_due_date <= post_date
  ),
  -- Exceeding revision_limit is NOT blocked: it flips needs_attention (S11).
  -- Enforced in the API/next `mark-needs-attention` trigger, not a CHECK.
);
create index on deliverables (user_id, draft_due_date);
create index on deliverables (user_id, post_date);
create index on deliverables (user_id, status);
create index on deliverables (deal_id);

-- ---------------------------------------------------------------------------
-- 4. Invoicing & money tracking
-- ---------------------------------------------------------------------------

create table invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  client_id uuid not null references clients(id) on delete restrict,
  deal_id uuid references deals(id) on delete set null,
  payment_method_id uuid references payment_methods(id) on delete set null,
  invoice_number text not null,
  issue_date date not null default current_date,
  payment_terms text not null default 'net_30'
    check (payment_terms in ('due_on_receipt','net_7','net_15',
                             'net_30','net_60','net_90')),
  due_date date not null,
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  tax_rate numeric(6,4) not null default 0
    check (tax_rate >= 0 and tax_rate < 1),
  client_notes text check (char_length(client_notes) <= 5000),
  status text not null default 'draft'
    check (status in ('draft','sent','overdue','partial','paid','voided')),
  subtotal_cents integer not null default 0 check (subtotal_cents >= 0),
  tax_cents integer not null default 0 check (tax_cents >= 0),
  total_cents integer not null default 0 check (total_cents >= 0),
  amount_paid_cents integer not null default 0 check (amount_paid_cents >= 0),
  public_token uuid,                          -- shareable invoice link
  sent_at timestamptz,
  paid_at timestamptz,
  voided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invoice_number_unique_per_user unique (user_id, invoice_number),
  constraint paid_not_exceeds_total check (amount_paid_cents <= total_cents)
);
create index on invoices (user_id, status);
create index on invoices (user_id, client_id);
create index on invoices (user_id, due_date);
create index on invoices (deal_id);
create unique index on invoices (public_token) where public_token is not null;

create table invoice_line_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  description text not null,
  quantity numeric(10,2) not null default 1 check (quantity > 0),
  unit_price_cents integer not null check (unit_price_cents >= 0),
  sort_order smallint not null default 0,
  created_at timestamptz not null default now()
);
create index on invoice_line_items (invoice_id);

-- S22/S23. Currency is inherited from the linked deal (help text on S23).
create table expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  deal_id uuid references deals(id) on delete set null,
  transaction_name text not null,
  date date not null default current_date,
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  category text not null default 'other',
  notes text check (char_length(notes) <= 5000),
  receipt_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on expenses (user_id, date);
create index on expenses (user_id, category);
create index on expenses (deal_id);

-- ---------------------------------------------------------------------------
-- 5. Notifications, attachments
-- ---------------------------------------------------------------------------

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  type text not null,
  channel text not null default 'in_app'
    check (channel in ('in_app', 'email')),
  title text not null,
  body text,
  entity_type text,
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on notifications (user_id, read_at, created_at desc);

-- One row per (rule, entity, date, channel). The unique key is the
-- idempotency guard for scheduled reminders — a job may run twice safely.
create table notification_dispatches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  rule text not null,
  entity_type text not null,
  entity_id uuid not null,
  scheduled_for date not null,
  channel text not null check (channel in ('email', 'in_app')),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (rule, entity_type, entity_id, scheduled_for, channel)
);
create index on notification_dispatches (scheduled_for) where sent_at is null;

create table attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  owner_type text not null
    check (owner_type in ('deal','deliverable','invoice','client','business_profile')),
  owner_id uuid not null,                    -- polymorphic: no FK by design
  kind text not null check (kind in ('link', 'file')),
  name text,
  url_or_path text not null,
  size_bytes integer check (size_bytes <= 5242880),  -- 5MB hard cap (S10)
  mime_type text,
  created_at timestamptz not null default now()
);
create index on attachments (user_id, owner_type, owner_id);

-- ---------------------------------------------------------------------------
-- 6. Triggers: derived values that must never drift
-- ---------------------------------------------------------------------------

create or replace function touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch before update on profiles
  for each row execute function touch_updated_at();
create trigger business_profiles_touch before update on business_profiles
  for each row execute function touch_updated_at();
create trigger payment_methods_touch before update on payment_methods
  for each row execute function touch_updated_at();
create trigger clients_touch before update on clients
  for each row execute function touch_updated_at();
create trigger prospects_touch before update on prospects
  for each row execute function touch_updated_at();
create trigger deals_touch before update on deals
  for each row execute function touch_updated_at();
create trigger deliverables_touch before update on deliverables
  for each row execute function touch_updated_at();
create trigger invoices_touch before update on invoices
  for each row execute function touch_updated_at();
create trigger expenses_touch before update on expenses
  for each row execute function touch_updated_at();

-- Payment Terms -> Due Date (S15 auto-calculation, re-runs on term change).
create or replace function set_invoice_due_date() returns trigger
language plpgsql as $$
begin
  new.due_date := new.issue_date + case new.payment_terms
    when 'due_on_receipt' then 0
    when 'net_7'  then 7
    when 'net_15' then 15
    when 'net_30' then 30
    when 'net_60' then 60
    when 'net_90' then 90
    else 30 end;
  return new;
end;
$$;
create trigger invoices_due_date
  before insert or update of issue_date, payment_terms on invoices
  for each row execute function set_invoice_due_date();

-- Atomic per-user invoice numbering. Race-safe via row lock.
create or replace function next_invoice_number(p_user uuid) returns text
language plpgsql as $$
declare n integer;
begin
  update profiles
     set invoice_next_number = invoice_next_number + 1
   where id = p_user
  returning invoice_next_number - 1 into n;
  return lpad(n::text, 5, '0');
end;
$$;

-- Line items -> subtotal / tax / total, and derived status by paid amount.
create or replace function sync_invoice_totals() returns trigger
language plpgsql as $$
declare
  v_inv uuid;
  v_sub integer;
  v_tax integer;
  v_rate numeric(6,4);
  v_paid integer;
begin
  if tg_op = 'DELETE' then v_inv := old.invoice_id;
  else v_inv := new.invoice_id; end if;

  select coalesce(sum(round(quantity * unit_price_cents)), 0)
    into v_sub
    from invoice_line_items where invoice_id = v_inv;

  select coalesce(tax_rate, 0), coalesce(amount_paid_cents, 0)
    into v_rate, v_paid
    from invoices where id = v_inv;
  -- Parent may already be gone on cascade delete; bail instead of writing NULL.
  if not found then return null; end if;

  v_tax := round(v_sub * v_rate);

  update invoices
     set subtotal_cents = v_sub,
         tax_cents = v_tax,
         total_cents = v_sub + v_tax,
         status = case
           when status = 'voided' then status
           when status = 'draft' then status
           when v_paid >= v_sub + v_tax then 'paid'
           when v_paid > 0 then 'partial'
           else status
         end,
         paid_at = case
           when v_paid >= v_sub + v_tax then coalesce(paid_at, now())
           else paid_at
         end
   where id = v_inv;
  return null;
end;
$$;
create trigger line_items_sync_totals
  after insert or update or delete on invoice_line_items
  for each row execute function sync_invoice_totals();

-- Rate -> deal total when pricing_type = 'per_deliverable' (S20 help text).
-- Handles deal_id changes on UPDATE by recomputing both sides.
create or replace function sync_deal_total() returns trigger
language plpgsql as $$
declare v_old uuid; v_new uuid; d record;
begin
  -- OLD is unassigned on INSERT and NEW on DELETE; never read the wrong one.
  if tg_op = 'INSERT' then
    v_new := new.deal_id;
  elsif tg_op = 'DELETE' then
    v_old := old.deal_id;
  else
    v_old := old.deal_id;
    v_new := new.deal_id;
  end if;

  for d in
    select id from deals
     where id in (v_old, v_new) and pricing_type = 'per_deliverable'
  loop
    update deals
       set deal_total_cents = coalesce(
             (select sum(rate_cents) from deliverables where deal_id = d.id), 0)
     where id = d.id;
  end loop;
  return null;
end;
$$;
create trigger deliverables_sync_total
  after insert or update or delete on deliverables
  for each row execute function sync_deal_total();

-- ---------------------------------------------------------------------------
-- 7. Row Level Security — the tenant boundary
-- ---------------------------------------------------------------------------

alter table profiles             enable row level security;
alter table business_profiles    enable row level security;
alter table payment_methods      enable row level security;
alter table notification_settings enable row level security;
alter table subscriptions        enable row level security;
alter table clients              enable row level security;
alter table prospects            enable row level security;
alter table deals                enable row level security;
alter table deliverables         enable row level security;
alter table invoices             enable row level security;
alter table invoice_line_items   enable row level security;
alter table expenses             enable row level security;
alter table notifications        enable row level security;
alter table notification_dispatches enable row level security;
alter table attachments          enable row level security;

-- Owner-direct tables.
create policy own on profiles for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy own on business_profiles for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on payment_methods for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on notification_settings for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on subscriptions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on clients for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on prospects for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on deals for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on deliverables for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on invoices for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on expenses for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on notifications for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on notification_dispatches for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own on attachments for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Child table without user_id: authorise through parent.
create policy via_invoice on invoice_line_items for all to authenticated
  using (exists (select 1 from invoices i
                  where i.id = invoice_id and i.user_id = auth.uid()))
  with check (exists (select 1 from invoices i
                       where i.id = invoice_id and i.user_id = auth.uid()));

-- Security-definer accessor for the public shareable invoice link.
-- Never open the invoices table to anon; expose only this curated payload.
create or replace function get_public_invoice(p_token uuid)
returns jsonb language plpgsql security definer
set search_path = public, pg_temp as $$
declare v jsonb;
begin
  select jsonb_build_object(
    'invoice_number', i.invoice_number,
    'issue_date', i.issue_date,
    'due_date', i.due_date,
    'currency', i.currency,
    'status', i.status,
    'client_notes', i.client_notes,
    'business', jsonb_build_object(
      'name', b.business_name, 'full_name', b.full_name,
      'email', b.business_email, 'phone', b.phone_number,
      'address', b.street_address, 'city', b.city,
      'postal_code', b.postal_code, 'country', b.country,
      'tax_id', b.tax_id_vat_number, 'logo_path', b.logo_path),
    'client', jsonb_build_object('name', c.name, 'email', c.billing_email),
    'payment', jsonb_build_object(
      'label', pm.label, 'bank', pm.bank_name,
      'account', pm.account_number_last4),
    'line_items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'description', li.description, 'quantity', li.quantity,
        'unit_price_cents', li.unit_price_cents)
        order by li.sort_order)
      from invoice_line_items li where li.invoice_id = i.id), '[]'::jsonb),
    'subtotal_cents', i.subtotal_cents,
    'tax_cents', i.tax_cents,
    'total_cents', i.total_cents
  ) into v
  from invoices i
  left join business_profiles b on b.user_id = i.user_id
  left join clients c on c.id = i.client_id
  left join payment_methods pm on pm.id = i.payment_method_id
  where i.public_token = p_token and i.status <> 'voided';
  return v;
end;
$$;
revoke all on function get_public_invoice(uuid) from public;
grant execute on function get_public_invoice(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 8. Deferred integrity (orphan cleanup, soft-delete purge)
-- ---------------------------------------------------------------------------
-- Polymorphic attachments cannot FK. A daily job deletes rows whose owner no
-- longer exists, and purges profiles where deleted_at < now() - interval '30 days'.
-- Business logic for the reconciliation warning (invoice total <> deal total)
-- intentionally lives in the API layer, not a CHECK: over-invoicing is allowed.
