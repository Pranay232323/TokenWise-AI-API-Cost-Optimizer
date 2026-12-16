-- TokenWise Day 6: Zero-login post-results lead capture + public share lookup
-- Safe to run in Supabase SQL Editor after 202612160001_initial_schema.sql.

create table if not exists public.lead_reports (
  id uuid primary key default gen_random_uuid(),
  email text not null check (char_length(trim(email)) between 3 and 254),
  company_name text null check (company_name is null or char_length(trim(company_name)) <= 120),
  role text null check (role is null or char_length(trim(role)) <= 120),
  monthly_spend_band text null check (
    monthly_spend_band is null or monthly_spend_band in (
      'under_500',
      '500_to_2000',
      '2000_to_10000',
      'over_10000'
    )
  ),
  report_title text not null check (char_length(trim(report_title)) between 1 and 140),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  token_prefix text not null check (char_length(token_prefix) between 6 and 16),
  workloads_snapshot jsonb not null check (
    jsonb_typeof(workloads_snapshot) = 'array'
    and jsonb_array_length(workloads_snapshot) >= 1
  ),
  catalog_version text not null,
  catalog_verified_date text not null,
  wants_price_drop_alerts boolean not null default false,
  wants_meterline_call boolean not null default false,
  estimated_monthly_baseline_usd numeric null,
  estimated_monthly_savings_usd numeric null,
  created_at timestamptz not null default now(),
  expires_at timestamptz null,
  revoked_at timestamptz null
);

create index if not exists idx_lead_reports_token_hash
  on public.lead_reports (token_hash);

create index if not exists idx_lead_reports_created_at
  on public.lead_reports (created_at desc);

-- Strict RLS with ZERO public table SELECT/INSERT/UPDATE/DELETE policies so
-- lead email and company details are never readable over PostgREST.
alter table public.lead_reports enable row level security;

create or replace function public.create_lead_shared_report(
  p_email text,
  p_company_name text,
  p_role text,
  p_monthly_spend_band text,
  p_report_title text,
  p_token_hash text,
  p_token_prefix text,
  p_workloads_snapshot jsonb,
  p_catalog_version text,
  p_catalog_verified_date text,
  p_wants_price_drop_alerts boolean,
  p_wants_meterline_call boolean,
  p_estimated_monthly_baseline_usd numeric,
  p_estimated_monthly_savings_usd numeric
)
returns table (
  id uuid,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  insert into public.lead_reports (
    email,
    company_name,
    role,
    monthly_spend_band,
    report_title,
    token_hash,
    token_prefix,
    workloads_snapshot,
    catalog_version,
    catalog_verified_date,
    wants_price_drop_alerts,
    wants_meterline_call,
    estimated_monthly_baseline_usd,
    estimated_monthly_savings_usd
  )
  values (
    trim(p_email),
    nullif(trim(coalesce(p_company_name, '')), ''),
    nullif(trim(coalesce(p_role, '')), ''),
    p_monthly_spend_band,
    trim(p_report_title),
    p_token_hash,
    p_token_prefix,
    p_workloads_snapshot,
    p_catalog_version,
    p_catalog_verified_date,
    coalesce(p_wants_price_drop_alerts, false),
    coalesce(p_wants_meterline_call, false),
    p_estimated_monthly_baseline_usd,
    p_estimated_monthly_savings_usd
  )
  returning lead_reports.id, lead_reports.created_at;
end;
$$;

revoke all on function public.create_lead_shared_report(
  text, text, text, text, text, text, text, jsonb, text, text, boolean, boolean, numeric, numeric
) from public;

grant execute on function public.create_lead_shared_report(
  text, text, text, text, text, text, text, jsonb, text, text, boolean, boolean, numeric, numeric
) to anon, authenticated;

-- Update shared report lookup RPC to check both user-saved shared_reports and zero-login lead_reports
-- while stripping all email, company_name, role, user_id, and workspace_id fields.
create or replace function public.get_shared_report_by_hash(p_token_hash text)
returns table (
  status text,
  report_title text,
  workloads_snapshot jsonb,
  catalog_version text,
  catalog_verified_date text,
  created_at timestamptz,
  expires_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_row public.shared_reports%rowtype;
  v_lead_row public.lead_reports%rowtype;
begin
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    return query select 'not_found'::text, null::text, null::jsonb, null::text, null::text, null::timestamptz, null::timestamptz;
    return;
  end if;

  select *
  into v_user_row
  from public.shared_reports sr
  where sr.token_hash = p_token_hash
  limit 1;

  if found then
    if v_user_row.revoked_at is not null then
      return query select 'revoked'::text, null::text, null::jsonb, null::text, null::text, v_user_row.created_at, v_user_row.expires_at;
      return;
    end if;
    if v_user_row.expires_at is not null and v_user_row.expires_at <= now() then
      return query select 'expired'::text, null::text, null::jsonb, null::text, null::text, v_user_row.created_at, v_user_row.expires_at;
      return;
    end if;

    return query
      select
        'valid'::text,
        v_user_row.report_title,
        v_user_row.workloads_snapshot,
        v_user_row.catalog_version,
        v_user_row.catalog_verified_date,
        v_user_row.created_at,
        v_user_row.expires_at;
    return;
  end if;

  select *
  into v_lead_row
  from public.lead_reports lr
  where lr.token_hash = p_token_hash
  limit 1;

  if not found then
    return query select 'not_found'::text, null::text, null::jsonb, null::text, null::text, null::timestamptz, null::timestamptz;
    return;
  end if;

  if v_lead_row.revoked_at is not null then
    return query select 'revoked'::text, null::text, null::jsonb, null::text, null::text, v_lead_row.created_at, v_lead_row.expires_at;
    return;
  end if;

  if v_lead_row.expires_at is not null and v_lead_row.expires_at <= now() then
    return query select 'expired'::text, null::text, null::jsonb, null::text, null::text, v_lead_row.created_at, v_lead_row.expires_at;
    return;
  end if;

  return query
    select
      'valid'::text,
      v_lead_row.report_title,
      v_lead_row.workloads_snapshot,
      v_lead_row.catalog_version,
      v_lead_row.catalog_verified_date,
      v_lead_row.created_at,
      v_lead_row.expires_at;
end;
$$;

revoke all on function public.get_shared_report_by_hash(text) from public;
grant execute on function public.get_shared_report_by_hash(text) to anon, authenticated;
