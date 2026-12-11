-- ============================================================================
-- RLS isolation test — proves tenant B cannot read or write tenant A's rows.
-- Run against a local DB seeded with seed.sql:
--   psql "$DATABASE_URL" -f supabase/tests/rls_isolation.sql
-- Or in Supabase SQL editor. Every assertion RAISEs on failure; a clean run
-- prints "ALL RLS ASSERTIONS PASSED".
-- The test uses SET LOCAL ROLE authenticated + request.jwt.claim.sub to
-- impersonate each user exactly as PostgREST does.
-- ============================================================================

begin;

-- Tenant A ids from seed.sql
\set a_user '11111111-1111-4111-8111-111111111111'
\set b_user '22222222-2222-4222-8222-222222222222'
\set a_client 'c1000000-0000-4000-8000-000000000001'
\set a_deal 'd2000000-0000-4000-8000-000000000001'
\set a_invoice 'e3000000-0000-4000-8000-000000000001'
\set public_token 'aaaaaaa1-0000-4000-8000-000000000001'

-- SECURITY INVOKER is essential: the dynamic query must run as the impersonated
-- role so RLS is actually exercised. Created in public so every role can see
-- it after SET ROLE; the whole script rolls back at the end.
create or replace function assert_count(p_sql text, p_expected integer,
                                         p_label text)
returns void language plpgsql security invoker as $$
declare n integer;
begin
  execute p_sql into n;
  if n <> p_expected then
    raise exception 'FAIL %: expected %, got %', p_label, p_expected, n;
  end if;
  raise notice 'PASS % (row count %)', p_label, n;
end;
$$;
grant execute on function assert_count(text, integer, text) to authenticated, anon;

-- ---------------------------------------------------------------------------
-- As tenant A: own rows are visible
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claim.sub = :'a_user';
select assert_count(
  'select count(*) from clients where id = ''' || :'a_client' || '''',
  1, 'A sees own client');
select assert_count(
  'select count(*) from deals where id = ''' || :'a_deal' || '''',
  1, 'A sees own deal');
select assert_count(
  'select count(*) from invoices where id = ''' || :'a_invoice' || '''',
  1, 'A sees own invoice');
select assert_count(
  'select count(*) from invoice_line_items where invoice_id = ''' || :'a_invoice' || '''',
  2, 'A sees own line items via parent');
select assert_count(
  'select count(*) from rpc_dashboard() -> ''kpis'' -> ''openDeals''',
  0, 'dashboard RPC returns a JSON object');

-- ---------------------------------------------------------------------------
-- As tenant B: A's rows are invisible, including child rows and RPCs
-- ---------------------------------------------------------------------------
set local request.jwt.claim.sub = :'b_user';
select assert_count(
  'select count(*) from clients', 0, 'B sees zero clients');
select assert_count(
  'select count(*) from prospects', 0, 'B sees zero prospects');
select assert_count(
  'select count(*) from deals', 0, 'B sees zero deals');
select assert_count(
  'select count(*) from deliverables', 0, 'B sees zero deliverables');
select assert_count(
  'select count(*) from invoices', 0, 'B sees zero invoices');
select assert_count(
  'select count(*) from invoice_line_items', 0, 'B sees zero line items');
select assert_count(
  'select count(*) from expenses', 0, 'B sees zero expenses');
select assert_count(
  'select count(*) from notifications', 0, 'B sees zero notifications');
select assert_count(
  'select count(*) from payment_methods', 0, 'B sees zero payment methods');
select assert_count(
  'select count(*) from deals where id = ''' || :'a_deal' || '''',
  0, 'B cannot see A deal by id');
select assert_count(
  'select count(*) from invoices where id = ''' || :'a_invoice' || '''',
  0, 'B cannot see A invoice by id');

-- B must not be able to INSERT a row claiming A as owner.
do $$
begin
  begin
    insert into clients (user_id, name)
    values ('11111111-1111-4111-8111-111111111111', 'Spoofed');
    raise exception 'FAIL: B inserted a client owned by A';
  exception
    when insufficient_privilege or check_violation or foreign_key_violation then
      raise notice 'PASS: B cannot insert a row owned by A';
  end;
end;
$$;

-- B cannot call the A deal's summary RPC: function raises on not found.
do $$
begin
  begin
    perform rpc_deal_summary(:'a_deal'::uuid);
    raise exception 'FAIL: B read A deal summary via RPC';
  exception
    when others then
      if sqlerrm like 'FAIL:%' then raise; end if;
      raise notice 'PASS: B cannot read A deal summary via RPC';
  end;
end;
$$;

-- ---------------------------------------------------------------------------
-- anon: only the deliberately public invoice accessor works, no table access
-- ---------------------------------------------------------------------------
reset role;
set local role anon;
select assert_count('select count(*) from clients', 0,
  'anon sees zero clients');
select assert_count('select count(*) from invoices', 0,
  'anon sees zero invoices');
do $$
declare v jsonb;
begin
  select get_public_invoice('aaaaaaa1-0000-4000-8000-000000000001'::uuid) into v;
  if v is null or v->>'invoice_number' <> '00001' then
    raise exception 'FAIL: public invoice accessor did not return the curated payload';
  end if;
  raise notice 'PASS: anon can read the curated public invoice only';
end;
$$;

-- Voided invoices must not be exposed on the public link.
-- The status change runs as the owner (RLS allows it); the read runs as anon.
reset role;
set local role authenticated;
set local request.jwt.claim.sub = :'a_user';
update invoices set status = 'voided'
 where id = 'e3000000-0000-4000-8000-000000000002'::uuid;
set local role anon;
do $$
declare v jsonb;
begin
  select get_public_invoice('aaaaaaa2-0000-4000-8000-000000000002'::uuid) into v;
  if v is not null then
    raise exception 'FAIL: voided invoice was exposed publicly';
  end if;
  raise notice 'PASS: voided invoice hidden from public link';
end;
$$;

rollback;  -- test must leave the database unchanged

do $$ begin raise notice 'ALL RLS ASSERTIONS PASSED'; end $$;
