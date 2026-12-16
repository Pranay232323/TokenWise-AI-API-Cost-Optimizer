-- TokenWise Day 5: Workspaces, Workloads, Shareable Reports, and Row Level Security
-- Safe to run in Supabase SQL Editor or via `supabase db push`.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 1. Updated-at trigger helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Workspaces table (user-owned)
-- ---------------------------------------------------------------------------
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  catalog_version text not null,
  last_verified_date text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workspaces_user_updated
  on public.workspaces (user_id, updated_at desc);

drop trigger if exists trg_workspaces_updated_at on public.workspaces;
create trigger trg_workspaces_updated_at
  before update on public.workspaces
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Workspace workloads table (1-to-many under workspaces)
-- ---------------------------------------------------------------------------
create table if not exists public.workspace_workloads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  client_workload_id text not null check (char_length(trim(client_workload_id)) >= 1),
  position integer not null default 0 check (position >= 0),
  name text not null check (char_length(trim(name)) between 1 and 120),
  provider text not null check (
    provider in (
      'openai',
      'anthropic',
      'google_gemini',
      'mistral',
      'deepseek',
      'groq',
      'together_ai',
      'self_hosted',
      'hosted_open_weight'
    )
  ),
  model text not null check (char_length(trim(model)) >= 1),
  monthly_requests integer not null check (monthly_requests > 0),
  avg_input_tokens integer not null check (avg_input_tokens >= 0),
  avg_output_tokens integer not null check (avg_output_tokens >= 0),
  task_type text not null check (
    task_type in (
      'chat',
      'classification_extraction',
      'summarization',
      'code_generation',
      'rag_qa',
      'agentic_multistep'
    )
  ),
  quality_requirement text not null check (
    quality_requirement in (
      'must_stay_frontier',
      'good_enough',
      'cheapest_that_works'
    )
  ),
  repeated_input_prefix_pct numeric(5, 2) not null check (
    repeated_input_prefix_pct >= 0 and repeated_input_prefix_pct <= 100
  ),
  batchable_requests_pct numeric(5, 2) not null check (
    batchable_requests_pct >= 0 and batchable_requests_pct <= 100
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workspace_workloads_workspace_pos
  on public.workspace_workloads (workspace_id, position);

create index if not exists idx_workspace_workloads_user_id
  on public.workspace_workloads (user_id);

drop trigger if exists trg_workspace_workloads_updated_at on public.workspace_workloads;
create trigger trg_workspace_workloads_updated_at
  before update on public.workspace_workloads
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 4. Shareable read-only reports (stores SHA-256 token hash only)
-- ---------------------------------------------------------------------------
create table if not exists public.shared_reports (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  report_title text not null check (char_length(trim(report_title)) between 1 and 140),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  token_prefix text not null check (char_length(token_prefix) between 6 and 16),
  workloads_snapshot jsonb not null check (
    jsonb_typeof(workloads_snapshot) = 'array'
    and jsonb_array_length(workloads_snapshot) >= 1
  ),
  catalog_version text not null,
  catalog_verified_date text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz null,
  revoked_at timestamptz null,
  constraint chk_shared_reports_expiry check (
    expires_at is null or expires_at > created_at
  )
);

create index if not exists idx_shared_reports_token_hash
  on public.shared_reports (token_hash);

create index if not exists idx_shared_reports_workspace
  on public.shared_reports (workspace_id, created_at desc);

create index if not exists idx_shared_reports_user
  on public.shared_reports (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 5. Row Level Security (RLS)
-- ---------------------------------------------------------------------------
alter table public.workspaces enable row level security;
alter table public.workspace_workloads enable row level security;
alter table public.shared_reports enable row level security;

-- Workspaces policies
drop policy if exists "Users can view own workspaces" on public.workspaces;
create policy "Users can view own workspaces"
  on public.workspaces for select
  using (auth.uid() = user_id);

drop policy if exists "Users can create own workspaces" on public.workspaces;
create policy "Users can create own workspaces"
  on public.workspaces for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own workspaces" on public.workspaces;
create policy "Users can update own workspaces"
  on public.workspaces for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own workspaces" on public.workspaces;
create policy "Users can delete own workspaces"
  on public.workspaces for delete
  using (auth.uid() = user_id);

-- Workspace workloads policies (enforce both user_id and parent workspace ownership)
drop policy if exists "Users can view own workloads" on public.workspace_workloads;
create policy "Users can view own workloads"
  on public.workspace_workloads for select
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert own workloads" on public.workspace_workloads;
create policy "Users can insert own workloads"
  on public.workspace_workloads for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own workloads" on public.workspace_workloads;
create policy "Users can update own workloads"
  on public.workspace_workloads for update
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete own workloads" on public.workspace_workloads;
create policy "Users can delete own workloads"
  on public.workspace_workloads for delete
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.user_id = auth.uid()
    )
  );

-- Shared reports policies (owner-only direct table access)
drop policy if exists "Users can view own shared reports" on public.shared_reports;
create policy "Users can view own shared reports"
  on public.shared_reports for select
  using (auth.uid() = user_id);

drop policy if exists "Users can create shared reports for own workspaces" on public.shared_reports;
create policy "Users can create shared reports for own workspaces"
  on public.shared_reports for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own shared reports" on public.shared_reports;
create policy "Users can update own shared reports"
  on public.shared_reports for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own shared reports" on public.shared_reports;
create policy "Users can delete own shared reports"
  on public.shared_reports for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 6. Scoped public read-only lookup RPC (never exposes user_id/workspace_id)
-- ---------------------------------------------------------------------------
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
  v_row public.shared_reports%rowtype;
begin
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    return query select 'not_found'::text, null::text, null::jsonb, null::text, null::text, null::timestamptz, null::timestamptz;
    return;
  end if;

  select *
  into v_row
  from public.shared_reports sr
  where sr.token_hash = p_token_hash
  limit 1;

  if not found then
    return query select 'not_found'::text, null::text, null::jsonb, null::text, null::text, null::timestamptz, null::timestamptz;
    return;
  end if;

  if v_row.revoked_at is not null then
    return query select 'revoked'::text, null::text, null::jsonb, null::text, null::text, v_row.created_at, v_row.expires_at;
    return;
  end if;

  if v_row.expires_at is not null and v_row.expires_at <= now() then
    return query select 'expired'::text, null::text, null::jsonb, null::text, null::text, v_row.created_at, v_row.expires_at;
    return;
  end if;

  return query
    select
      'valid'::text,
      v_row.report_title,
      v_row.workloads_snapshot,
      v_row.catalog_version,
      v_row.catalog_verified_date,
      v_row.created_at,
      v_row.expires_at;
end;
$$;

revoke all on function public.get_shared_report_by_hash(text) from public;
grant execute on function public.get_shared_report_by_hash(text) to anon, authenticated;

-- Explicit table grants (required when Supabase's "Grant API access to new tables automatically" is off)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.workspaces to authenticated;
grant select, insert, update, delete on table public.workspace_workloads to authenticated;
grant select, insert, update, delete on table public.shared_reports to authenticated;

