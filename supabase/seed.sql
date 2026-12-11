-- ============================================================================
-- Seed — realistic FAKE data only. No real people, brands or emails.
-- Run: supabase db reset   (applies migrations then this file)
-- Two users: user A owns the demo data; user B is an empty second tenant used
-- by tests/rls_isolation.sql to prove cross-tenant reads return nothing.
-- Password for both (LOCAL DEV ONLY): offstage-demo-2026
-- ============================================================================

-- auth.users rows. Supabase's own signup path works too; these two make the
-- demo immediately browsable and give the isolation test two identities.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password,
                        email_confirmed_at, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000',
   '11111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated',
   'demo-a@offstage.test', crypt('offstage-demo-2026', gen_salt('bf')),
   now(), now(), now()),
  ('00000000-0000-0000-0000-000000000000',
   '22222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated',
   'demo-b@offstage.test', crypt('offstage-demo-2026', gen_salt('bf')),
   now(), now(), now())
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider,
                             last_sign_in_at, created_at, updated_at)
values
  (gen_random_uuid(), '11111111-1111-4111-8111-111111111111',
   '11111111-1111-4111-8111-111111111111',
   '{"sub":"11111111-1111-4111-8111-111111111111","email":"demo-a@offstage.test"}'::jsonb,
   'email', now(), now(), now()),
  (gen_random_uuid(), '22222222-2222-4222-8222-222222222222',
   '22222222-2222-4222-8222-222222222222',
   '{"sub":"22222222-2222-4222-8222-222222222222","email":"demo-b@offstage.test"}'::jsonb,
   'email', now(), now(), now())
on conflict (provider_id, provider) do nothing;

-- Profiles mirror
insert into profiles (id, full_name, email, avatar_initials, default_currency, timezone)
values
  ('11111111-1111-4111-8111-111111111111', 'Avery Stone', 'demo-a@offstage.test',
   'AS', 'USD', 'America/New_York'),
  ('22222222-2222-4222-8222-222222222222', 'Blake Quinn', 'demo-b@offstage.test',
   'BQ', 'USD', 'Europe/London')
on conflict (id) do nothing;

insert into notification_settings (user_id, email_invoice_reminders)
values ('11111111-1111-4111-8111-111111111111', true),
       ('22222222-2222-4222-8222-222222222222', false)
on conflict (user_id) do nothing;

insert into subscriptions (user_id, plan, status)
values ('11111111-1111-4111-8111-111111111111', 'basic', 'active'),
       ('22222222-2222-4222-8222-222222222222', 'basic', 'active')
on conflict (user_id) do nothing;

insert into business_profiles (user_id, business_name, full_name, business_email,
                               street_address, city, postal_code, country)
values ('11111111-1111-4111-8111-111111111111', 'Stone Creative Studio', 'Avery Stone',
        'billing@stonecreative.test', '18 Harbor Street', 'Portland', '04101', 'US')
on conflict (user_id) do nothing;

insert into payment_methods (user_id, label, bank_name, account_type,
                             routing_number, account_number, account_number_last4)
values ('11111111-1111-4111-8111-111111111111', 'Studio checking',
        'First Demo Bank', 'checking', '021000021', '000123456789', '6789')
on conflict do nothing;

-- Clients (fake companies)
insert into clients (id, user_id, name, company, email, billing_email, billing_address, notes)
values
  ('c1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111',
   'Maya Chen', 'Northwind Coffee', 'maya@northwind coffee.test',
   'ap@northwind coffee.test', '220 Roast Row, Seattle, WA', 'Prefers email for approvals.'),
  ('c1000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111',
   'Dev Patel', 'Atlas Audio', 'dev@atlasaudio.test',
   'finance@atlasaudio.test', '9 Signal Way, Austin, TX', ''),
  ('c1000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111',
   'Sofia Reyes', 'Bloom Skincare', 'sofia@bloomskin.test',
   'accounts@bloomskin.test', '4 Garden Lane, Denver, CO', 'Usage rights usually negotiated.');

-- Prospects
insert into prospects (user_id, client_id, brand_name, source, stage,
                       contact_platform, priority, follow_up_date, notes)
values
  ('11111111-1111-4111-8111-111111111111', 'c1000000-0000-4000-8000-000000000003',
   'Bloom Skincare', 'inbound', 'negotiating', 'instagram', 'high',
   current_date + 2, 'Waiting on usage-rights answer.'),
  ('11111111-1111-4111-8111-111111111111', null,
   'Vertex Outdoors', 'outbound', 'to_pitch', 'linkedin', 'medium',
   current_date + 6, ''),
  ('11111111-1111-4111-8111-111111111111', null,
   'Harbor Books', 'inbound', 'in_conversation', 'email', 'low',
   current_date + 1, 'Small pilot budget.');

-- Deals (one per_deliverable so the rate->total trigger is exercised)
insert into deals (id, user_id, client_id, brand_name, campaign_title, pricing_type,
                   currency, contract_status, usage_organic, usage_paid_ads,
                   usage_whitelisting, status)
