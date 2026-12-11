-- ============================================================================
-- Migration 20261208000003_auth_trigger
-- Supabase Auth owns auth.users. Every new signup must materialise our mirror
-- rows in one atomic transaction, otherwise every FK to profiles(id) fails.
-- Runs as security definer (trigger on auth schema needs elevated privileges).
-- ============================================================================

create or replace function handle_new_user()
returns trigger language plpgsql security definer
set search_path = public, pg_temp as $$
begin
  insert into public.profiles (id, full_name, email, avatar_initials)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    upper(left(coalesce(new.raw_user_meta_data->>'full_name', 'CF'), 2))
  )
  on conflict (id) do nothing;

  insert into public.notification_settings (user_id) values (new.id)
  on conflict (user_id) do nothing;

  insert into public.subscriptions (user_id, plan, status) values (new.id, 'basic', 'active')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Deleting an auth user cascades to profiles via FK (on delete cascade), which
-- cascades to every owned table. Storage objects are purged by the cleanup job.
