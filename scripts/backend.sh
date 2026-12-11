#!/usr/bin/env bash
# Backend lifecycle helpers. Requires the Supabase CLI (https://supabase.com/docs/guides/local-development).
# Usage:  bash scripts/backend.sh <command>
set -euo pipefail
cd "$(dirname "$0")/.."

cmd="${1:-}"
case "$cmd" in
  local)
    echo "> Starting local Supabase (Docker required)"; supabase start ;;
  reset)
    echo "> Applying migrations + seed"; supabase db reset ;;
  push)
    echo "> Pushing migrations to the linked hosted project"; supabase db push ;;
  test-rls)
    echo "> Running RLS isolation assertions"
    DB_URL=$(supabase status -oenv 2>/dev/null | grep '^DB_URL=' | cut -d= -f2- || true)
    if [ -n "$DB_URL" ]; then psql "$DB_URL" -f supabase/tests/rls_isolation.sql
    else echo "Local DB URL not found. Run 'supabase start' first."; exit 1; fi ;;
  deploy-functions)
    echo "> Deploying Edge Functions (needs SUPABASE_ACCESS_TOKEN, --no-verify-jwt handled per function)"
    for fn in billing-checkout billing-portal stripe-webhook invoice-send invoice-pdf sign-upload account scheduled-jobs; do
      supabase functions deploy "$fn"
    done ;;
  secrets)
    echo "> Set one Edge Function secret from .env.local: bash scripts/backend.sh secrets KEY [FUNCTION]"
    key="${2:-}"; fn="${3:-billing-checkout}"
    if [ -z "$key" ]; then echo "Provide a key name"; exit 1; fi
    val=$(grep "^${key}=" .env.local | cut -d= -f2- || true)
    if [ -z "$val" ]; then echo "$key not set in .env.local"; exit 1; fi
    supabase secrets set "${key}=${val}" ;;
  *)
    echo "Commands: local | reset | push | test-rls | deploy-functions | secrets KEY [FUNCTION]"; exit 1 ;;
esac