values
  ('d2000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111',
   'c1000000-0000-4000-8000-000000000001', 'Northwind Coffee', 'Winter launch',
   'per_deliverable', 'USD', 'signed', true, true, false, 'in_progress'),
  ('d2000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111',
   'c1000000-0000-4000-8000-000000000002', 'Atlas Audio', 'Headphone review series',
   'per_deliverable', 'USD', 'sent', true, false, false, 'confirmed'),
  ('d2000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111',
   'c1000000-0000-4000-8000-000000000003', 'Bloom Skincare', 'Summer glow',
   'fixed', 'USD', 'not_required', true, false, false, 'due_soon');

-- Deliverables. The trigger sync_deal_total() sums rate_cents for the first two.
insert into deliverables (user_id, deal_id, platforms, content_type, title,
                          rate_cents, draft_due_date, post_date, revision_limit, status)
values
  ('11111111-1111-4111-8111-111111111111',
   'd2000000-0000-4000-8000-000000000001',
   array['instagram','tiktok'], 'reel', 'Intro reel',
   60000, current_date - 2, current_date + 2, 2, 'submitted'),
  ('11111111-1111-4111-8111-111111111111',
   'd2000000-0000-4000-8000-000000000001',
   array['instagram'], 'carousel', 'Recipe carousel',
   40000, current_date + 5, current_date + 8, 1, 'to_do'),
  ('11111111-1111-4111-8111-111111111111',
   'd2000000-0000-4000-8000-000000000002',
   array['youtube'], 'post', 'Long-form review',
   240000, current_date + 9, current_date + 14, 3, 'in_progress');

-- Invoices. i1 is balanced against deal 1 ($1000 = 600+400); i2 is overdue;
-- i3 is deliberately over-invoiced so the S18 warning can be demonstrated.
insert into invoices (id, user_id, client_id, deal_id, payment_method_id,
                      invoice_number, issue_date, payment_terms, currency,
                      tax_rate, status, amount_paid_cents, public_token)
values
  ('e3000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111',
   'c1000000-0000-4000-8000-000000000001',
   'd2000000-0000-4000-8000-000000000001',
   (select id from payment_methods limit 1),
   '00001', current_date - 20, 'net_30', 'USD', 0, 'sent', 40000,
   'aaaaaaa1-0000-4000-8000-000000000001'),
  ('e3000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111',
   'c1000000-0000-4000-8000-000000000002',
   'd2000000-0000-4000-8000-000000000002', null,
   '00002', current_date - 45, 'net_15', 'USD', 0, 'paid', 240000,
   'aaaaaaa2-0000-4000-8000-000000000002'),
  ('e3000000-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111',
   'c1000000-0000-4000-8000-000000000003',
   'd2000000-0000-4000-8000-000000000003', null,
   '00003', current_date - 3, 'net_30', 'USD', 0.085, 'draft', 0,
   'aaaaaaa3-0000-4000-8000-000000000003');

-- line items; sync_invoice_totals() recomputes subtotal/tax/total/paid status.
insert into invoice_line_items (invoice_id, description, quantity, unit_price_cents, sort_order)
values
  ('e3000000-0000-4000-8000-000000000001', 'Intro reel', 1, 60000, 0),
  ('e3000000-0000-4000-8000-000000000001', 'Recipe carousel', 1, 40000, 1),
  ('e3000000-0000-4000-8000-000000000002', 'Long-form review', 1, 240000, 0),
  ('e3000000-0000-4000-8000-000000000003', 'Summer campaign rights', 1, 85000, 0);

-- Keep the numbered counter ahead of the seeded invoices.
update profiles set invoice_next_number = 4
where id = '11111111-1111-4111-8111-111111111111';

-- Expenses
insert into expenses (user_id, deal_id, transaction_name, date, amount_cents,
                      currency, category, notes)
values
  ('11111111-1111-4111-8111-111111111111',
   'd2000000-0000-4000-8000-000000000001', 'Location rental',
   current_date - 4, 12000, 'USD', 'production', 'Studio day rate.'),
  ('11111111-1111-4111-8111-111111111111', null,
   'Editing software', current_date - 12, 2900, 'USD', 'software', '');

-- Notifications (in-app)
insert into notifications (user_id, type, title, body, entity_type)
values
  ('11111111-1111-4111-8111-111111111111', 'deliverable_due',
   'Draft due soon', 'Intro reel is due in three days.', 'deliverable'),
  ('11111111-1111-4111-8111-111111111111', 'invoice_overdue',
   'Invoice overdue', 'Invoice 00002 is past its due date.', 'invoice');

-- A deliberately over-invoiced deal: 200000 cents invoiced vs 100000 deal total.
insert into invoices (id, user_id, client_id, deal_id, invoice_number,
                      issue_date, payment_terms, currency, status)
values ('e3000000-0000-4000-8000-000000000009', '11111111-1111-4111-8111-111111111111',
        'c1000000-0000-4000-8000-000000000001',
        'd2000000-0000-4000-8000-000000000001', '00009',
        current_date - 1, 'net_30', 'USD', 'sent');
insert into invoice_line_items (invoice_id, description, quantity, unit_price_cents)
values ('e3000000-0000-4000-8000-000000000009', 'Additional usage rights', 1, 100000);
update profiles set invoice_next_number = 10
where id = '11111111-1111-4111-8111-111111111111';
